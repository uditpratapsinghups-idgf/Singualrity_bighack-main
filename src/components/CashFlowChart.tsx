import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { CreditAssessment } from '../types/credit';
import { formatINR } from '../utils/format';

interface CashFlowChartProps {
  assessment: CreditAssessment;
  baselineAssessment?: CreditAssessment;
  isStressed?: boolean;
  simplified?: boolean;
}

interface BarRow {
  id: string;
  label: string;
  sublabel: string;
  value: number;
  baselineValue?: number;
  barColor: string;
  valueColor: string;
  secondaryMarkerValue?: number;
  secondaryMarkerLabel?: string;
}

export function CashFlowChart({
  assessment,
  baselineAssessment,
  isStressed = false,
  simplified = false,
}: CashFlowChartProps) {
  const { t } = useTranslation();
  const {
    effectiveSignals,
    monthlyNetSurplus,
    maxSafeMonthlyRepayment,
    maxRepaymentRatioPercent,
    estimatedMonthlyRepayment,
    periodicInstalment,
    repaymentSchedule,
  } = assessment;

  const baseSignals = baselineAssessment?.effectiveSignals;
  const baseSurplus = baselineAssessment?.monthlyNetSurplus;
  const baseSafeRepayment = baselineAssessment?.maxSafeMonthlyRepayment;

  const maxScale = Math.max(
    10000,
    effectiveSignals.avgMonthlyInflow,
    effectiveSignals.avgMonthlyOutflow,
    Math.abs(monthlyNetSurplus),
    maxSafeMonthlyRepayment,
    baseSignals?.avgMonthlyInflow ?? 0,
    baseSignals?.avgMonthlyOutflow ?? 0
  );

  const isDeficit = monthlyNetSurplus < 0;
  const cycleUnit =
    repaymentSchedule === 'Daily'
      ? 'day'
      : repaymentSchedule === 'Weekly'
        ? 'wk'
        : 'mo';

  const rows: BarRow[] = [
    {
      id: 'inflow',
      label: simplified ? t('charts.rowInflowSimple') : t('charts.rowInflowFull'),
      sublabel: simplified ? t('charts.rowInflowSubSimple') : t('charts.rowInflowSubFull'),
      value: effectiveSignals.avgMonthlyInflow,
      baselineValue: isStressed ? baseSignals?.avgMonthlyInflow : undefined,
      barColor: 'bg-[#1B4D3E]',
      valueColor: 'text-[#14221B]',
    },
    {
      id: 'outflow',
      label: simplified ? t('charts.rowOutflowSimple') : t('charts.rowOutflowFull'),
      sublabel: simplified ? t('charts.rowOutflowSubSimple') : t('charts.rowOutflowSubFull'),
      value: effectiveSignals.avgMonthlyOutflow,
      baselineValue: isStressed ? baseSignals?.avgMonthlyOutflow : undefined,
      barColor: 'bg-[#8C9A90]',
      valueColor: 'text-[#43554B]',
    },
    {
      id: 'surplus',
      label: simplified ? t('charts.rowSurplusSimple') : t('charts.rowSurplusFull'),
      sublabel: isDeficit
        ? t('charts.rowSurplusDeficit')
        : simplified
          ? t('charts.rowSurplusSubSimple')
          : t('charts.rowSurplusSubFull'),
      value: monthlyNetSurplus,
      baselineValue: isStressed ? baseSurplus : undefined,
      barColor: isDeficit ? 'bg-[#A93B2F]' : 'bg-[#3A7D68]',
      valueColor: isDeficit ? 'text-[#A93B2F]' : 'text-[#1B4D3E]',
    },
    {
      id: 'safe-repayment',
      label: simplified
        ? t('charts.rowRepaySimple', { pct: maxRepaymentRatioPercent })
        : t('charts.rowRepayFull', { pct: maxRepaymentRatioPercent }),
      sublabel:
        estimatedMonthlyRepayment > 0
          ? t('charts.rowRepaySub', {
              instalment: formatINR(periodicInstalment),
              unit: cycleUnit,
              monthly: formatINR(estimatedMonthlyRepayment),
            })
          : t('charts.rowRepayNone'),
      value: maxSafeMonthlyRepayment,
      baselineValue: isStressed ? baseSafeRepayment : undefined,
      barColor: 'bg-[#B96B2B]',
      valueColor: 'text-[#8A4F1D]',
      secondaryMarkerValue:
        estimatedMonthlyRepayment > 0 ? estimatedMonthlyRepayment : undefined,
      secondaryMarkerLabel: t('charts.legendEstRepay', {
        amount: formatINR(estimatedMonthlyRepayment),
      }),
    },
  ];

  return (
    <section aria-labelledby="cashflow-chart-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 id="cashflow-chart-heading" className="text-sm font-semibold text-[#14221B]">
            {simplified ? t('charts.cashTitleSimple') : t('charts.cashTitleFull')}
          </h3>
          <p className="mt-0.5 text-xs text-[#5A6B61]">
            {simplified ? t('charts.cashSubSimple') : t('charts.cashSubFull')}
          </p>
        </div>
        {isStressed && (
          <span className="font-mono text-[11px] font-semibold text-[#8A4F1D]">
            {t('charts.stressActiveNote')}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        {rows.map((row, index) => {
          const absVal = Math.max(0, Math.abs(row.value));
          const widthRatio = Math.min(1, Math.max(absVal > 0 ? 0.02 : 0, absVal / maxScale));
          const widthPct = widthRatio * 100;
          const basePct =
            row.baselineValue !== undefined
              ? Math.min(100, Math.max(0, (Math.max(0, row.baselineValue) / maxScale) * 100))
              : null;
          const markerPct =
            row.secondaryMarkerValue !== undefined
              ? Math.min(100, Math.max(0, (row.secondaryMarkerValue / maxScale) * 100))
              : null;

          const delta = row.baselineValue !== undefined ? row.value - row.baselineValue : 0;

          return (
            <div key={row.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-[#14221B]">{row.label}</span>
                  <span className="ml-1.5 text-[11px] text-[#6B7C72]">· {row.sublabel}</span>
                </div>
                <div className="shrink-0 font-mono font-semibold tabular-nums">
                  <span className={row.valueColor}>
                    {row.value < 0
                      ? `-${formatINR(Math.abs(row.value))}`
                      : formatINR(row.value)}
                  </span>
                  {row.baselineValue !== undefined && delta !== 0 && (
                    <span className="ml-1.5 text-[11px] font-medium text-[#6B7C72]">
                      (vs {formatINR(row.baselineValue)})
                    </span>
                  )}
                </div>
              </div>

              <div className="relative h-3 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                <motion.div
                  className={`h-full w-full origin-left rounded-full ${row.barColor}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: widthRatio }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />

                {markerPct !== null && markerPct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#14221B] transition-[left] duration-300"
                    style={{ left: `${markerPct}%` }}
                    title={row.secondaryMarkerLabel}
                  />
                )}

                {basePct !== null && Math.abs(basePct - widthPct) >= 1 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 border-r-2 border-dashed border-[#43554B]/70"
                    style={{ left: `${basePct}%` }}
                    title={`Baseline: ${formatINR(row.baselineValue ?? 0)}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EFEAE0] pt-3 text-[11px] text-[#5A6B61]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-[#1B4D3E]" aria-hidden="true" />
          {simplified ? t('charts.rowInflowSimple') : t('charts.legendInflow')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-[#8C9A90]" aria-hidden="true" />
          {simplified ? t('charts.rowOutflowSimple') : t('charts.legendOutflow')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-[#3A7D68]" aria-hidden="true" />
          {simplified ? t('charts.legendSurplusSimple') : t('charts.legendSurplusFull')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-[#B96B2B]" aria-hidden="true" />
          {simplified ? t('charts.legendRepaySimple') : t('charts.legendRepayFull')}
        </span>
        {estimatedMonthlyRepayment > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-0.5 bg-[#14221B]" aria-hidden="true" />
            {t('charts.legendEstRepay', { amount: formatINR(estimatedMonthlyRepayment) })}
          </span>
        )}
      </div>
    </section>
  );
}
