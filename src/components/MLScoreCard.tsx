import { Info } from 'lucide-react';
import type { MLScoreResult } from '../types/credit';

interface MLScoreCardProps {
  ml: MLScoreResult;
}

const TIER_STYLE: Record<MLScoreResult['tier'], string> = {
  A: 'bg-[#E7F0EC] text-[#1B4D3E] border-[#C8DDD2]',
  B: 'bg-[#E7F0EC] text-[#1B4D3E] border-[#C8DDD2]',
  C: 'bg-[#FBF2E6] text-[#8A4F1D] border-[#E2D4BC]',
  D: 'bg-[#FBF2E6] text-[#8A4F1D] border-[#E2D4BC]',
  E: 'bg-[#FDF1EF] text-[#A93B2F] border-[#E6B8AF]',
};

/** Lender-facing ML score summary: score, tier, PD, top drivers and data caveats. */
export function MLScoreCard({ ml }: MLScoreCardProps) {
  const pdPct = (ml.probabilityOfDefault * 100).toFixed(1);
  const drivers = [
    ...ml.reasonCodes.increasesRisk.map((r) => ({ ...r, up: true })),
    ...ml.reasonCodes.decreasesRisk.map((r) => ({ ...r, up: false })),
  ];

  return (
    <section
      aria-label="ML credit score"
      className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 shadow-[0_14px_40px_-28px_rgba(20,34,27,0.18)] sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14221B]">Model score</h2>
          <p className="mt-0.5 text-xs text-[#5A6B61]">
            Probability of default and score from the logistic-regression model.
          </p>
        </div>
        <div className={`rounded-2xl border px-4 py-2 text-right ${TIER_STYLE[ml.tier]}`}>
          <p className="font-mono text-2xl font-bold tabular-nums">
            {ml.score}
            <span className="text-xs font-medium opacity-70"> / 900</span>
          </p>
          <p className="text-xs font-semibold">
            Tier {ml.tier} · {ml.decision}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">
          <dt className="text-[#5A6B61]">PD at requested amount</dt>
          <dd className="mt-1 font-mono text-base font-bold text-[#14221B]">{pdPct}%</dd>
        </div>
        <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">
          <dt className="text-[#5A6B61]">Repayment cap</dt>
          <dd className="mt-1 font-mono text-base font-bold text-[#14221B]">
            {ml.terms.maxRepaymentRatioPercent}% of surplus
          </dd>
        </div>
        <div className="col-span-2 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3 sm:col-span-1">
          <dt className="text-[#5A6B61]">Rate band</dt>
          <dd className="mt-1 font-mono text-base font-bold text-[#14221B]">
            {ml.terms.aprMin}–{ml.terms.aprMax}% p.a.
          </dd>
        </div>
      </dl>

      {drivers.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-xs text-[#2A3B32]">
          {drivers.map((d) => (
            <li key={d.feature} className="flex items-center justify-between gap-3">
              <span>{d.label}</span>
              <span
                className={`font-semibold ${d.up ? 'text-[#A93B2F]' : 'text-[#1B4D3E]'}`}
              >
                {d.up ? 'Raises risk' : 'Lowers risk'}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E2D4BC] bg-[#FBF2E6] p-3 text-xs text-[#8A4F1D]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p>
            Trained on simulated outcomes, not real repayment data. Scores show how the pipeline
            works, not real-world accuracy.
          </p>
          {ml.imputedFields.length > 0 && (
            <p>Filled with training averages: {ml.imputedFields.join(', ')}.</p>
          )}
        </div>
      </div>
    </section>
  );
}
