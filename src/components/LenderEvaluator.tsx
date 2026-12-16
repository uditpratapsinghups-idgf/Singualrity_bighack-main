import { OfferEditor } from './OfferEditor';
import type { OfferKind, OfferTerms } from '../utils/offerTerms';
import { CgtmsePanel } from './CgtmsePanel';
import { displayScore } from '../utils/mlScore';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MapPin,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

import type {
  CreditAssessment,
  LoanApplication,
  StressTestScenario,
  UnderwriterStatus,
} from '../types/credit';

import { formatINR, formatPercent } from '../utils/format';

import {
  translateFinancial,
} from '../utils/financialTranslations';

import { CashFlowChart } from './CashFlowChart';
import { MLScoreCard } from './MLScoreCard';
import { MLExplanation } from './MLExplanation';

import {
  getPlainReadinessLabel,
  StabilityGauge,
} from './StabilityGauge';

import {
  StarterTrancheLadderCard,
} from './StarterTrancheLadderCard';

import {
  isStressActive,
  StressTestPanel,
} from './StressTestPanel';

interface LenderEvaluatorProps {
  application: LoanApplication;
  baselineAssessment: CreditAssessment;
  activeAssessment: CreditAssessment;
  stressScenario: StressTestScenario;
  isMobileFrame: boolean;
  onStressScenarioChange: (
    scenario: StressTestScenario
  ) => void;
  onReject: (appId: string) => Promise<void>;
  onRejected: () => void;
  onReviewStatusChange: (
    appId: string,
    status: UnderwriterStatus,
    terms?: OfferTerms
  ) => Promise<boolean>;
}

interface PlainReason {
  title: string;
  detail: string;
  tone: 'good' | 'neutral' | 'attention';
}

// Additional lender dashboard translations

const lenderTranslations: Record<
  string,
  { hi: string; kn: string }
