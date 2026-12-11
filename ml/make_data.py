"""
Builds a SYNTHETIC training set for Pravah Credit.

Input : ml/data/micro_kirana_bank_records_10000.csv  (13 bank-statement columns, no label)
Output: ml/data/training_data.csv                    (base columns + extra fields + `defaulted`)

IMPORTANT: the `defaulted` label is SIMULATED. It is NOT real repayment history.
It is drawn from a hidden risk value (signals + unobserved factors + noise) with a fixed seed.
It does NOT use the rules-engine score, so the model cannot just copy that engine.
Any metric (AUC etc.) measures how well the model recovers this simulation, not real-world performance.
"""
import numpy as np
import pandas as pd
from pathlib import Path

SEED = 42
TARGET_DEFAULT_RATE = 0.12
rng = np.random.default_rng(SEED)

here = Path(__file__).parent
df = pd.read_csv(here / "data" / "micro_kirana_bank_records_10000.csv")
n = len(df)

df.insert(0, "borrower_id", [f"MSME-{i:05d}" for i in range(1, n + 1)])

# ---------- extra fields the engine needs (derived from existing columns + noise) ----------
# Average UPI ticket for a kirana is ~Rs 120-400, so payers ~ upi_inflow / ticket (capped by frequency).
ticket = rng.lognormal(mean=np.log(220), sigma=0.35, size=n)
df["unique_upi_payers"] = np.clip((df.monthly_upi_inflows / ticket) * rng.uniform(0.25, 0.6, n),
                                  3, None).round().astype(int)
df["unique_upi_payers"] = np.minimum(df.unique_upi_payers, (df.transaction_frequency * 0.9).astype(int)).clip(lower=3)

# Cash-flow coefficient of variation: inverse of income_consistency, plus noise.
df["inflow_cv"] = np.clip((1 - df.income_consistency) * 0.9 + rng.normal(0, 0.05, n), 0.03, 1.2).round(3)

# NACH bounces in last 6 months: related to bounced_payment_count but not identical.
df["nach_bounces_6m"] = np.clip(df.bounced_payment_count + rng.integers(-1, 2, n), 0, 8)

df["business_age_months"] = np.clip(rng.gamma(2.2, 22, n), 3, 240).round().astype(int)
df["city_tier"] = rng.choice([1, 2, 3], n, p=[0.25, 0.40, 0.35])  # NOT used as a model feature (fairness)
df["existing_loans_count"] = np.where(df.existing_emi_debits > 0, rng.integers(1, 4, n), 0)

# ---------- engineered ratios (same ones train.py will use) ----------
surplus = df.avg_monthly_bank_credits - df.avg_monthly_bank_debits - df.existing_emi_debits
surplus_ratio = surplus / df.avg_monthly_bank_credits
min_to_avg = df.minimum_monthly_balance / df.average_daily_balance.clip(lower=1)
emi_burden = df.existing_emi_debits / df.avg_monthly_bank_credits
upi_share = df.monthly_upi_inflows / df.avg_monthly_bank_credits

# ---------- loan terms ----------
df["loan_amount"] = (np.clip(df.avg_monthly_bank_credits * rng.uniform(0.3, 1.2, n), 5000, 150000) / 1000).round() * 1000
df["tenor_months"] = rng.choice([6, 9, 12, 18], n, p=[0.25, 0.25, 0.35, 0.15])
df["interest_rate"] = rng.uniform(14, 26, n).round(1)

# ---------- hidden risk -> simulated default ----------
z = lambda x: (x - x.mean()) / (x.std() + 1e-9)
repay_burden = (df.loan_amount / df.tenor_months) / df.avg_monthly_bank_credits   # EMI vs. inflow

hidden = (
      0.55 * z(df.nach_bounces_6m)
    + 0.40 * z(df.negative_balance_days)
    - 0.45 * z(surplus_ratio.clip(-1, 1))
    - 0.35 * z(min_to_avg.clip(0, 1.5))
    + 0.35 * z(df.inflow_cv)
    - 0.25 * z(np.log(df.unique_upi_payers))
    + 0.30 * z(emi_burden.clip(0, 0.5))
    + 0.30 * z(repay_burden.clip(0, 0.6))
    - 0.15 * z(np.log(df.business_age_months))
    - 0.10 * z(upi_share.clip(0, 1))
    # things a bank statement can't show (unobserved) + pure luck:
    + 0.60 * rng.normal(0, 1, n)       # character / unobserved factors
    + 0.50 * rng.normal(0, 1, n)       # random shocks (illness, flood, theft ...)
)

# pick intercept so overall default rate ~ TARGET_DEFAULT_RATE
lo, hi = -10.0, 10.0
for _ in range(60):
    mid = (lo + hi) / 2
    rate = (1 / (1 + np.exp(-(mid + 1.1 * hidden)))).mean()
    lo, hi = (lo, mid) if rate > TARGET_DEFAULT_RATE else (mid, hi)
p_true = 1 / (1 + np.exp(-(mid + 1.1 * hidden)))
df["defaulted"] = (rng.uniform(size=n) < p_true).astype(int)

out = here / "data" / "training_data.csv"
df.to_csv(out, index=False)
print(f"Saved {out}  rows={n}  default_rate={df.defaulted.mean():.3f}")
print("Default rate by NACH bounces:\n", df.groupby("nach_bounces_6m").defaulted.agg(["mean", "size"]).round(3).T.to_string())
