import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import type {
  CreditAssessment,
} from '../types/credit';

import { formatINR } from '../utils/format';

interface CashFlowChartProps {
  assessment: CreditAssessment;
  baselineAssessment?: CreditAssessment;
  isStressed?: boolean;
  simplified?: boolean;
}

const translations = {
  en: {
    title: 'Your Monthly Money Flow',
    subtitle: 'How money comes in and goes out',
    income: 'Money Coming In',
    expense: 'Money Going Out',
    surplus: 'Money Left Each Month',
    deficit: 'Monthly Shortfall',
    capacity: 'Repayment Capacity',
    incomeDescription: 'Average monthly income',
    expenseDescription: 'Average monthly expenses',
    surplusDescription: 'Income minus expenses',
    deficitDescription: 'Expenses exceed income',
    capacityDescription: 'Maximum estimated monthly repayment',
    instalment: 'Estimated Instalment',
    monthly: 'Monthly',
    weekly: 'Weekly',
    daily: 'Daily',
    baseline: 'Original Amount',
    stressed: 'After Stress Test',
    repayment: 'Estimated Monthly Repayment',
    ofSurplus: 'of remaining income',
    noRepayment: 'No repayment amount available',
  },

  hi: {
    title: 'आपका मासिक नकदी प्रवाह',
    subtitle: 'पैसा कैसे आता है और खर्च होता है',
    income: 'प्राप्त राशि',
    expense: 'खर्च की गई राशि',
    surplus: 'हर महीने बची राशि',
    deficit: 'मासिक कमी',
    capacity: 'ऋण चुकाने की क्षमता',
    incomeDescription: 'औसत मासिक आय',
    expenseDescription: 'औसत मासिक खर्च',
    surplusDescription: 'आय में से खर्च घटाने पर बची राशि',
    deficitDescription: 'खर्च आय से अधिक है',
    capacityDescription: 'अनुमानित अधिकतम मासिक भुगतान',
    instalment: 'अनुमानित किस्त',
    monthly: 'मासिक',
    weekly: 'साप्ताहिक',
    daily: 'प्रतिदिन',
    baseline: 'मूल राशि',
    stressed: 'जोखिम परीक्षण के बाद',
    repayment: 'अनुमानित मासिक ऋण भुगतान',
    ofSurplus: 'बची हुई आय का',
    noRepayment: 'भुगतान के लिए राशि उपलब्ध नहीं है',
  },

  kn: {
    title: 'ನಿಮ್ಮ ಮಾಸಿಕ ಹಣದ ಹರಿವು',
    subtitle: 'ಹಣ ಹೇಗೆ ಬರುತ್ತದೆ ಮತ್ತು ಖರ್ಚಾಗುತ್ತದೆ',
    income: 'ಬಂದ ಹಣ',
    expense: 'ಖರ್ಚಾದ ಹಣ',
    surplus: 'ಪ್ರತಿ ತಿಂಗಳು ಉಳಿಯುವ ಹಣ',
    deficit: 'ಮಾಸಿಕ ಕೊರತೆ',
    capacity: 'ಸಾಲ ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯ',
    incomeDescription: 'ಸರಾಸರಿ ಮಾಸಿಕ ಆದಾಯ',
    expenseDescription: 'ಸರಾಸರಿ ಮಾಸಿಕ ವೆಚ್ಚ',
    surplusDescription: 'ಆದಾಯದಿಂದ ವೆಚ್ಚ ಕಳೆದ ನಂತರ ಉಳಿದ ಹಣ',
    deficitDescription: 'ವೆಚ್ಚವು ಆದಾಯಕ್ಕಿಂತ ಹೆಚ್ಚಾಗಿದೆ',
    capacityDescription: 'ಅಂದಾಜು ಗರಿಷ್ಠ ಮಾಸಿಕ ಮರುಪಾವತಿ',
    instalment: 'ಅಂದಾಜು ಕಂತು',
    monthly: 'ಮಾಸಿಕ',
    weekly: 'ವಾರಕ್ಕೊಮ್ಮೆ',
    daily: 'ಪ್ರತಿದಿನ',
    baseline: 'ಮೂಲ ಮೊತ್ತ',
    stressed: 'ಅಪಾಯ ಪರೀಕ್ಷೆಯ ನಂತರ',
    repayment: 'ಅಂದಾಜು ಮಾಸಿಕ ಸಾಲ ಮರುಪಾವತಿ',
    ofSurplus: 'ಉಳಿದ ಆದಾಯದಲ್ಲಿ',
    noRepayment: 'ಮರುಪಾವತಿಗೆ ಹಣ ಲಭ್ಯವಿಲ್ಲ',
  },
};