> = {
  'Digital-Verified · Standard AA': {
    hi: 'डिजिटल सत्यापित · सामान्य AA',
    kn: 'ಡಿಜಿಟಲ್ ಪರಿಶೀಲನೆ · ಸಾಮಾನ್ಯ AA',
  },

  'Cash-Heavy · Outflow-Verified': {
    hi: 'नकद आधारित · खर्च सत्यापित',
    kn: 'ನಗದು ಆಧಾರಿತ · ವೆಚ್ಚ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
  },

  'NACH / Auto-Debit Discipline': {
    hi: 'NACH / स्वचालित भुगतान अनुशासन',
    kn: 'NACH / ಸ್ವಯಂಚಾಲಿತ ಪಾವತಿ ಶಿಸ್ತು',
  },

  'Cash-Deposit Regularity': {
    hi: 'नकद जमा की नियमितता',
    kn: 'ನಗದು ಠೇವಣಿಯ ನಿಯಮಿತತೆ',
  },

  'Liquidity Cushion': {
    hi: 'उपलब्ध अतिरिक्त धन',
    kn: 'ಲಭ್ಯವಿರುವ ಹೆಚ್ಚುವರಿ ಹಣ',
  },

  'Cash-Flow Stability (CV)': {
    hi: 'नकदी प्रवाह की स्थिरता (CV)',
    kn: 'ನಗದು ಹರಿವಿನ ಸ್ಥಿರತೆ (CV)',
  },

  'Unique UPI Payers': {
    hi: 'अलग-अलग UPI भुगतानकर्ता',
    kn: 'ವಿಭಿನ್ನ UPI ಪಾವತಿದಾರರು',
  },

  'Unique UPI Payers (Exempt)': {
    hi: 'अलग-अलग UPI भुगतानकर्ता (छूट)',
    kn: 'ವಿಭಿನ್ನ UPI ಪಾವತಿದಾರರು (ವಿನಾಯಿತಿ)',
  },

  'NACH / Auto-Debit Bounce Ceiling': {
    hi: 'स्वचालित भुगतान विफलता की अधिकतम सीमा',
    kn: 'ಸ್ವಯಂಚಾಲಿತ ಪಾವತಿ ವಿಫಲತೆಯ ಗರಿಷ್ಠ ಮಿತಿ',
  },

  'Positive Verified Monthly Net Surplus': {
    hi: 'सत्यापित सकारात्मक मासिक शेष राशि',
    kn: 'ಪರಿಶೀಲಿಸಿದ ಧನಾತ್ಮಕ ಮಾಸಿಕ ಉಳಿಕೆ',
  },

  '≤ 2 bounces in 6 months': {
    hi: '6 महीनों में अधिकतम 2 विफल भुगतान',
    kn: '6 ತಿಂಗಳಲ್ಲಿ ಗರಿಷ್ಠ 2 ವಿಫಲ ಪಾವತಿಗಳು',
  },

  '> ₹0 monthly net surplus': {
    hi: 'मासिक शेष राशि ₹0 से अधिक',
    kn: 'ಮಾಸಿಕ ಉಳಿಕೆ ₹0 ಕ್ಕಿಂತ ಹೆಚ್ಚು',
  },

  'Pass — within acceptable mandate dishonor limit': {
    hi: 'सफल — भुगतान विफलता स्वीकार्य सीमा में है',
    kn: 'ಯಶಸ್ವಿ — ಪಾವತಿ ವಿಫಲತೆ ಸ್ವೀಕಾರಾರ್ಹ ಮಿತಿಯಲ್ಲಿದೆ',
  },

  'Pass — positive verified surplus available for repayment': {
    hi: 'सफल — ऋण भुगतान के लिए अतिरिक्त राशि उपलब्ध है',
    kn: 'ಯಶಸ್ವಿ — ಸಾಲ ಮರುಪಾವತಿಗೆ ಹೆಚ್ಚುವರಿ ಹಣ ಲಭ್ಯವಿದೆ',
  },

  'Forced Watchlist tier · Max Repayment capped at 18% of surplus · 6-month pilot cap': {
    hi: 'निगरानी आवश्यक · अधिकतम भुगतान शेष राशि का 18% · 6 महीने की परीक्षण सीमा',
    kn: 'ಮೇಲ್ವಿಚಾರಣೆ ಅಗತ್ಯ · ಗರಿಷ್ಠ ಮರುಪಾವತಿ ಉಳಿಕೆಯ 18% · 6 ತಿಂಗಳ ಪ್ರಾಯೋಗಿಕ ಮಿತಿ',
  },

  'Forced Watchlist tier · Exposure set to ₹0 until verified cash surplus turns positive': {
    hi: 'निगरानी आवश्यक · सकारात्मक शेष राशि होने तक ऋण सीमा ₹0',
    kn: 'ಮೇಲ್ವಿಚಾರಣೆ ಅಗತ್ಯ · ಧನಾತ್ಮಕ ಉಳಿಕೆ ಬರುವವರೆಗೆ ಸಾಲದ ಮಿತಿ ₹0',
  },

  'Cash-Heavy Dynamic (35 / 30 / 20 / 15)': {
    hi: 'नकद आधारित मूल्यांकन (35 / 30 / 20 / 15)',
    kn: 'ನಗದು ಆಧಾರಿತ ಮೌಲ್ಯಮಾಪನ (35 / 30 / 20 / 15)',
  },

  'Standard AA 4-Signal (30 / 25 / 25 / 20)': {
    hi: 'सामान्य AA के 4 संकेतक (30 / 25 / 25 / 20)',
    kn: 'ಸಾಮಾನ್ಯ AA 4 ಸೂಚಕಗಳು (30 / 25 / 25 / 20)',
  },

  'Knock-Out': {
    hi: 'अयोग्यता का नियम',
    kn: 'ಅನರ್ಹತೆಯ ನಿಯಮ',
  },

  'Strength': {
    hi: 'मजबूत पक्ष',
    kn: 'ಬಲವಾದ ಅಂಶ',
  },

  'Watch': {
    hi: 'निगरानी',
    kn: 'ಮೇಲ್ವಿಚಾರಣೆ',
  },

  'Sizing': {
    hi: 'ऋण राशि निर्धारण',
    kn: 'ಸಾಲದ ಮೊತ್ತದ ನಿರ್ಧಾರ',
  },

  'Inclusion': {
    hi: 'वित्तीय समावेशन',
    kn: 'ಆರ್ಥಿಕ ಒಳಗೊಳ್ಳುವಿಕೆ',
  },

  'Verified monthly net surplus is zero or negative': {
    hi: 'सत्यापित मासिक शेष राशि शून्य या नकारात्मक है',
    kn: 'ಪರಿಶೀಲಿಸಿದ ಮಾಸಿಕ ಉಳಿಕೆ ಶೂನ್ಯ ಅಥವಾ ಋಣಾತ್ಮಕವಾಗಿದೆ',
  },

  'Cash-Heavy · Outflow-Verified dynamic weighting applied': {
    hi: 'नकद आधारित व्यवसाय के लिए सत्यापित खर्च के अनुसार मूल्यांकन किया गया',
    kn: 'ನಗದು ಆಧಾರಿತ ವ್ಯವಹಾರಕ್ಕೆ ಪರಿಶೀಲಿಸಿದ ವೆಚ್ಚದ ಆಧಾರದ ಮೇಲೆ ಮೌಲ್ಯಮಾಪನ ಮಾಡಲಾಗಿದೆ',
  },
};

// Assessment reasons

