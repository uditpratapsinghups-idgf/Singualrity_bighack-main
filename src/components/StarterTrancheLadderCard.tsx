import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StarterTrancheLadder } from '../types/credit';
import { formatINR } from '../utils/format';

interface StarterTrancheLadderCardProps {
  ladder: StarterTrancheLadder;
  recommendedLoanAmount: number;
  isMobileFrame: boolean;
}

export function StarterTrancheLadderCard({
  ladder,
  recommendedLoanAmount,
  isMobileFrame,
}: StarterTrancheLadderCardProps) {
  const { t } = useTranslation();
  if (!ladder.isActive) return null;

  return (
    <section
      aria-labelledby="starter-tranche-heading"
      className="rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/55 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="starter-tranche-heading" className="text-sm font-bold text-[#14221B]">
          {t('charts.ladderTitle', { model: ladder.programModel })}
        </h3>
        <span className="font-mono text-xs font-semibold text-[#1B4D3E]">
          ₹15,000 → ₹25,000 → ₹50,000
        </span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[#2A3B32]">{ladder.reason}</p>

      <div
        className={`mt-3.5 grid gap-3 ${
          isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        {ladder.tranches.map((tranche, idx) => {
          const isCurrent = tranche.trancheNumber === 1;
          return (
            <div
              key={tranche.trancheNumber}
              className={`relative rounded-xl border p-3.5 ${
                isCurrent
                  ? 'border-[#1B4D3E] bg-[#FFFDF9]'
                  : 'border-[#C8DDD2] bg-[#FFFDF9]/75'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[#43554B]">
                  {tranche.label}
                </span>
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    isCurrent ? 'text-[#1B4D3E]' : 'text-[#6B7C72]'
                  }`}
                >
                  {tranche.status}
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <span className="font-mono text-base font-bold text-[#14221B] tabular-nums">
                  {isCurrent
                    ? formatINR(Math.min(recommendedLoanAmount, tranche.amount))
                    : formatINR(tranche.amount)}
                </span>
                <span className="font-mono text-[11px] text-[#5A6B61]">
                  {tranche.tenureLabel}
                </span>
              </div>

              <p className="mt-1.5 text-[11px] leading-snug text-[#43554B]">
                {tranche.unlockCriteria}
              </p>

              {!isMobileFrame && idx < ladder.tranches.length - 1 && (
                <ArrowRight
                  className="pointer-events-none absolute -right-2.5 top-1/2 hidden h-3.5 w-3.5 -translate-y-1/2 text-[#1B4D3E] sm:block"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
