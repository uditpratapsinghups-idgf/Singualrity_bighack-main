import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';

import type {
  StarterTrancheLadder,
} from '../types/credit';

import { formatINR } from '../utils/format';

import {
  translateFinancial,
} from '../utils/financialTranslations';

interface StarterTrancheLadderCardProps {
  ladder: StarterTrancheLadder;
  recommendedLoanAmount: number;
  isMobileFrame: boolean;
}

const translations = {
  en: {
    title: 'Step-by-Step Loan Plan',
    starter: 'Starter Loan',
    stepUp: 'Next Loan Level',
    growth: 'Growth Loan',
    current: 'Current Limit',
    next: 'Next Level',
    future: 'Growth Level',
    months: 'months',
    conditions: 'Requirements',
    reason:
      'Fewer than 25 distinct monthly UPI payers were recorded. The initial loan is capped at ₹15,000 and the model affordability limit, for up to 12 months.',
    firstCondition:
      'The starter limit is based on automatic payment history and regular bank cash deposits.',
    secondCondition:
      'Complete 6 consecutive on-time cycles with zero failed NACH payments; a fresh credit review is required.',
    thirdCondition:
      'Fully repay the second loan and increase UPI QR collections; a fresh credit review is required.',
  },

  hi: {
    title: 'चरणबद्ध ऋण योजना',
    starter: 'प्रारंभिक ऋण',
    stepUp: 'अगला ऋण स्तर',
    growth: 'विकास ऋण',
    current: 'वर्तमान सीमा',
    next: 'अगला स्तर',
    future: 'विकास स्तर',
    months: 'महीने',
    conditions: 'आवश्यक शर्तें',
    reason:
      'हर महीने 25 से कम अलग-अलग UPI भुगतानकर्ता दर्ज हुए हैं। भुगतान का इतिहास बनने तक प्रारंभिक ऋण की सीमा अधिकतम 12 महीनों के लिए ₹15,000 है और भुगतान क्षमता पर निर्भर है।',
    firstCondition:
      'प्रारंभिक सीमा स्वचालित भुगतान के इतिहास और नियमित बैंक नकद जमा पर आधारित है।',
    secondCondition:
      'बिना किसी विफल NACH भुगतान के लगातार 6 भुगतान चक्र समय पर पूरे करें और नई ऋण समीक्षा करवाएं।',
    thirdCondition:
      'दूसरे ऋण का भुगतान और UPI QR संग्रह बढ़ाने के बाद नई ऋण समीक्षा आवश्यक है।',
  },

  kn: {
    title: 'ಹಂತ ಹಂತದ ಸಾಲ ಯೋಜನೆ',
    starter: 'ಆರಂಭಿಕ ಸಾಲ',
    stepUp: 'ಮುಂದಿನ ಸಾಲದ ಹಂತ',
    growth: 'ಬೆಳವಣಿಗೆ ಸಾಲ',
    current: 'ಪ್ರಸ್ತುತ ಮಿತಿ',
    next: 'ಮುಂದಿನ ಹಂತ',
    future: 'ಬೆಳವಣಿಗೆಯ ಹಂತ',
    months: 'ತಿಂಗಳು',
    conditions: 'ಅಗತ್ಯ ಷರತ್ತುಗಳು',
    reason:
      'ತಿಂಗಳಿಗೆ 25 ಕ್ಕಿಂತ ಕಡಿಮೆ ವಿಭಿನ್ನ UPI ಪಾವತಿದಾರರು ದಾಖಲಾಗಿದ್ದಾರೆ. ಮರುಪಾವತಿ ಇತಿಹಾಸ ರೂಪುಗೊಳ್ಳುವವರೆಗೆ ಆರಂಭಿಕ ಸಾಲದ ಮಿತಿ ಗರಿಷ್ಠ 12 ತಿಂಗಳಿಗೆ ₹15,000 ಮತ್ತು ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯಕ್ಕೆ ಒಳಪಟ್ಟಿದೆ.',
    firstCondition:
      'ಆರಂಭಿಕ ಮಿತಿಯು ಸ್ವಯಂಚಾಲಿತ ಪಾವತಿ ಇತಿಹಾಸ ಮತ್ತು ನಿಯಮಿತ ಬ್ಯಾಂಕ್ ನಗದು ಠೇವಣಿಗಳನ್ನು ಆಧರಿಸಿದೆ.',
    secondCondition:
      'ಯಾವುದೇ NACH ಪಾವತಿ ವಿಫಲವಾಗದೆ ಸತತ 6 ಪಾವತಿ ಚಕ್ರಗಳನ್ನು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ. ಹೊಸ ಸಾಲ ಪರಿಶೀಲನೆ ಅಗತ್ಯ.',
    thirdCondition:
      'ಎರಡನೇ ಸಾಲವನ್ನು ಮರುಪಾವತಿಸಿ, UPI QR ಸಂಗ್ರಹ ಹೆಚ್ಚಿಸಿ ಮತ್ತು ಹೊಸ ಸಾಲ ಪರಿಶೀಲನೆಗೆ ಅರ್ಜಿ ನೀಡಿ.',
  },
};

