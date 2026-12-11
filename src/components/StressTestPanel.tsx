import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CreditAssessment, StressTestScenario } from '../types/credit';
import { DEFAULT_STRESS_SCENARIO } from '../utils/creditModel';
import { formatINR } from '../utils/format';
import { RangeNumberField } from './RangeNumberField';

interface StressTestPanelProps {
  scenario: StressTestScenario;
  baseline: CreditAssessment;
  stressed: CreditAssessment;
  isMobileFrame: boolean;
  onScenarioChange: (scenario: StressTestScenario) => void;
}

export function isStressActive(scenario: StressTestScenario): boolean {
  return (
    scenario.inflowDipPercent > 0 ||
    scenario.additionalNachBounces > 0 ||
    scenario.outflowShockPercent > 0
  );
}

export function StressTestPanel({
  scenario,
  baseline,
  stressed,
  isMobileFrame,
  onScenarioChange,
}: StressTestPanelProps) {
  const { t } = useTranslation();
  const active = isStressActive(scenario);
  const scoreDelta = stressed.stabilityScore - baseline.stabilityScore;
  const loanDelta = stressed.recommendedLoanAmount - baseline.recommendedLoanAmount;

  const togglePreset = (patch: Partial<StressTestScenario>) => {
    const matchesAll = Object.entries(patch).every(
      ([k, v]) => scenario[k as keyof StressTestScenario] === v
    );
    if (matchesAll) {
      const resetPatch: Partial<StressTestScenario> = {};
      for (const k of Object.keys(patch)) {
        resetPatch[k as keyof StressTestScenario] = 0;
      }
      onScenarioChange({ ...scenario, ...resetPatch });
    } else {
      onScenarioChange({ ...scenario, ...patch });
    }
  };

  const handleField = <K extends keyof StressTestScenario>(
    key: K,
    value: StressTestScenario[K]
  ) => {
    onScenarioChange({
      ...scenario,
      [key]: value,
    });
  };

  return (
    <section
      aria-labelledby="stress-test-heading"
      className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <SlidersHorizontal
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]"
            aria-hidden="true"
          />
          <div>
            <h3 id="stress-test-heading" className="text-sm font-semibold text-[#14221B]">
              {t('charts.stressTitle')}
            </h3>
            <p className="text-xs text-[#5A6B61]">
              {t('charts.stressSub')}
            </p>
          </div>
        </div>

        {active && (
          <button
            type="button"
            onClick={() => onScenarioChange({ ...DEFAULT_STRESS_SCENARIO })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-3 py-1 text-xs font-semibold text-[#14221B] hover:bg-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{t('charts.stressReset')}</span>
          </button>
        )}
      </div>

      {/* Quick Scenario Toggle Buttons */}
      <div className="mt-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => togglePreset({ inflowDipPercent: 25 })}
          aria-pressed={scenario.inflowDipPercent === 25}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
            scenario.inflowDipPercent === 25
              ? 'border-[#B96B2B] bg-[#FBF2E6] text-[#8A4F1D]'
              : 'border-[#E6DFD1] bg-white text-[#43554B] hover:border-[#C8DDD2]'
          }`}
        >
          {t('charts.stressPresetDip')}
        </button>

        <button
          type="button"
          onClick={() => togglePreset({ additionalNachBounces: 2 })}
          aria-pressed={scenario.additionalNachBounces === 2}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
            scenario.additionalNachBounces === 2
              ? 'border-[#A93B2F] bg-[#FDF1EF] text-[#A93B2F]'
              : 'border-[#E6DFD1] bg-white text-[#43554B] hover:border-[#C8DDD2]'
          }`}
        >
          {t('charts.stressPresetBounce')}
        </button>

        <button
          type="button"
          onClick={() => togglePreset({ outflowShockPercent: 15 })}
          aria-pressed={scenario.outflowShockPercent === 15}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
            scenario.outflowShockPercent === 15
              ? 'border-[#B96B2B] bg-[#FBF2E6] text-[#8A4F1D]'
              : 'border-[#E6DFD1] bg-white text-[#43554B] hover:border-[#C8DDD2]'
          }`}
        >
          {t('charts.stressPresetSpike')}
        </button>

        <button
          type="button"
          onClick={() =>
            onScenarioChange({
              inflowDipPercent: 25,
              additionalNachBounces: 2,
              outflowShockPercent: 10,
            })
          }
          className="rounded-full border border-[#D8D0C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#14221B] transition-colors hover:bg-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
        >
          {t('charts.stressPresetSevere')}
        </button>
      </div>

      {/* Fine-Grained Bank / Cash-Flow Downside Sliders */}
      <div
        className={`mt-4 grid gap-4 border-t border-[#E6DFD1] pt-4 ${
          isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        <RangeNumberField
          id="stress-inflow-dip"
          label={t('charts.stressSliderDip')}
          value={scenario.inflowDipPercent}
          min={0}
          max={50}
          step={5}
          suffix="%"
          minLabel="0%"
          maxLabel="-50%"
          onChange={(v) => handleField('inflowDipPercent', v)}
        />

        <RangeNumberField
          id="stress-nach-bounces"
          label={t('charts.stressSliderBounce')}
          value={scenario.additionalNachBounces}
          min={0}
          max={4}
          step={1}
          prefix="+"
          minLabel="+0"
          maxLabel="+4"
          onChange={(v) => handleField('additionalNachBounces', v)}
        />

        <RangeNumberField
          id="stress-outflow-shock"
          label={t('charts.stressSliderSpike')}
          value={scenario.outflowShockPercent}
          min={0}
          max={35}
          step={5}
          suffix="%"
          minLabel="0%"
          maxLabel="+35%"
          onChange={(v) => handleField('outflowShockPercent', v)}
        />
      </div>

      {/* Live Baseline vs. Stressed Comparison Strip */}
      <div className="mt-4 border-t border-[#E6DFD1] pt-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5A6B61]">
          <span>{active ? t('charts.stressImpactActive') : t('charts.stressBaseline')}</span>
          <span className="font-mono tabular-nums">{t('charts.stressDeterministic')}</span>
        </div>

        <dl
          className={`mt-2.5 grid gap-3 text-xs ${
            isMobileFrame ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          <div className="rounded-xl border border-[#E6DFD1] bg-white p-3">
            <dt className="text-[11px] text-[#6B7C72]">{t('charts.stressScore')}</dt>
            <dd className="mt-0.5 font-mono font-bold text-[#14221B] tabular-nums">
              {baseline.stabilityScore}
              {active && (
                <span className={scoreDelta < 0 ? ' text-[#A93B2F]' : ' text-[#43554B]'}>
                  {' '}
                  → {stressed.stabilityScore} ({scoreDelta})
                </span>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-3">
            <dt className="text-[11px] text-[#6B7C72]">{t('charts.stressTier')}</dt>
            <dd className="mt-0.5 font-semibold text-[#14221B]">
              {baseline.readinessTier}
              {active && stressed.readinessTier !== baseline.readinessTier && (
                <span className="text-[#A93B2F]"> → {stressed.readinessTier}</span>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-3">
            <dt className="text-[11px] text-[#6B7C72]">{t('charts.stressSafety')}</dt>
            <dd
              className={`mt-0.5 font-semibold ${
                stressed.knockOutTriggered ? 'text-[#A93B2F]' : 'text-[#1B4D3E]'
              }`}
            >
              {stressed.knockOutTriggered ? t('lender.triggered') : t('lender.clear')}
            </dd>
          </div>

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-3">
            <dt className="text-[11px] text-[#6B7C72]">{t('charts.stressLimit')}</dt>
            <dd className="mt-0.5 font-mono font-bold text-[#14221B] tabular-nums">
              {formatINR(stressed.recommendedLoanAmount)}
              {active && loanDelta !== 0 && (
                <span className="block text-[10px] font-medium text-[#A93B2F]">
                  {loanDelta < 0 ? `-${formatINR(Math.abs(loanDelta))}` : `+${formatINR(loanDelta)}`}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