export function CashFlowChart({
  assessment,
  baselineAssessment,
  isStressed = false,
  simplified = false,
}: CashFlowChartProps) {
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

  const {
    effectiveSignals,
    monthlyNetSurplus,
    maxSafeMonthlyRepayment,
    maxRepaymentRatioPercent,
    estimatedMonthlyRepayment,
    periodicInstalment,
    repaymentSchedule,
  } = assessment;

  const income = effectiveSignals.avgMonthlyInflow;

  const expense = effectiveSignals.avgMonthlyOutflow;

  const isDeficit = monthlyNetSurplus < 0;

  const schedule =
    repaymentSchedule === 'Daily'
      ? text.daily
      : repaymentSchedule === 'Weekly'
        ? text.weekly
        : text.monthly;

  const baseSignals =
    baselineAssessment?.effectiveSignals;

  const rows = [
    {
      id: 'income',
      label: text.income,
      description: text.incomeDescription,
      value: income,
      baseline: baseSignals?.avgMonthlyInflow,
      color: 'bg-[#1B4D3E]',
      valueColor: 'text-[#1B4D3E]',
    },

    {
      id: 'expense',
      label: text.expense,
      description: text.expenseDescription,
      value: expense,
      baseline: baseSignals?.avgMonthlyOutflow,
      color: 'bg-[#81968C]',
      valueColor: 'text-[#43554B]',
    },

    {
      id: 'surplus',
      label: isDeficit
        ? text.deficit
        : text.surplus,
      description: isDeficit
        ? text.deficitDescription
        : text.surplusDescription,
      value: monthlyNetSurplus,
      baseline:
        baselineAssessment?.monthlyNetSurplus,
      color: isDeficit
        ? 'bg-[#B85042]'
        : 'bg-[#3A7D68]',
      valueColor: isDeficit
        ? 'text-[#A93B2F]'
        : 'text-[#1B4D3E]',
    },

    {
      id: 'capacity',
      label: text.capacity,
      description:
        lang === 'hi' || lang === 'kn'
          ? `${text.ofSurplus} ${maxRepaymentRatioPercent}%`
          : `${maxRepaymentRatioPercent}% ${text.ofSurplus}`,
      value: maxSafeMonthlyRepayment,
      baseline:
        baselineAssessment?.maxSafeMonthlyRepayment,
      color: 'bg-[#C4934C]',
      valueColor: 'text-[#845517]',
    },
  ];

  const maxScale = Math.max(
    1,
    ...rows.map((row) => Math.abs(row.value)),
    ...rows.map((row) =>
      Math.abs(row.baseline ?? 0)
    ),
    estimatedMonthlyRepayment
  );

  return (
    <section className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-6">

      <div>

        <h2 className="font-display text-lg font-semibold text-[#14221B]">
          {text.title}
        </h2>

        <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
          {text.subtitle}
        </p>

      </div>

      <div className="mt-5 space-y-5">

        {rows.map((row) => {
          const width = Math.min(
            100,
            (Math.abs(row.value) / maxScale) * 100
          );

          return (
            <div key={row.id}>

              <div className="flex flex-wrap items-center justify-between gap-2">

                <p className="text-sm font-semibold text-[#14221B]">
                  {row.label}
                </p>

                <p
                  className={`font-mono text-sm font-bold ${row.valueColor}`}
                >
                  {formatINR(row.value)}
                </p>

              </div>

              {!simplified && (
                <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
                  {row.description}
                </p>
              )}

              <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-[#EFEAE0]">

                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${width}%`,
                  }}
                  transition={{
                    duration: 0.55,
                    ease: 'easeOut',
                  }}
                  className={`h-full rounded-full ${row.color}`}
                />

                {row.id === 'capacity' &&
                  estimatedMonthlyRepayment > 0 && (
                    <div
                      className="absolute top-0 h-full w-0.5 bg-[#14221B]"
                      style={{
                        left: `${Math.min(
                          99.5,
                          (estimatedMonthlyRepayment /
                            maxScale) *
                          100
                        )}%`,
                      }}
                      title={`${text.repayment}: ${formatINR(
                        estimatedMonthlyRepayment
                      )}`}
                    />
                  )}

              </div>

              {isStressed &&
                row.baseline !== undefined && (
                  <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-[#5A6B61]">

                    <span>
                      {text.baseline}:{' '}
                      {formatINR(row.baseline)}
                    </span>

                    <span>
                      {text.stressed}:{' '}
                      {formatINR(row.value)}
                    </span>

                  </div>
                )}

            </div>
          );
        })}

      </div>

      <div className="mt-5 rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/50 p-4">

        <p className="text-xs font-semibold text-[#1B4D3E]">
          {text.repayment}
        </p>

        <p className="mt-1 font-mono text-xl font-bold text-[#1B4D3E]">
          {formatINR(estimatedMonthlyRepayment)}
        </p>

        {estimatedMonthlyRepayment > 0 ? (
          <p className="mt-1 text-xs leading-relaxed text-[#43554B]">

            {text.instalment}:{' '}
            {formatINR(periodicInstalment)}
            {' · '}
            {schedule}

          </p>
        ) : (
          <p className="mt-1 text-xs text-[#43554B]">
            {text.noRepayment}
          </p>
        )}

      </div>

    </section>
  );
}