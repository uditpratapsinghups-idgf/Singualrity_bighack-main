import { useEffect, useMemo, useState } from 'react';
import type { CreditAssessment, MLScoreResult, ReadinessTier } from '../types/credit';
import { formatINR } from './format';

/** Calls the server-side ML model (POST /api/score). */
export async function fetchMLScore(
  assessment: CreditAssessment,
  requestedLoan: number,
  signal?: AbortSignal
): Promise<MLScoreResult> {
  const s = assessment.effectiveSignals; // already includes any stress scenario
  const res = await fetch('/api/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signals: s, requestedLoan }),
    signal,
  });
  if (!res.ok) throw new Error(`score request failed (${res.status})`);
  return (await res.json()) as MLScoreResult;
}

const TIER_TO_READINESS: Record<MLScoreResult['tier'], ReadinessTier> = {
  A: 'Strong',
  B: 'Strong',
  C: 'Moderate',
  D: 'Moderate',
  E: 'Watchlist',
};

/** Overlays the ML result on the existing assessment so every screen keeps working. */
export function overlayMLScore(base: CreditAssessment, ml: MLScoreResult): CreditAssessment {
  const t = ml.terms;
  const koSurplus = ml.knockOuts.some((k) => k.code === 'KO_NON_POSITIVE_SURPLUS' && k.triggered);
  const koNach = ml.knockOuts.some((k) => k.code === 'KO_NACH_BOUNCES_GT_2' && k.triggered);

  const ratio =
    base.estimatedMonthlyRepayment > 0 ? base.periodicInstalment / base.estimatedMonthlyRepayment : 1;
  const surplus = Math.max(0, t.monthlyNetSurplus);

  let underwritingDecision: CreditAssessment['underwritingDecision'] = base.underwritingDecision;
  if (koSurplus) underwritingDecision = 'Decline — Non-Positive Surplus';
  else if (koNach) underwritingDecision = 'Watchlist — Knock-Out Exposure Cap';
  else if (ml.tier === 'E') underwritingDecision = 'Watchlist — Starter Pilot Only';
  else if (base.underwritingDecision.startsWith('Watchlist') || base.underwritingDecision.startsWith('Decline'))
    underwritingDecision = 'Eligible — Standard AA Track';

  const mlCodes = [
    ...ml.reasonCodes.increasesRisk.map((r) => ({
      code: `ML_RISK_${r.feature.toUpperCase()}`,
      category: 'Watch' as const,
      title: `Model: ${r.label} raises default risk`,
      detail: `Contribution +${r.contribution.toFixed(2)} to the default score (simulated-data model).`,
    })),
    ...ml.reasonCodes.decreasesRisk.map((r) => ({
      code: `ML_OK_${r.feature.toUpperCase()}`,
      category: 'Strength' as const,
      title: `Model: ${r.label} lowers default risk`,
      detail: `Contribution ${r.contribution.toFixed(2)} to the default score (simulated-data model).`,
    })),
    {
      code: 'ML_SIZING',
      category: 'Sizing' as const,
      title:
        t.recommendedLoan < t.requestedLoan
          ? `Exposure right-sized to ${formatINR(t.recommendedLoan)}`
          : `Full requested amount (${formatINR(t.requestedLoan)}) fits repayment capacity`,
      detail: `Limit: ${t.maxRepaymentRatioPercent}% of monthly surplus (${formatINR(t.maxSafeMonthlyRepayment)}/mo). Tier ${ml.tier}, ${t.tenureMonths} months.`,
    },
  ];

  return {
    ...base,
    ml,
    stabilityScore: Math.max(0, Math.min(100, Math.round((ml.score - 300) / 6))),
    readinessTier: TIER_TO_READINESS[ml.tier],
    knockOutTriggered: koSurplus || koNach,
    knockOutRules: base.knockOutRules.map((r) => {
      const m = ml.knockOuts.find((k) => k.code === r.code);
      return m ? { ...r, triggered: m.triggered, observed: m.observed } : r;
    }),
    starterTrancheLadder: {
      ...base.starterTrancheLadder,
      isActive: ml.isCashHeavyProfile && t.recommendedLoan >= 5000,
      tranches: base.starterTrancheLadder.tranches.map(tranche =>
        tranche.trancheNumber === 1
          ? { ...tranche, tenureLabel: t.tenureMonths === 6 ? '6 months' : '6–12 months' }
          : tranche
      ),
    },
    recommendedLoanAmount: t.recommendedLoan,
    loanCoverageRatio: t.requestedLoan > 0 ? t.recommendedLoan / t.requestedLoan : 0,
    maxRepaymentRatioPercent: t.maxRepaymentRatioPercent,
    maxSafeMonthlyRepayment: t.maxSafeMonthlyRepayment,
    estimatedMonthlyRepayment: t.estimatedMonthlyRepayment,
    periodicInstalment: Math.round(t.estimatedMonthlyRepayment * ratio),
    remainingMonthlyBuffer: Math.max(0, surplus - t.estimatedMonthlyRepayment),
    tenureMonths: t.tenureMonths,
    interestMinApr: t.aprMin,
    interestMaxApr: t.aprMax,
    indicativeInterestRange: `${t.aprMin.toFixed(1)}% – ${t.aprMax.toFixed(1)}% p.a.`,
    underwritingDecision,
    policyReasonCodes: [
      ...mlCodes,
      ...base.policyReasonCodes.filter((c) => c.category !== 'Sizing' && c.category !== 'Strength' && c.category !== 'Watch'),
    ],
  };
}

/** One assessment -> ML-overlaid assessment. Falls back to the original while loading or if the server fails. */
export function useMLAssessment(
  base: CreditAssessment | null,
  requestedLoan: number
): { assessment: CreditAssessment | null; loading: boolean; failed: boolean } {
  const [ml, setMl] = useState<MLScoreResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!base) return;
    const ctrl = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      fetchMLScore(base, requestedLoan, ctrl.signal)
        .then((r) => { setMl(r); setFailed(false); })
        .catch((e) => { if (e.name !== 'AbortError') { setMl(null); setFailed(true); } })
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    }, 200); // debounce stress-slider changes
    return () => { window.clearTimeout(timer); ctrl.abort(); };
  }, [base, requestedLoan]);

  const assessment = useMemo(() => (base && ml ? overlayMLScore(base, ml) : base), [base, ml]);
  return { assessment, loading, failed };
}

/** Many assessments (the lender queue) -> ML-overlaid list, same order. */
export function useMLAssessments<T extends { assessment: CreditAssessment; requestedLoan: number }>(
  items: T[]
): { assessments: CreditAssessment[]; loading: boolean } {
  const [results, setResults] = useState<(MLScoreResult | null)[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    Promise.all(
      items.map((i) => fetchMLScore(i.assessment, i.requestedLoan, ctrl.signal).catch(() => null))
    ).then((r) => { if (!ctrl.signal.aborted) { setResults(r); setLoading(false); } });
    return () => ctrl.abort();
  }, [items]);

  const assessments = useMemo(
    () => items.map((i, idx) => (results[idx] && results.length === items.length ? overlayMLScore(i.assessment, results[idx]!) : i.assessment)),
    [items, results]
  );
  return { assessments, loading };
}

/** Main score shown across the app, on the model's 300-900 scale. Falls back to a rescaled value until the model result arrives. */
export function displayScore(a: CreditAssessment): number {
  return a.ml?.score ?? Math.round(300 + a.stabilityScore * 6);
}
