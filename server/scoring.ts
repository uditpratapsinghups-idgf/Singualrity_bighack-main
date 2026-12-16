/**
 * Pravah Credit - ML scoring (server side).
 *
 * The default probability comes from the trained logistic-regression model exported to
 * ml/artifacts/model.json. Everything else (knock-out rules, rate, loan size) is
 * deterministic policy. No LLM is involved in any number.
 *
 * NOTE: the model was trained on SYNTHETIC outcomes. Scores show the pipeline works,
 * not real-world accuracy.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.resolve(__dirname, '..', 'ml', 'artifacts', 'model.json');

// ---------------------------------------------------------------- model types
interface ModelFeature {
  name: string;
  label: string;
  log: boolean;
  clip: [number, number] | null;
  mean: number;
  scale: number;
  coef: number;
}
export interface ScoringModel {
  version: string;
  trained_on: string;
  features: ModelFeature[];
  intercept: number;
  score: { min: number; max: number; factor: number; offset: number };
  tiers: { max_pd: number; tier: string }[];
  golden_test: {
    input: Record<string, number>;
    expected_pd: number;
    expected_score: number;
    expected_tier: string;
  };
}

let cachedModel: ScoringModel | null = null;
export function loadModel(): ScoringModel {
  if (!cachedModel) cachedModel = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8')) as ScoringModel;
  return cachedModel;
}

// ---------------------------------------------------------------- core model maths
export type ModelFeatures = Record<string, number>;

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

/** Raw feature -> clipped -> (log) -> standardized value, exactly as in ml/train.py. */
function standardize(f: ModelFeature, raw: number): number {
  let x = raw;
  if (f.clip) x = clamp(x, f.clip[0], f.clip[1]);
  if (f.log) x = Math.log(Math.max(x, 1));
  return (x - f.mean) / f.scale;
}

export interface Contribution {
  feature: string;
  label: string;
  contribution: number; // coef * standardized value (log-odds of default); > 0 raises risk
}

export function predictFromFeatures(features: ModelFeatures, model = loadModel()) {
  let logit = model.intercept;
  const contributions: Contribution[] = [];
  for (const f of model.features) {
    const raw = features[f.name];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      throw new Error(`Missing or invalid feature: ${f.name}`);
    }
    const c = f.coef * standardize(f, raw);
    logit += c;
    contributions.push({ feature: f.name, label: f.label, contribution: c });
  }
  const pd = 1 / (1 + Math.exp(-logit));
  return { pd, contributions, score: pdToScore(pd, model), tier: pdToTier(pd, model) };
}

export function pdToScore(pd: number, model = loadModel()): number {
  const p = clamp(pd, 1e-4, 1 - 1e-4);
  const raw = model.score.offset + model.score.factor * Math.log((1 - p) / p);
  return Math.round(clamp(raw, model.score.min, model.score.max));
}

export function pdToTier(pd: number, model = loadModel()): string {
  return (model.tiers.find((t) => pd < t.max_pd) ?? model.tiers[model.tiers.length - 1]).tier;
}

// ---------------------------------------------------------------- policy constants (team can tune)
const CASH_HEAVY_UPI_THRESHOLD = 25; // < 25 UPI payers/month => thin digital trail
const STARTER_TRANCHE_CAP = 15000;
const KO_NACH_LIMIT = 2; // > 2 bounces in 6m is a hard stop
const KO_PILOT_CAP = 40000; // exposure cap under the NACH knock-out and for tier E
const MIN_LOAN = 5000;

const APR_BY_TIER: Record<string, [number, number]> = {
  A: [13.5, 15.5],
  B: [15.0, 17.0],
  C: [17.5, 20.0],
  D: [20.0, 22.5],
  E: [22.5, 25.5],
};
// Max share of monthly surplus that may go to the new repayment
const MAX_REPAY_RATIO_BY_TIER: Record<string, number> = { A: 0.4, B: 0.4, C: 0.35, D: 0.25, E: 0.18 };

// ---------------------------------------------------------------- request / response types
export interface ScoreSignals {
  uniqueUpiPayersPerMonth: number;
  nachBounces6m: number;
  inflowOutflowCv: number;
  minToAvgBalanceRatio: number;
  avgMonthlyInflow: number;
  avgMonthlyOutflow: number;
  cashDepositRegularity?: number; // accepted but not used by the ML model
  negativeBalanceDays?: number;
  existingEmiMonthly?: number;
  businessAgeMonths?: number;
  upiSharePercent?: number;
}

export interface ScoreRequest {
  signals: ScoreSignals;
  requestedLoan: number;
}

export interface KnockOut {
  code: 'KO_NACH_BOUNCES_GT_2' | 'KO_NON_POSITIVE_SURPLUS';
  label: string;
  observed: string;
  triggered: boolean;
}

