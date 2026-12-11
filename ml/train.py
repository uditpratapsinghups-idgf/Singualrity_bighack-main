"""
Trains the Pravah default-probability model on ml/data/training_data.csv (SYNTHETIC labels).

Outputs (in ml/artifacts/):
  model.json          -> everything Node needs: features, scaling, coefficients, score scale, tier cutoffs, golden test
  metrics.json        -> hold-out metrics (AUC, Brier, calibration, tier default rates)
  model.onnx          -> optional ONNX copy (only if skl2onnx is installed and works)

Run:  python3 ml/train.py
"""
import json, math
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, brier_score_loss, confusion_matrix
from sklearn.preprocessing import StandardScaler

here = Path(__file__).parent
out_dir = here / "artifacts"; out_dir.mkdir(exist_ok=True)
df = pd.read_csv(here / "data" / "training_data.csv")

# ---------------- features (keep in sync with server/scoring code) ----------------
# NOTE: city_tier and any personal attribute are deliberately NOT used.
FEATURES = {
  # name: (label shown to lender/borrower, log-transform?)
  "nach_bounces_6m":      ("Bounced payments (last 6 months)", False),
  "negative_balance_days":("Days with negative balance", False),
  "surplus_ratio":        ("Monthly surplus as share of inflow", False),
  "min_to_avg":           ("Lowest balance vs. average balance", False),
  "inflow_cv":            ("Month-to-month swing in income", False),
  "unique_upi_payers":    ("Number of different UPI customers", True),
  "emi_burden":           ("Existing EMIs as share of inflow", False),
  "repay_burden":         ("New repayment as share of inflow", False),
  "business_age_months":  ("Age of business", True),
  "upi_share":            ("Share of income received digitally (UPI)", False),
}
CLIPS = {"surplus_ratio": (-1, 1), "min_to_avg": (0, 1.5), "emi_burden": (0, 0.5),
         "repay_burden": (0, 0.6), "upi_share": (0, 1)}

def engineer(d: pd.DataFrame) -> pd.DataFrame:
    x = pd.DataFrame(index=d.index)
    cr = d.avg_monthly_bank_credits
    x["nach_bounces_6m"] = d.nach_bounces_6m
    x["negative_balance_days"] = d.negative_balance_days
    x["surplus_ratio"] = (cr - d.avg_monthly_bank_debits - d.existing_emi_debits) / cr
    x["min_to_avg"] = d.minimum_monthly_balance / d.average_daily_balance.clip(lower=1)
    x["inflow_cv"] = d.inflow_cv
    x["unique_upi_payers"] = d.unique_upi_payers
    x["emi_burden"] = d.existing_emi_debits / cr
    x["repay_burden"] = (d.loan_amount / d.tenor_months) / cr
    x["business_age_months"] = d.business_age_months
    x["upi_share"] = d.monthly_upi_inflows / cr
    for k, (lo, hi) in CLIPS.items():
        x[k] = x[k].clip(lo, hi)
    return x

def transform(x: pd.DataFrame) -> pd.DataFrame:
    t = x.copy()
    for name, (_, use_log) in FEATURES.items():
        if use_log: t[name] = np.log(t[name].clip(lower=1))
    return t

X_raw = engineer(df); X = transform(X_raw); y = df.defaulted.values
Xtr, Xte, ytr, yte, rtr, rte = train_test_split(X, y, X_raw, test_size=0.2, random_state=7, stratify=y)
# NOTE: random split. Real data would use a time-based split (train on older loans, test on newer).

scaler = StandardScaler().fit(Xtr)
Ztr, Zte = scaler.transform(Xtr), scaler.transform(Xte)

lr = LogisticRegression(max_iter=1000).fit(Ztr, ytr)
p_lr = lr.predict_proba(Zte)[:, 1]
results = {"logistic_regression": {"auc": round(roc_auc_score(yte, p_lr), 4), "brier": round(brier_score_loss(yte, p_lr), 4)}}

try:
    from xgboost import XGBClassifier
    xgb = XGBClassifier(n_estimators=300, max_depth=3, learning_rate=0.05, subsample=0.8,
                        colsample_bytree=0.8, eval_metric="logloss", random_state=7).fit(Xtr, ytr)
    p_x = xgb.predict_proba(Xte)[:, 1]
    results["xgboost"] = {"auc": round(roc_auc_score(yte, p_x), 4), "brier": round(brier_score_loss(yte, p_x), 4)}
except Exception as e:
    print("XGBoost skipped:", e)

print("\n=== Hold-out comparison (20% of data, SYNTHETIC labels) ===")
for k, v in results.items(): print(f"{k:22s} AUC={v['auc']}  Brier={v['brier']}")
if "xgboost" in results and results["xgboost"]["auc"] - results["logistic_regression"]["auc"] > 0.01:
    print("NOTE: XGBoost is >0.01 AUC better. Tell Claude: the deployed model may need to change.")