function buildPlainReasons(
  assessment: CreditAssessment,
  requestedLoan: number,
  t: TFunction
): PlainReason[] {
  const reasons: PlainReason[] = [];

  const {
    monthlyNetSurplus,
    effectiveSignals,
    knockOutTriggered,
    recommendedLoanAmount,
    isCashHeavyProfile,
    maxSafeMonthlyRepayment,
  } = assessment;

  if (monthlyNetSurplus > 0) {
    reasons.push({
      title: t('lender.reasonSurplusGoodTitle'),
      detail: t('lender.reasonSurplusGoodDetail', {
        surplus: formatINR(monthlyNetSurplus),
        maxRepay: formatINR(maxSafeMonthlyRepayment),
      }),
      tone: 'good',
    });
  } else {
    reasons.push({
      title: t('lender.reasonSurplusBadTitle'),
      detail: t('lender.reasonSurplusBadDetail'),
      tone: 'attention',
    });
  }

  if (effectiveSignals.nachBounces6m === 0) {
    reasons.push({
      title: t('lender.reasonCleanNachTitle'),
      detail: t('lender.reasonCleanNachDetail'),
      tone: 'good',
    });
  } else if (effectiveSignals.nachBounces6m <= 2) {
    reasons.push({
      title: t('lender.reasonMinorNachTitle'),
      detail: t('lender.reasonMinorNachDetail', {
        count: effectiveSignals.nachBounces6m,
      }),
      tone: 'neutral',
    });
  } else {
    reasons.push({
      title: t('lender.reasonManyNachTitle'),
      detail: t('lender.reasonManyNachDetail', {
        count: effectiveSignals.nachBounces6m,
      }),
      tone: 'attention',
    });
  }

  if (effectiveSignals.inflowOutflowCv <= 0.2) {
    reasons.push({
      title: t('lender.reasonSteadyCvTitle'),
      detail: t('lender.reasonSteadyCvDetail'),
      tone: 'good',
    });
  } else {
    reasons.push({
      title: t('lender.reasonUnevenCvTitle'),
      detail: t('lender.reasonUnevenCvDetail'),
      tone: 'neutral',
    });
  }

  if (isCashHeavyProfile) {
    reasons.push({
      title: t('lender.reasonCashShopTitle'),
      detail: t('lender.reasonCashShopDetail', {
        regularity:
          effectiveSignals.cashDepositRegularity,
      }),
      tone: 'good',
    });
  } else if (effectiveSignals.uniqueUpiPayersPerMonth >= 40) {
    reasons.push({
      title: t('lender.reasonBroadUpiTitle'),
      detail: t('lender.reasonBroadUpiDetail', {
        count:
          effectiveSignals.uniqueUpiPayersPerMonth,
      }),
      tone: 'good',
    });
  }

  if (
    !knockOutTriggered &&
    recommendedLoanAmount < requestedLoan
  ) {
    reasons.push({
      title: t('lender.reasonRightSizedTitle'),
      detail: t('lender.reasonRightSizedDetail', {
        requested: formatINR(requestedLoan),
        recommended: formatINR(recommendedLoanAmount),
      }),
      tone: 'neutral',
    });
  }

  return reasons;
}

// Risk summary

function getRiskSummary(
  assessment: CreditAssessment,
  t: TFunction
) {
  if (
    assessment.monthlyNetSurplus <= 0 ||
    assessment.knockOutTriggered ||
    assessment.readinessTier === 'Watchlist'
  ) {
    return {
      headline: t('lender.riskHigherHeadline'),
      badge: t('lender.filterAttention'),
      badgeClass:
        'border-[#E6B8AF] bg-[#FDF1EF] text-[#A93B2F]',
      summary: t('lender.riskHigherSummary'),
    };
  }

  if (assessment.readinessTier === 'Strong') {
    return {
      headline: t('lender.riskLowerHeadline'),
      badge: t('lender.filterLower'),
      badgeClass:
        'border-[#C8DDD2] bg-[#E7F0EC] text-[#1B4D3E]',
      summary: t('lender.riskLowerSummary'),
    };
  }

  return {
    headline: t('lender.riskModerateHeadline'),
    badge: t('lender.filterModerate'),
    badgeClass:
      'border-[#E2D4BC] bg-[#FBF2E6] text-[#8A4F1D]',
    summary: t('lender.riskModerateSummary'),
  };
}

// Decision styling

function getDecisionStyle(
  status: UnderwriterStatus
) {
  switch (status) {
    case 'Approved Terms':
      return 'border-[#C8DDD2] bg-[#E7F0EC] text-[#1B4D3E]';

    case 'Starter Tranche Offered':
      return 'border-[#C8DDD2] bg-[#F1F6F3] text-[#256350]';

    case 'Watchlist Hold':
      return 'border-[#E6B8AF] bg-[#FDF1EF] text-[#A93B2F]';

    default:
      return 'border-[#E6DFD1] bg-[#F4EFE6] text-[#43554B]';
  }
}