export type Decision =
  | 'Approve'
  | 'Approve - Right-Sized'
  | 'Approve - Starter Tranche'
  | 'Pilot Only'
  | 'Decline';

export interface ScoreResponse {
  modelVersion: string;
  trainedOn: string;
  probabilityOfDefault: number;
  score: number;
  tier: string;
  decision: Decision;
  knockOuts: KnockOut[];
  reasonCodes: { increasesRisk: Contribution[]; decreasesRisk: Contribution[] };
  terms: {
    requestedLoan: number;
    recommendedLoan: number;
    tenureMonths: number;
    aprMin: number;
    aprMax: number;
    estimatedMonthlyRepayment: number;
    maxSafeMonthlyRepayment: number;
    maxRepaymentRatioPercent: number;
    monthlyNetSurplus: number;
  };
  isCashHeavyProfile: boolean;
  imputedFields: string[];
  features: ModelFeatures;
}

export class ValidationError extends Error {}

const REQUIRED_SIGNALS: (keyof ScoreSignals)[] = [
  'uniqueUpiPayersPerMonth',
  'nachBounces6m',
  'inflowOutflowCv',
  'minToAvgBalanceRatio',
  'avgMonthlyInflow',
  'avgMonthlyOutflow',
];

export function validateRequest(body: unknown): ScoreRequest {
  const b = body as Partial<ScoreRequest> | undefined;
  if (!b || typeof b !== 'object' || !b.signals || typeof b.signals !== 'object') {
    throw new ValidationError('signals object is required.');
  }
  const s = b.signals as unknown as Record<string, unknown>;
  for (const k of REQUIRED_SIGNALS) {
    if (typeof s[k] !== 'number' || !Number.isFinite(s[k] as number)) {
      throw new ValidationError(`signals.${k} must be a finite number.`);
    }
  }
  for (const k of ['negativeBalanceDays', 'existingEmiMonthly', 'businessAgeMonths', 'upiSharePercent']) {
    if (s[k] !== undefined && (typeof s[k] !== 'number' || !Number.isFinite(s[k] as number))) {
      throw new ValidationError(`signals.${k} must be a finite number when provided.`);
    }
  }
  if (typeof b.requestedLoan !== 'number' || !Number.isFinite(b.requestedLoan) || b.requestedLoan <= 0) {
    throw new ValidationError('requestedLoan must be a positive number.');
  }
  if ((s.avgMonthlyInflow as number) <= 0) throw new ValidationError('signals.avgMonthlyInflow must be > 0.');
  if ((s.nachBounces6m as number) < 0) throw new ValidationError('signals.nachBounces6m cannot be negative.');
  return b as ScoreRequest;
}

// ---------------------------------------------------------------- feature building
/** Fixed tenure used only to compute the repayment-burden feature of the score. */
const SCORING_TENURE_MONTHS = 12;

function pickTenure(requestedLoan: number, strongTier: boolean, ko: boolean, starter: boolean): number {
  if (ko) return 6;
  if (starter) return 12;
  if (requestedLoan <= 45000) return 6;
  if (requestedLoan <= 90000) return 9;
  if (requestedLoan <= 180000) return 12;
  if (requestedLoan <= 320000) return strongTier ? 18 : 12;
  return strongTier ? 24 : 18;
}

/** Fields the app does not collect yet are filled with the training average (and reported). */
export function buildFeatures(
  s: ScoreSignals,
  requestedLoan: number,
  tenureMonths: number,
  model = loadModel()
): { features: ModelFeatures; imputed: string[] } {
  const mean = (name: string) => model.features.find((f) => f.name === name)!.mean;
  const imputed: string[] = [];
  const inflow = s.avgMonthlyInflow;
  const emi = s.existingEmiMonthly ?? 0;
  if (s.existingEmiMonthly === undefined) imputed.push('existingEmiMonthly (assumed 0)');

  let negDays = s.negativeBalanceDays;
  if (negDays === undefined) {
    negDays = mean('negative_balance_days');
    imputed.push('negativeBalanceDays');
  }
  let age = s.businessAgeMonths;
  if (age === undefined) {
    age = Math.exp(mean('business_age_months'));
    imputed.push('businessAgeMonths');
  }
  let upiShare = s.upiSharePercent !== undefined ? s.upiSharePercent / 100 : undefined;
  if (upiShare === undefined) {
    upiShare = mean('upi_share');
    imputed.push('upiSharePercent');
  }

  return {
    features: {
      nach_bounces_6m: s.nachBounces6m,
      negative_balance_days: negDays,
      surplus_ratio: (inflow - s.avgMonthlyOutflow - emi) / inflow,
      min_to_avg: s.minToAvgBalanceRatio,
      inflow_cv: s.inflowOutflowCv,
      unique_upi_payers: s.uniqueUpiPayersPerMonth,
      emi_burden: emi / inflow,
      repay_burden: requestedLoan / tenureMonths / inflow,
      business_age_months: age,
      upi_share: upiShare,
    },
    imputed,
  };
}