else:
    print("-> Deploying logistic regression (simple, calibrated, exact reason codes).")

# ---------------- calibration ----------------
cal = pd.DataFrame({"p": p_lr, "y": yte})
cal["bucket"] = pd.qcut(cal.p, 10, duplicates="drop")
calib = cal.groupby("bucket", observed=True).agg(predicted=("p", "mean"), actual=("y", "mean"), n=("y", "size")).round(3)
print("\n=== Calibration (predicted vs actual default rate, by decile) ===\n", calib.to_string(index=False))

# ---------------- score scale: points-to-double-odds ----------------
BASE_SCORE, BASE_ODDS, PDO = 650, 20.0, 50.0       # 650 pts at 20:1 good:bad, +50 pts doubles the odds
FACTOR = PDO / math.log(2); OFFSET = BASE_SCORE - FACTOR * math.log(BASE_ODDS)
def pd_to_score(pd_):
    pd_ = min(max(pd_, 1e-4), 1 - 1e-4)
    return int(round(min(900, max(300, OFFSET + FACTOR * math.log((1 - pd_) / pd_)))))

TIER_CUTS = [(0.04, "A"), (0.08, "B"), (0.14, "C"), (0.22, "D"), (1.01, "E")]   # PD upper bounds
def tier(pd_): return next(t for c, t in TIER_CUTS if pd_ < c)

tiers = pd.DataFrame({"tier": [tier(p) for p in p_lr], "y": yte}).groupby("tier").y.agg(["size", "mean"]).round(3)
tiers.columns = ["borrowers", "actual_default_rate"]
print("\n=== Risk tiers on hold-out ===\n", tiers.to_string())
sc = np.array([pd_to_score(p) for p in p_lr]); print(f"\nScore range on hold-out: {sc.min()} to {sc.max()}, median {int(np.median(sc))}")
thr = 0.20; cm = confusion_matrix(yte, (p_lr >= thr).astype(int))
print(f"\nConfusion matrix at PD>={thr:.0%} flagged risky (rows=actual, cols=predicted):\n{cm}")

# ---------------- export for Node ----------------
names = list(FEATURES)
golden_raw = rte.iloc[0]
golden_z = (transform(rte.iloc[[0]]) - scaler.mean_) / scaler.scale_
golden_pd = float(lr.predict_proba(scaler.transform(transform(rte.iloc[[0]])))[:, 1][0])
model = {
  "version": "lr-1.0-synthetic",
  "trained_on": "SYNTHETIC simulated outcomes (see ml/make_data.py) - not real repayment data",
  "features": [{"name": n, "label": FEATURES[n][0], "log": FEATURES[n][1], "clip": CLIPS.get(n),
                "mean": float(scaler.mean_[i]), "scale": float(scaler.scale_[i]), "coef": float(lr.coef_[0][i])}
               for i, n in enumerate(names)],
  "intercept": float(lr.intercept_[0]),
  "score": {"min": 300, "max": 900, "factor": FACTOR, "offset": OFFSET},
  "tiers": [{"max_pd": c, "tier": t} for c, t in TIER_CUTS],
  "golden_test": {"input": {k: float(golden_raw[k]) for k in names}, "expected_pd": golden_pd,
                  "expected_score": pd_to_score(golden_pd), "expected_tier": tier(golden_pd)},
}
(out_dir / "model.json").write_text(json.dumps(model, indent=2))
(out_dir / "metrics.json").write_text(json.dumps({
  "holdout_rows": int(len(yte)), "results": results,
  "calibration": calib.reset_index(drop=True).to_dict("records"),
  "tiers": tiers.reset_index().to_dict("records"),
  "note": "Metrics are on SYNTHETIC labels; they show the pipeline works, not real-world accuracy."}, indent=2, default=str))

# ---------------- example reason codes (exact for logistic regression) ----------------
contrib = lr.coef_[0] * golden_z.values[0]
order = np.argsort(-contrib)
print(f"\n=== Example borrower: PD={golden_pd:.1%}, score={pd_to_score(golden_pd)}, tier={tier(golden_pd)} ===")
print("Pushing risk UP:  ", [(FEATURES[names[i]][0], round(float(contrib[i]), 2)) for i in order[:3] if contrib[i] > 0])
print("Pushing risk DOWN:", [(FEATURES[names[i]][0], round(float(contrib[i]), 2)) for i in order[::-1][:3] if contrib[i] < 0])

# ---------------- optional ONNX ----------------
try:
    from skl2onnx import to_onnx
    onx = to_onnx(lr, Ztr[:1].astype(np.float32), options={id(lr): {"zipmap": False}})
    (out_dir / "model.onnx").write_bytes(onx.SerializeToString()); print("\nSaved model.onnx (optional)")
except Exception as e:
    print("\nONNX export skipped (not needed, model.json is enough):", str(e)[:80])
print(f"\nSaved {out_dir/'model.json'} and metrics.json")