export function LenderEvaluator({
  application,
  baselineAssessment,
  activeAssessment,
  stressScenario,
  isMobileFrame,
  onStressScenarioChange,
  onReject,
  onRejected,
  onReviewStatusChange,
}: LenderEvaluatorProps) {

  // Language integration

  const [rejecting, setRejecting] = useState(false);
  const [rejectFailed, setRejectFailed] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function rejectRequest() {
    if (!window.confirm(t('lender.confirmReject'))) return;
    setRejecting(true);
    setRejectFailed(false);
    try {
      await onReject(application.id);
      if (mounted.current) onRejected();
    } catch {
      if (mounted.current) {
        setRejectFailed(true);
        setRejecting(false);
      }
    }
  }

  const { t, i18n } = useTranslation();

  const language = (
    i18n.language ||
    i18n.resolvedLanguage ||
    'en'
  )
    .toLowerCase()
    .split(/[-_]/)[0];

  // Translation helper

  const tr = (value: unknown): string => {
    if (value === null || value === undefined) {
      return '';
    }

    const text = String(value).trim();

    if (!text || language === 'en') {
      return text;
    }

    if (language !== 'hi' && language !== 'kn') {
      return text;
    }

    const localTranslation =
      lenderTranslations[text]?.[language];

    if (localTranslation) {
      return localTranslation;
    }

    const financialTranslation =
      translateFinancial(text, language);

    if (financialTranslation !== text) {
      return financialTranslation;
    }

    // Translate dynamic payment bounce counts

    const bounceMatch = text.match(
      /^(\d+)\s+bounces?\s+\(6m\)$/i
    );

    if (bounceMatch) {
      const count = bounceMatch[1];

      return language === 'hi'
        ? `6 महीनों में ${count} विफल भुगतान`
        : `6 ತಿಂಗಳಲ್ಲಿ ${count} ವಿಫಲ ಪಾವತಿಗಳು`;
    }

    // Translate monthly monetary values

    if (/^-?₹[\d,.]+\/mo$/.test(text)) {
      const amount = text.replace('/mo', '');

      return language === 'hi'
        ? `${amount} प्रति माह`
        : `${amount} ಪ್ರತಿ ತಿಂಗಳು`;
    }

    // Fall back to existing i18next resources

    return t(text, {
      defaultValue: text,
      keySeparator: false,
      nsSeparator: false,
    });
  };

  // Component states

  const [showStressSection, setShowStressSection] =
    useState(false);

  const [showSignalsSection, setShowSignalsSection] =
    useState(false);

  const [showPolicySection, setShowPolicySection] =
    useState(false);

  const stressActive = isStressActive(stressScenario);
  const [offerKind, setOfferKind] = useState<OfferKind | null>(null);
  useEffect(() => { setOfferKind(null); }, [application.id, stressActive]);
  const offerPolicy = baselineAssessment.ml;
  const canOffer = !!offerPolicy && offerPolicy.terms.recommendedLoan >= 5000
    && !stressActive && !application.offers?.some(o => o.response === 'accepted');

  const riskSummary = getRiskSummary(
    activeAssessment,
    t
  );

  const plainReasons = buildPlainReasons(
    activeAssessment,
    application.requestedLoan,
    t
  );

  const fitsRequestedLoan =
    activeAssessment.recommendedLoanAmount >=
    application.requestedLoan;

  const translateStatus = (
    status: UnderwriterStatus
  ) => {
    switch (status) {
      case 'Approved Terms':
        return t('common.statusApproved');

      case 'Starter Tranche Offered':
        return t('common.statusStarter');

      case 'Watchlist Hold':
        return t('common.statusWatchlist');

      default:
        return t('common.statusPending');
    }
  };

  return (
    <div className="space-y-6">

      {/* Applicant Header */}

      <section className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 shadow-[0_14px_40px_-28px_rgba(20,34,27,0.18)] sm:p-7">

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

          <div className="space-y-2.5">

            <div className="flex flex-wrap items-center gap-2">

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-[#F4EFE6] px-3 py-1 font-mono text-xs font-semibold text-[#14221B]">
                {application.referenceCode}
              </span>

              {application.source === 'borrower-consent' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C8DDD2] bg-[#E7F0EC] px-3 py-1 text-xs font-semibold text-[#1B4D3E]">

                  <Sparkles
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />

                  {t('lender.liveSubmission')}
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getDecisionStyle(
                  application.reviewStatus
                )}`}
              >
                <Clock
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />

                {t('lender.statusPrefix', {
                  status: translateStatus(
                    application.reviewStatus
                  ),
                })}
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-semibold text-[#14221B] sm:text-3xl">
                {application.businessName}
              </h1>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#43554B]">

                <span className="inline-flex items-center gap-1.5">
                  <Building2
                    className="h-4 w-4 text-[#1B4D3E]"
                    aria-hidden="true"
                  />

                  {tr(application.businessType)}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <MapPin
                    className="h-4 w-4 text-[#1B4D3E]"
                    aria-hidden="true"
                  />

                  {application.location}
                </span>

                <span className="font-mono text-xs text-[#5A6B61]">
                  {application.accountMask} ·{' '}
                  {application.aaSourceLabel}
                </span>
              </div>

              {application.sectorNote && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#5A6B61]">
                  {tr(application.sectorNote)}
                </p>
              )}
            </div>
          </div>

          {/* Risk Summary */}

          <div
            className={`shrink-0 rounded-2xl border px-4 py-3 ${activeAssessment.knockOutTriggered ||
              activeAssessment.readinessTier === 'Watchlist'
              ? 'border-[#E6B8AF] bg-[#FDF1EF]/70'
              : activeAssessment.readinessTier === 'Strong'
                ? 'border-[#C8DDD2] bg-[#E7F0EC]/70'
                : 'border-[#E2D4BC] bg-[#FBF2E6]/70'
              }`}
          >

            <p className="text-xs font-semibold text-[#5A6B61]">
              {t('lender.riskAssessmentLabel')}
            </p>

            <p className="mt-0.5 text-base font-bold text-[#14221B]">
              {riskSummary.headline}
            </p>

            <p className="mt-0.5 text-xs text-[#43554B]">
              {t('lender.scoreLabel')}{' '}

              <span className="font-mono font-semibold">
                {displayScore(activeAssessment)}/900
              </span>{' '}

              (
              {tr(
                getPlainReadinessLabel(
                  activeAssessment.readinessTier
                )
              )}
              )
            </p>
          </div>
        </div>

        {/* Stress Test Banner */}

        {stressActive && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2D4BC] bg-[#FBF2E6] px-4 py-3 text-xs text-[#8A4F1D]">

            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />

              <span>
                {t('lender.stressBanner', {
                  dip: stressScenario.inflowDipPercent,
                  outflow:
                    stressScenario.outflowShockPercent,
                  bounces:
                    stressScenario.additionalNachBounces,
                })}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                onStressScenarioChange({
                  inflowDipPercent: 0,
                  additionalNachBounces: 0,
                  outflowShockPercent: 0,
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#D4B483] bg-white px-3 py-1 font-semibold text-[#8A4F1D] hover:bg-[#FAF8F4]"
            >

              <RotateCcw
                className="h-3 w-3"
                aria-hidden="true"
              />

              {t('lender.resetNormal')}
            </button>
          </div>
        )}
      </section>

      {/* Loan Amount Summary */}

      <section aria-label={t('lender.amountRequested')}>

        <div
          className={`grid gap-4 ${isMobileFrame
            ? 'grid-cols-1'
            : 'grid-cols-1 md:grid-cols-3'
            }`}
        >

          {/* Requested Loan */}

          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-5">

            <p className="text-xs font-semibold text-[#5A6B61]">
              {t('lender.amountRequested')}
            </p>

            <p className="mt-1.5 font-mono text-2xl font-bold text-[#14221B]">
              {formatINR(application.requestedLoan)}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#5A6B61]">
              {t('lender.preferredScheduleNote', {
                schedule: tr(
                  activeAssessment.repaymentSchedule
                ),
                months: activeAssessment.tenureMonths,
              })}
            </p>
          </div>

          {/* Recommended Amount */}

          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-5">

            <p className="text-xs font-semibold text-[#5A6B61]">
              {t('lender.suggestedSafeLimit')}
            </p>

            <p className="mt-1.5 font-mono text-2xl font-bold text-[#14221B]">
              {formatINR(
                activeAssessment.recommendedLoanAmount
              )}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#5A6B61]">
              {activeAssessment.recommendedLoanAmount === 0
                ? t('lender.pauseBorrowing')
                : fitsRequestedLoan
                  ? t('lender.fitsRequested')
                  : t('lender.adjustedLimit', {
                    requested: formatINR(
                      application.requestedLoan
                    ),
                  })}
            </p>
          </div>

          {/* Estimated Monthly Repayment */}

          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-5">

            <p className="text-xs font-semibold text-[#5A6B61]">
              {t('lender.estRepayCap')}
            </p>

            <p className="mt-1.5 font-mono text-2xl font-bold text-[#14221B]">

              {formatINR(
                activeAssessment.estimatedMonthlyRepayment
              )}

              <span className="text-xs font-normal text-[#5A6B61]">
                {' '}{t('common.perMonth')}
              </span>
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#5A6B61]">
              {t('lender.approxInstalment', {
                instalment: formatINR(
                  activeAssessment.periodicInstalment
                ),
                schedule: tr(
                  activeAssessment.repaymentSchedule
                ).toLowerCase(),
                buffer: formatINR(
                  activeAssessment.remainingMonthlyBuffer
                ),
              })}
            </p>
          </div>
        </div>
      </section>

      {/* Financial Health Dashboard */}

      <div
        className={`grid gap-6 ${isMobileFrame
          ? 'grid-cols-1'
          : 'grid-cols-1 lg:grid-cols-12'
          }`}
      >

        {/* Financial Health Card */}

        <div
          className={`min-w-0 space-y-5 rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-6 ${isMobileFrame ? '' : 'lg:col-span-5'
            }`}
        >

          <div>
            <h2 className="font-display text-lg font-semibold text-[#14221B]">
              {t('lender.healthRiskTitle')}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
              {riskSummary.summary}
            </p>
          </div>

          {/* Stability Gauge */}

          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] py-4">

            <StabilityGauge
              score={displayScore(activeAssessment)}
              tier={activeAssessment.readinessTier}
              subtitle="ACRIS Score"
            />
          </div>

          {/* Monthly Cash Summary */}

          <div className="grid grid-cols-3 gap-2.5 text-center">

            {/* Money In */}

            <div className="min-w-0 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-2.5">

              <p className="text-[11px] font-medium leading-relaxed text-[#5A6B61]">
                {t('lender.moneyIn')}
              </p>

              <p className="mt-0.5 break-words font-mono text-sm font-bold text-[#1B4D3E]">
                {formatINR(
                  activeAssessment.effectiveSignals
                    .avgMonthlyInflow
                )}
              </p>
            </div>

            {/* Money Out */}

            <div className="min-w-0 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-2.5">

              <p className="text-[11px] font-medium leading-relaxed text-[#5A6B61]">
                {t('lender.moneyOut')}
              </p>

              <p className="mt-0.5 break-words font-mono text-sm font-bold text-[#14221B]">
                {formatINR(
                  activeAssessment.effectiveSignals
                    .avgMonthlyOutflow
                )}
              </p>
            </div>

            {/* Left Monthly */}

            <div className="min-w-0 rounded-xl border border-[#C8DDD2] bg-[#E7F0EC]/50 p-2.5">

              <p className="text-[11px] font-medium leading-relaxed text-[#1B4D3E]">
                {t('lender.leftMonthly')}
              </p>

              <p className="mt-0.5 break-words font-mono text-sm font-bold text-[#1B4D3E]">
                {formatINR(
                  activeAssessment.monthlyNetSurplus
                )}
              </p>
            </div>

            {/* Full Width Interest Rate Rectangle */}

            <div className="col-span-full rounded-xl border border-[#E8D2A6] bg-[#FFF6E6] px-4 py-3 text-center">

              <p className="text-xs font-semibold leading-relaxed text-[#845517]">
                {t('lender.indicativeRate')}
              </p>

              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#704210]">
                {activeAssessment.indicativeInterestRange
                  .replace('p.a.', '')
                  .trim()}
              </p>
            </div>
          </div>

          <CgtmsePanel />
        </div>

        {/* Reasons Behind Assessment */}

        <div
          className={`min-w-0 space-y-5 ${isMobileFrame ? '' : 'lg:col-span-7'
            }`}
        >

          <div className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-6">

            <h2 className="font-display text-lg font-semibold text-[#14221B]">
              {t('lender.reasonsTitle')}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
              {t('lender.reasonsSub')}
            </p>

            <div className="mt-4 space-y-3">

              {plainReasons.map((reason) => {

                const icon =
                  reason.tone === 'good' ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#1B4D3E]"
                      aria-hidden="true"
                    />
                  ) : reason.tone === 'attention' ? (
                    <ShieldAlert
                      className="h-4 w-4 shrink-0 text-[#A93B2F]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="h-4 w-4 shrink-0 text-[#8A4F1D]"
                      aria-hidden="true"
                    />
                  );

                const boxClass =
                  reason.tone === 'good'
                    ? 'border-[#C8DDD2] bg-[#E7F0EC]/35'
                    : reason.tone === 'attention'
                      ? 'border-[#E6B8AF] bg-[#FDF1EF]/70'
                      : 'border-[#E2D4BC] bg-[#FBF2E6]/60';

                return (
                  <div
                    key={reason.title}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 ${boxClass}`}
                  >

                    <div className="mt-0.5">
                      {icon}
                    </div>

                    <div className="min-w-0">

                      <p className="text-sm font-semibold leading-relaxed text-[#14221B]">
                        {reason.title}
                      </p>

                      <p className="mt-0.5 text-xs leading-relaxed text-[#43554B]">
                        {reason.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <CashFlowChart
            assessment={activeAssessment}
            baselineAssessment={baselineAssessment}
            isStressed={stressActive}
            simplified
          />

        </div>
      </div>

      {activeAssessment.ml && <MLScoreCard ml={activeAssessment.ml} />}

      {activeAssessment.ml && (
        <MLExplanation
          signals={activeAssessment.effectiveSignals}
          requestedLoan={application.requestedLoan}
          audience="lender"
        />
      )}

      {/* Starter Tranche Ladder */}

      <StarterTrancheLadderCard
        ladder={activeAssessment.starterTrancheLadder}
        recommendedLoanAmount={
          activeAssessment.recommendedLoanAmount
        }
        isMobileFrame={isMobileFrame}
      />

      {/* Loan Decision Panel */}

      <section
        aria-labelledby="lender-decision-heading"
        className="rounded-3xl border border-[#C8DDD2] bg-[#FFFDF9] p-6 shadow-[0_14px_38px_-26px_rgba(27,77,62,0.22)]"
      >

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div>

            <h2
              id="lender-decision-heading"
              className="font-display text-lg font-semibold text-[#14221B] sm:text-xl"
            >
              {t('lender.decisionTitle')}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-[#5A6B61]">
              {t('lender.decisionSub', {
                decision: tr(
                  activeAssessment.underwritingDecision
                ),
              })}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">

            {!canOffer && (
              <p className="basis-full text-xs text-[#5A6B61]">
                {language === 'hi' ? 'प्रस्ताव के लिए मूल मॉडल की पात्रता आवश्यक है। स्ट्रेस टेस्ट बंद करें।'
                  : language === 'kn' ? 'ಕೊಡುಗೆಗೆ ಮೂಲ ಮಾದರಿಯ ಅರ್ಹತೆ ಅಗತ್ಯ. ಒತ್ತಡ ಪರೀಕ್ಷೆ ನಿಲ್ಲಿಸಿ.'
                  : 'Offers require a live eligible model result with the stress simulation turned off and no accepted offer.'}
              </p>
            )}
            {/* Approve Terms */}

            <button
              type="button"
              onClick={() => setOfferKind('Approved Terms')}
              disabled={!canOffer || !!offerPolicy?.isCashHeavyProfile}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] disabled:cursor-not-allowed disabled:opacity-45 ${application.reviewStatus === 'Approved Terms'
                ? 'bg-[#1B4D3E] text-[#FAF8F4]'
                : 'border border-[#1B4D3E] bg-[#E7F0EC] text-[#1B4D3E] hover:bg-[#1B4D3E] hover:text-[#FAF8F4]'
                }`}
            >

              <ShieldCheck
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />

              <span>
                {t('lender.approveTerms')}
              </span>
            </button>

            {/* Offer Starter Tranche */}

            <button
              type="button"
              onClick={() => setOfferKind('Starter Tranche Offered')}
              disabled={!canOffer || !offerPolicy?.isCashHeavyProfile}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] disabled:cursor-not-allowed disabled:opacity-45 ${application.reviewStatus ===
                'Starter Tranche Offered'
                ? 'bg-[#256350] text-[#FAF8F4]'
                : 'border border-[#C8DDD2] bg-white text-[#256350] hover:bg-[#E7F0EC]'
                }`}
            >

              <Sparkles
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />

              <span>
                {t('lender.offerStarter')}
              </span>
            </button>

            <button
              type="button"
              onClick={rejectRequest}
              disabled={rejecting}
              className="inline-flex items-center gap-2 rounded-full border border-[#E6B8AF] bg-[#FDF1EF] px-4 py-2.5 text-xs font-semibold text-[#A93B2F] hover:bg-[#A93B2F] hover:text-white disabled:opacity-45"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {t('lender.rejectRequest')}
            </button>
            {rejectFailed && <span role="alert">{t('lender.rejectFailed')}</span>}

            {!activeAssessment.starterTrancheLadder.isActive && (
              <p className="basis-full text-[11px] leading-relaxed text-[#5A6B61]">
                {t('lender.starterNotEligible')}
              </p>
            )}

            {/* Reset Application */}

            {application.reviewStatus !== 'Pending Review' && (
              <button
                type="button"
                onClick={() =>
                  onReviewStatusChange(
                    application.id,
                    'Pending Review'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-4 py-2.5 text-xs font-semibold text-[#43554B] hover:border-[#1B4D3E]/40"
              >

                <RotateCcw
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />

                <span>
                  {t('lender.resetPending')}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {offerKind && offerPolicy && canOffer && (
        <OfferEditor
          key={application.id + offerKind}
          kind={offerKind}
          policy={offerPolicy}
          onCancel={() => setOfferKind(null)}
          onSubmit={async terms => {
            const saved = await onReviewStatusChange(application.id, offerKind, terms);
            if (saved) setOfferKind(null);
            return saved;
          }}
        />
      )}

      {/* Advanced Technical Details */}

      <section
        aria-label={t('lender.advancedHeading')}
        className="space-y-3"
      >

        <div className="px-1">

          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E8D5B5]">
            {t('lender.advancedHeading')}
          </p>
        </div>

        {/* Stress Simulator */}

        <div className="overflow-hidden rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9]">

          <button
            type="button"
            aria-expanded={showStressSection}
            onClick={() =>
              setShowStressSection((v) => !v)
            }
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#FAF8F4]"
          >

            <div>

              <p className="text-sm font-semibold text-[#14221B]">
                {t('lender.stressToggleTitle')}
              </p>

              <p className="text-xs leading-relaxed text-[#5A6B61]">
                {t('lender.stressToggleSub')}
              </p>
            </div>

            {showStressSection ? (
              <ChevronUp
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            )}
          </button>

          {showStressSection && (
            <div className="border-t border-[#EFEAE0] p-5">

              <StressTestPanel
                scenario={stressScenario}
                baseline={baselineAssessment}
                stressed={activeAssessment}
                isMobileFrame={isMobileFrame}
                onScenarioChange={onStressScenarioChange}
              />

            </div>
          )}
        </div>

        {/* Verified Signals and Scorecard */}

        <div className="overflow-hidden rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9]">

          <button
            type="button"
            aria-expanded={showSignalsSection}
            onClick={() =>
              setShowSignalsSection((v) => !v)
            }
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#FAF8F4]"
          >

            <div>

              <p className="text-sm font-semibold text-[#14221B]">
                {t('lender.scorecardToggleTitle')}
              </p>

              <p className="text-xs leading-relaxed text-[#5A6B61]">
                {t('lender.scorecardToggleSub', {
                  mode: tr(
                    activeAssessment.weightingModeLabel
                  ),
                })}
              </p>
            </div>

            {showSignalsSection ? (
              <ChevronUp
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            )}
          </button>

          {showSignalsSection && (
            <div className="space-y-4 border-t border-[#EFEAE0] p-5">

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                {/* UPI Payers */}

                <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">

                  <p className="text-[11px] font-medium text-[#5A6B61]">
                    {t('lender.upiPayers')}
                  </p>

                  <p className="mt-1 font-mono text-base font-bold text-[#14221B]">
                    {
                      activeAssessment.effectiveSignals
                        .uniqueUpiPayersPerMonth
                    }
                  </p>
                </div>

                {/* NACH Bounces */}

                <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">

                  <p className="text-[11px] font-medium text-[#5A6B61]">
                    {t('lender.nachBounces')}
                  </p>

                  <p className="mt-1 font-mono text-base font-bold text-[#14221B]">
                    {
                      activeAssessment.effectiveSignals
                        .nachBounces6m
                    }
                  </p>
                </div>

                {/* Expense Coverage */}

                <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">

                  <p className="text-[11px] font-medium text-[#5A6B61]">
                    {t('lender.expenseCoverage')}
                  </p>

                  <p className="mt-1 font-mono text-base font-bold text-[#14221B]">
                    {activeAssessment.expenseCoverageRatio.toFixed(
                      2
                    )}x
                  </p>
                </div>

                {/* Operating Margin */}

                <div className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3">

                  <p className="text-[11px] font-medium text-[#5A6B61]">
                    {t('lender.operatingMargin')}
                  </p>

                  <p className="mt-1 font-mono text-base font-bold text-[#14221B]">
                    {formatPercent(
                      activeAssessment.operatingMarginPercent
                    )}
                  </p>
                </div>

              </div>

              {/* Scorecard Table */}

              <div className="overflow-x-auto rounded-xl border border-[#EFEAE0]">

                <table className="w-full min-w-[540px] border-collapse text-left text-xs">

                  <thead>

                    <tr className="border-b border-[#EFEAE0] bg-[#FAF8F4] text-[#5A6B61]">

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colPillar')}
                      </th>

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colObserved')}
                      </th>

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colWeight')}
                      </th>

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colSubScore')}
                      </th>

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colPoints')}
                      </th>

                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('lender.colCode')}
                      </th>

                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EFEAE0]">

                    {activeAssessment.pillars.map(
                      (pillar) => (
                        <tr
                          key={pillar.id}
                          className="bg-white"
                        >

                          <td className="px-3.5 py-2.5 font-semibold text-[#14221B]">

                            <div>
                              {tr(pillar.label)}
                            </div>

                            <div className="text-[11px] font-normal leading-relaxed text-[#5A6B61]">
                              {tr(pillar.rationale)}
                            </div>
                          </td>

                          <td className="px-3.5 py-2.5 font-mono text-[#14221B]">
                            {tr(pillar.observedDisplay)}
                          </td>

                          <td className="px-3.5 py-2.5 font-mono text-[#43554B]">
                            {pillar.weightPercent}%
                          </td>

                          <td className="px-3.5 py-2.5 font-mono text-[#14221B]">
                            {pillar.subScore}/100
                          </td>

                          <td className="px-3.5 py-2.5 font-mono font-semibold text-[#1B4D3E]">
                            {pillar.weightedPoints.toFixed(1)}
                          </td>

                          <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#5A6B61]">
                            {pillar.policyCode}
                          </td>

                        </tr>
                      )
                    )}

                  </tbody>
                </table>
              </div>

            </div>
          )}
        </div>

        {/* Policy Rules */}

        <div className="overflow-hidden rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9]">

          <button
            type="button"
            aria-expanded={showPolicySection}
            onClick={() =>
              setShowPolicySection((v) => !v)
            }
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#FAF8F4]"
          >

            <div>

              <p className="text-sm font-semibold text-[#14221B]">
                {t('lender.policyToggleTitle')}
              </p>

              <p className="text-xs leading-relaxed text-[#5A6B61]">
                {t('lender.policyToggleSub')}
              </p>

            </div>

            {showPolicySection ? (
              <ChevronUp
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#5A6B61]"
                aria-hidden="true"
              />
            )}
          </button>

          {showPolicySection && (
            <div className="space-y-4 border-t border-[#EFEAE0] p-5">

              {/* Knock-Out Rules */}

              <div className="space-y-2">

                <p className="text-xs font-semibold text-[#14221B]">
                  {t('lender.hardSafetyChecks')}
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">

                  {activeAssessment.knockOutRules.map(
                    (rule) => (
                      <div
                        key={rule.code}
                        className={`rounded-xl border p-3 text-xs ${rule.triggered
                          ? 'border-[#E6B8AF] bg-[#FDF1EF]'
                          : 'border-[#C8DDD2] bg-[#E7F0EC]/45'
                          }`}
                      >

                        <div className="flex items-center justify-between gap-2">

                          <span className="font-mono font-semibold text-[#14221B]">
                            {rule.code}
                          </span>

                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${rule.triggered
                              ? 'bg-[#A93B2F] text-white'
                              : 'bg-[#1B4D3E] text-white'
                              }`}
                          >

                            {rule.triggered
                              ? t('lender.triggered')
                              : t('lender.clear')}

                          </span>
                        </div>

                        <p className="mt-1 font-semibold leading-relaxed text-[#14221B]">
                          {tr(rule.label)}
                        </p>

                        <p className="mt-0.5 leading-relaxed text-[#43554B]">

                          {t('lender.thresholdLabel')}:{' '}
                          {tr(rule.threshold)} ·{' '}

                          {t('lender.observedLabel')}:{' '}
                          {tr(rule.observed)}

                        </p>

                        <p className="mt-1 leading-relaxed text-[#5A6B61]">
                          {tr(rule.actionTaken)}
                        </p>

                      </div>
                    )
                  )}

                </div>
              </div>

              {/* Policy Reason Codes */}

              <div className="space-y-2">

                <p className="text-xs font-semibold text-[#14221B]">
                  {t('lender.policyCodes')}
                </p>

                <div className="grid gap-2 sm:grid-cols-2">

                  {activeAssessment.policyReasonCodes.map(
                    (rc) => (
                      <div
                        key={rc.code}
                        className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] p-3 text-xs"
                      >

                        <div className="flex items-center justify-between gap-2">

                          <span className="font-mono font-semibold text-[#1B4D3E]">
                            {rc.code}
                          </span>

                          <span className="rounded-full bg-[#EFEAE0] px-2 py-0.5 text-[10px] font-semibold text-[#43554B]">

                            {tr(rc.category)}

                          </span>
                        </div>

                        <p className="mt-1 font-semibold leading-relaxed text-[#14221B]">
                          {tr(rc.title)}
                        </p>

                        <p className="mt-0.5 leading-relaxed text-[#5A6B61]">
                          {tr(rc.detail)}
                        </p>

                      </div>
                    )
                  )}

                </div>
              </div>

              {/* Structuring Guardrails */}

              <div className="space-y-2">

                <p className="text-xs font-semibold text-[#14221B]">
                  {t('lender.guardrails')}
                </p>

                <ul className="space-y-1.5 text-xs leading-relaxed text-[#43554B]">

                  {activeAssessment.structuringGuardrails.map(
                    (item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2"
                      >

                        <AlertCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B4D3E]"
                          aria-hidden="true"
                        />

                        <span>
                          {tr(item)}
                        </span>

                      </li>
                    )
                  )}

                </ul>
              </div>

            </div>
          )}
        </div>
      </section>
    </div>
  );
}
