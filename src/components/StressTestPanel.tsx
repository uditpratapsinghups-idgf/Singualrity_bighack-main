import { displayScore } from '../utils/mlScore';
import { useTranslation } from 'react-i18next';

import {
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';

import type {
  CreditAssessment,
  StressTestScenario,
} from '../types/credit';

import {
  DEFAULT_STRESS_SCENARIO,
} from '../utils/creditModel';

import { formatINR } from '../utils/format';

import {
  RangeNumberField,
} from './RangeNumberField';

import {
  getPlainReadinessLabel,
} from './StabilityGauge';

interface StressTestPanelProps {
  scenario: StressTestScenario;
  baseline: CreditAssessment;
  stressed: CreditAssessment;
  isMobileFrame: boolean;
  onScenarioChange: (
    scenario: StressTestScenario
  ) => void;
}

const translations = {
  en: {
    title: 'Financial Stress Test',
    description:
      'See how changes in income, expenses and missed payments affect the assessment.',
    reset: 'Reset',
    income: 'Income Reduction',
    expense: 'Expense Increase',
    bounce: 'Additional Failed Payments',
    incomePreset: '25% Less Income',
    expensePreset: '15% More Expenses',
    bouncePreset: '2 Failed Payments',
    severe: 'Combined Stress Test',
    result: 'Stress Test Results',
    normal: 'Original Assessment',
    score: 'Financial Health Score',
    risk: 'Financial Health',
    safety: 'Safety Checks',
    recommended: 'Suggested Loan Amount',
    triggered: 'Attention Required',
    clear: 'Clear',
    before: 'Before',
    after: 'After',
    change: 'Change',
  },

  hi: {
    title: 'वित्तीय तनाव परीक्षण',
    description:
      'देखें कि आय, खर्च और विफल भुगतान में बदलाव से मूल्यांकन कैसे प्रभावित होता है।',
    reset: 'रीसेट करें',
    income: 'आय में कमी',
    expense: 'खर्च में वृद्धि',
    bounce: 'अतिरिक्त विफल भुगतान',
    incomePreset: '25% कम आय',
    expensePreset: '15% अधिक खर्च',
    bouncePreset: '2 विफल भुगतान',
    severe: 'संयुक्त तनाव परीक्षण',
    result: 'तनाव परीक्षण के परिणाम',
    normal: 'मूल मूल्यांकन',
    score: 'वित्तीय स्थिति का स्कोर',
    risk: 'वित्तीय स्थिति',
    safety: 'सुरक्षा जाँच',
    recommended: 'सुझाई गई ऋण राशि',
    triggered: 'ध्यान आवश्यक',
    clear: 'सभी जाँच सफल',
    before: 'पहले',
    after: 'बाद में',
    change: 'बदलाव',
  },

  kn: {
    title: 'ಆರ್ಥಿಕ ಒತ್ತಡ ಪರೀಕ್ಷೆ',
    description:
      'ಆದಾಯ, ವೆಚ್ಚ ಮತ್ತು ವಿಫಲ ಪಾವತಿಗಳಲ್ಲಿನ ಬದಲಾವಣೆಗಳು ಮೌಲ್ಯಮಾಪನದ ಮೇಲೆ ಹೇಗೆ ಪರಿಣಾಮ ಬೀರುತ್ತವೆ ಎಂಬುದನ್ನು ನೋಡಿ.',
    reset: 'ಮರುಹೊಂದಿಸಿ',
    income: 'ಆದಾಯದಲ್ಲಿ ಇಳಿಕೆ',
    expense: 'ವೆಚ್ಚದಲ್ಲಿ ಹೆಚ್ಚಳ',
    bounce: 'ಹೆಚ್ಚುವರಿ ವಿಫಲ ಪಾವತಿಗಳು',
    incomePreset: '25% ಕಡಿಮೆ ಆದಾಯ',
    expensePreset: '15% ಹೆಚ್ಚಿನ ವೆಚ್ಚ',
    bouncePreset: '2 ವಿಫಲ ಪಾವತಿಗಳು',
    severe: 'ಸಂಯೋಜಿತ ಒತ್ತಡ ಪರೀಕ್ಷೆ',
    result: 'ಒತ್ತಡ ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು',
    normal: 'ಮೂಲ ಮೌಲ್ಯಮಾಪನ',
    score: 'ಆರ್ಥಿಕ ಸ್ಥಿತಿಯ ಅಂಕ',
    risk: 'ಆರ್ಥಿಕ ಸ್ಥಿತಿ',
    safety: 'ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆಗಳು',
    recommended: 'ಸೂಚಿಸಲಾದ ಸಾಲದ ಮೊತ್ತ',
    triggered: 'ಗಮನ ಅಗತ್ಯ',
    clear: 'ಎಲ್ಲಾ ಪರಿಶೀಲನೆಗಳು ಯಶಸ್ವಿ',
    before: 'ಮೊದಲು',
    after: 'ನಂತರ',
    change: 'ಬದಲಾವಣೆ',
  },
};

export function isStressActive(
  scenario: StressTestScenario
): boolean {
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
  const { i18n } = useTranslation();

  const lang = (i18n.language || 'en')
    .toLowerCase()
    .split(/[-_]/)[0];

  const text =
    lang === 'hi'
      ? translations.hi
      : lang === 'kn'
        ? translations.kn
        : translations.en;

  const active = isStressActive(scenario);

  const scoreDelta =
    displayScore(stressed) - displayScore(baseline);

  const loanDelta =
    stressed.recommendedLoanAmount -
    baseline.recommendedLoanAmount;

  const updateField = (
    key: keyof StressTestScenario,
    value: number
  ) => {
    onScenarioChange({
      ...scenario,
      [key]: value,
    });
  };

  const togglePreset = (
    key: keyof StressTestScenario,
    value: number
  ) => {
    updateField(
      key,
      scenario[key] === value ? 0 : value
    );
  };

  const buttonStyle = (selected: boolean) =>
    `rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${selected
      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
      : 'border-[#E6DFD1] bg-white text-[#43554B] hover:bg-[#E7F0EC]'
    }`;

  return (
    <section className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-4 sm:p-5">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 flex-1 items-start gap-2">

          <SlidersHorizontal
            className="mt-1 h-4 w-4 shrink-0 text-[#1B4D3E]"
            aria-hidden="true"
          />

          <div>

            <h3 className="text-sm font-bold text-[#14221B]">
              {text.title}
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
              {text.description}
            </p>

          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onScenarioChange({
              ...DEFAULT_STRESS_SCENARIO,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-2 text-xs font-semibold text-[#1B4D3E]"
        >

          <RotateCcw
            className="h-3.5 w-3.5"
            aria-hidden="true"
          />

          {text.reset}

        </button>

      </div>

      {/* Quick stress scenarios */}

      <div className="mt-4 flex flex-wrap gap-2">

        <button
          type="button"
          onClick={() =>
            togglePreset('inflowDipPercent', 25)
          }
          aria-pressed={
            scenario.inflowDipPercent === 25
          }
          className={buttonStyle(
            scenario.inflowDipPercent === 25
          )}
        >
          {text.incomePreset}
        </button>

        <button
          type="button"
          onClick={() =>
            togglePreset('additionalNachBounces', 2)
          }
          aria-pressed={
            scenario.additionalNachBounces === 2
          }
          className={buttonStyle(
            scenario.additionalNachBounces === 2
          )}
        >
          {text.bouncePreset}
        </button>

        <button
          type="button"
          onClick={() =>
            togglePreset('outflowShockPercent', 15)
          }
          aria-pressed={
            scenario.outflowShockPercent === 15
          }
          className={buttonStyle(
            scenario.outflowShockPercent === 15
          )}
        >
          {text.expensePreset}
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
          className="rounded-xl border border-[#E8D2A6] bg-[#FFF6E6] px-3 py-2 text-xs font-semibold text-[#845517]"
        >
          {text.severe}
        </button>

      </div>

      {/* Adjustable controls */}

      <div
        className={`mt-5 grid gap-4 border-t border-[#E6DFD1] pt-4 ${isMobileFrame
            ? 'grid-cols-1'
            : 'grid-cols-1 sm:grid-cols-3'
          }`}
      >

        <RangeNumberField
          id="stress-inflow-dip"
          label={text.income}
          value={scenario.inflowDipPercent}
          min={0}
          max={50}
          step={5}
          suffix="%"
          minLabel="0%"
          maxLabel="-50%"
          onChange={(value) =>
            updateField(
              'inflowDipPercent',
              value
            )
          }
        />

        <RangeNumberField
          id="stress-nach-bounces"
          label={text.bounce}
          value={scenario.additionalNachBounces}
          min={0}
          max={4}
          step={1}
          prefix="+"
          minLabel="+0"
          maxLabel="+4"
          onChange={(value) =>
            updateField(
              'additionalNachBounces',
              value
            )
          }
        />

        <RangeNumberField
          id="stress-outflow-shock"
          label={text.expense}
          value={scenario.outflowShockPercent}
          min={0}
          max={35}
          step={5}
          suffix="%"
          minLabel="0%"
          maxLabel="+35%"
          onChange={(value) =>
            updateField(
              'outflowShockPercent',
              value
            )
          }
        />

      </div>

      {/* Stress test results */}

      <div className="mt-5 border-t border-[#E6DFD1] pt-4">

        <h4 className="text-sm font-bold text-[#14221B]">
          {active ? text.result : text.normal}
        </h4>

        <div
          className={`mt-3 grid gap-3 ${isMobileFrame
              ? 'grid-cols-1'
              : 'grid-cols-1 sm:grid-cols-2'
            }`}
        >

          {/* Financial score */}

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-4">

            <p className="text-xs font-medium text-[#5A6B61]">
              {text.score}
            </p>

            <p className="mt-1 text-xl font-bold text-[#14221B]">
              {displayScore(baseline)}

              {active && (
                <span
                  className={
                    scoreDelta < 0
                      ? 'text-[#A93B2F]'
                      : 'text-[#1B4D3E]'
                  }
                >
                  {' → '}
                  {displayScore(stressed)}
                </span>
              )}
            </p>

            {active && (
              <p className="mt-1 text-xs text-[#5A6B61]">
                {text.change}:{' '}
                {scoreDelta > 0 ? '+' : ''}
                {scoreDelta}
              </p>
            )}

          </div>

          {/* Financial health */}

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-4">

            <p className="text-xs font-medium text-[#5A6B61]">
              {text.risk}
            </p>

            <p className="mt-1 text-sm font-bold text-[#14221B]">
              {getPlainReadinessLabel(
                baseline.readinessTier
              )}
            </p>

            {active &&
              stressed.readinessTier !==
              baseline.readinessTier && (
                <p className="mt-1 text-sm font-bold text-[#A93B2F]">
                  →{' '}
                  {getPlainReadinessLabel(
                    stressed.readinessTier
                  )}
                </p>
              )}

          </div>

          {/* Safety checks */}

          <div className="rounded-xl border border-[#E6DFD1] bg-white p-4">

            <p className="text-xs font-medium text-[#5A6B61]">
              {text.safety}
            </p>

            <p
              className={`mt-1 text-sm font-bold ${stressed.knockOutTriggered
                  ? 'text-[#A93B2F]'
                  : 'text-[#1B4D3E]'
                }`}
            >
              {stressed.knockOutTriggered
                ? text.triggered
                : text.clear}
            </p>

          </div>

          {/* Recommended amount */}

          <div className="rounded-xl border border-[#C8DDD2] bg-[#E7F0EC]/50 p-4">

            <p className="text-xs font-medium text-[#1B4D3E]">
              {text.recommended}
            </p>

            <p className="mt-1 font-mono text-xl font-bold text-[#1B4D3E]">
              {formatINR(
                stressed.recommendedLoanAmount
              )}
            </p>

            {active && (
              <div className="mt-1 space-y-1 text-xs text-[#43554B]">

                <p>
                  {text.before}:{' '}
                  {formatINR(
                    baseline.recommendedLoanAmount
                  )}
                </p>

                <p>
                  {text.change}:{' '}
                  {loanDelta > 0 ? '+' : ''}
                  {formatINR(loanDelta)}
                </p>

              </div>
            )}

          </div>

        </div>
      </div>
    </section>
  );
}