export function StarterTrancheLadderCard({
  ladder,
  recommendedLoanAmount,
  isMobileFrame,
}: StarterTrancheLadderCardProps) {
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

  if (!ladder.isActive) {
    return null;
  }

  const getStageName = (number: number) => {
    switch (number) {
      case 1:
        return text.starter;

      case 2:
        return text.stepUp;

      case 3:
        return text.growth;

      default:
        return String(number);
    }
  };

  const getStatus = (status: string) => {
    switch (status) {
      case 'Current Cap':
        return text.current;

      case 'Next Unlock':
        return text.next;

      case 'Growth Tier':
        return text.future;

      default:
        return translateFinancial(status, lang);
    }
  };

  const getCondition = (condition: string) => {
    switch (condition) {
      case 'Current approved starter cap via NACH & bank cash-deposit regularity':
        return text.firstCondition;

      case 'Unlocks upon 6 consecutive on-time cycles with 0 NACH bounces':
        return text.secondCondition;

      case 'Unlocks after full Tranche 2 repayment + growing UPI QR collections':
        return text.thirdCondition;

      default:
        return translateFinancial(condition, lang);
    }
  };

  const getTenure = (tenure: string) => {
    return tenure.replace(
      /\bmonths?\b/gi,
      text.months
    );
  };

  const originalReason =
    'Thin UPI digital trail detected (<25 unique monthly UPI payers). Initial exposure is safely capped at Tranche 1 (up to ₹15,000, 12-month term) while building formal repayment history.';

  const reason =
    ladder.reason === originalReason
      ? text.reason
      : translateFinancial(ladder.reason, lang);

  return (
    <section
      aria-labelledby="starter-tranche-heading"
      className="rounded-3xl border border-[#C8DDD2] bg-[#F1F6F3] p-5 sm:p-6"
    >

      <div>

        <h3
          id="starter-tranche-heading"
          className="font-display text-lg font-bold text-[#1B4D3E]"
        >
          {text.title}
        </h3>

        <p className="mt-1 text-xs font-medium text-[#43554B]">
          {ladder.programModel}
        </p>

        <p className="mt-2 text-xs leading-relaxed text-[#43554B]">
          {reason}
        </p>

      </div>

      <div
        className={`mt-5 grid gap-4 ${isMobileFrame
          ? 'grid-cols-1'
          : 'grid-cols-1 sm:grid-cols-3'
          }`}
      >

        {ladder.tranches.map((tranche, index) => {
          const isCurrent =
            tranche.trancheNumber === 1;

          const amount = isCurrent
            ? Math.min(
              recommendedLoanAmount,
              tranche.amount
            )
            : tranche.amount;

          return (
            <div
              key={tranche.trancheNumber}
              className={`relative min-w-0 rounded-2xl border p-4 ${isCurrent
                ? 'border-[#A9CDBA] bg-[#E7F0EC]'
                : 'border-[#E6DFD1] bg-[#FFFDF9]'
                }`}
            >

              <div className="flex flex-wrap items-center justify-between gap-2">

                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1B4D3E] text-xs font-bold text-white">
                  {tranche.trancheNumber}
                </span>

                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${isCurrent
                    ? 'bg-[#1B4D3E] text-white'
                    : 'bg-[#EFEAE0] text-[#43554B]'
                    }`}
                >
                  {getStatus(tranche.status)}
                </span>

              </div>

              <h4 className="mt-3 text-sm font-semibold leading-relaxed text-[#14221B]">

                {getStageName(
                  tranche.trancheNumber
                )}

              </h4>

              <p className="mt-2 break-words font-mono text-xl font-extrabold text-[#1B4D3E]">
                {formatINR(amount)}
              </p>

              <p className="mt-1 text-xs font-medium text-[#5A6B61]">
                {getTenure(tranche.tenureLabel)}
              </p>

              <div className="mt-3 border-t border-[#D9E4DD] pt-3">

                <p className="text-xs font-semibold text-[#14221B]">
                  {text.conditions}
                </p>

                <p className="mt-1 text-xs leading-relaxed text-[#43554B]">
                  {getCondition(
                    tranche.unlockCriteria
                  )}
                </p>

              </div>

              {!isMobileFrame &&
                index < ladder.tranches.length - 1 && (
                  <ArrowRight
                    className="absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-[#3A7D68] sm:block"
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