// ---------------------------------------------------------------- main entry
export function scoreBorrower(req: ScoreRequest, model = loadModel()): ScoreResponse {
  const { signals: s, requestedLoan } = req;
  const emi = s.existingEmiMonthly ?? 0;
  const monthlyNetSurplus = s.avgMonthlyInflow - s.avgMonthlyOutflow - emi;
  const positiveSurplus = Math.max(0, monthlyNetSurplus);

  // 1. Hard knock-out rules (in front of the model)
  const koNach = s.nachBounces6m > KO_NACH_LIMIT;
  const koSurplus = monthlyNetSurplus <= 0;
  const knockOuts: KnockOut[] = [
    {
      code: 'KO_NACH_BOUNCES_GT_2',
      label: 'More than 2 NACH / auto-debit bounces in 6 months',
      observed: `${s.nachBounces6m} bounces`,
      triggered: koNach,
    },
    {
      code: 'KO_NON_POSITIVE_SURPLUS',
      label: 'Monthly net surplus must be positive',
      observed: `${Math.round(monthlyNetSurplus)} INR/month`,
      triggered: koSurplus,
    },
  ];
  const anyKo = koNach || koSurplus;
  const isCashHeavyProfile = s.uniqueUpiPayersPerMonth < CASH_HEAVY_UPI_THRESHOLD;
  const starterActive = isCashHeavyProfile && !koSurplus;

  // 2. ML default probability on the requested loan.
  // The score is computed at one fixed tenure so it does not jump when the loan amount crosses a
  // tenure band (45k / 90k / 180k / 320k). The loan amount still moves the score smoothly.
  const { features, imputed } = buildFeatures(s, requestedLoan, SCORING_TENURE_MONTHS, model);
  const { pd, contributions, score, tier } = predictFromFeatures(features, model);

  // Tenure for larger loans depends on tier; refine once we know it (does not change PD inputs for <=180k)
  const finalTenure = pickTenure(requestedLoan, tier === 'A' || tier === 'B', anyKo, starterActive);

  // 3. Formula-based terms
  const [aprMin, aprMax] = APR_BY_TIER[tier] ?? APR_BY_TIER.E;
  const midApr = (aprMin + aprMax) / 2;
  const maxRatio = koSurplus ? 0 : koNach ? 0.18 : MAX_REPAY_RATIO_BY_TIER[tier] ?? 0.18;
  const maxSafeMonthlyRepayment = Math.round(positiveSurplus * maxRatio);
  const r = midApr / 100 / 12;
  const annuity = r > 0 ? (1 - Math.pow(1 + r, -finalTenure)) / r : finalTenure;
  const formulaMax = maxSafeMonthlyRepayment * annuity;
  const pilotCap = koNach || tier === 'E' ? KO_PILOT_CAP : Infinity;
  const starterCap = starterActive ? STARTER_TRANCHE_CAP : Infinity;
  const bounded = Math.min(requestedLoan, formulaMax, pilotCap, starterCap);
  const recommendedLoan = koSurplus || bounded < MIN_LOAN ? 0 : Math.max(MIN_LOAN, Math.round(bounded / 1000) * 1000);
  const estimatedMonthlyRepayment =
    recommendedLoan > 0 ? Math.round((recommendedLoan * r) / (1 - Math.pow(1 + r, -finalTenure))) : 0;

  let decision: Decision;
  if (recommendedLoan === 0) decision = 'Decline';
  else if (koNach || tier === 'E') decision = 'Pilot Only';
  else if (starterActive) decision = 'Approve - Starter Tranche';
  else if (recommendedLoan < requestedLoan * 0.95) decision = 'Approve - Right-Sized';
  else decision = 'Approve';

  const sorted = [...contributions].sort((a, b) => b.contribution - a.contribution);
  const round = (c: Contribution): Contribution => ({ ...c, contribution: Number(c.contribution.toFixed(3)) });

  return {
    modelVersion: model.version,
    trainedOn: model.trained_on,
    probabilityOfDefault: Number(pd.toFixed(4)),
    score,
    tier,
    decision,
    knockOuts,
    reasonCodes: {
      increasesRisk: sorted.filter((c) => c.contribution > 0).slice(0, 3).map(round),
      decreasesRisk: sorted.filter((c) => c.contribution < 0).reverse().slice(0, 3).map(round),
    },
    terms: {
      requestedLoan,
      recommendedLoan,
      tenureMonths: finalTenure,
      aprMin,
      aprMax,
      estimatedMonthlyRepayment,
      maxSafeMonthlyRepayment,
      maxRepaymentRatioPercent: Math.round(maxRatio * 100),
      monthlyNetSurplus: Math.round(monthlyNetSurplus),
    },
    isCashHeavyProfile,
    imputedFields: imputed,
    features,
  };
}
