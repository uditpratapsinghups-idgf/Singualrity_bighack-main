import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  HeartHandshake,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  PlusCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TFunction } from 'i18next';
import { withdrawalCopy } from '../withdrawalCopy';
import { requestHistoryCopy } from '../requestHistoryCopy';
import { useTranslation } from 'react-i18next';
import {
  BorrowerAccountProfile,
  BorrowerDashboardTab,
  BorrowerStep,
  CreditAssessment,
  LoanApplication,
  RepaymentSchedule,
} from '../types/credit';
import { evaluateMSMECredit } from '../utils/creditModel';
import { translateFinancial } from '../utils/financialTranslations';
import { formatCompactINR, formatINR } from '../utils/format';
import { displayScore, useMLAssessment } from '../utils/mlScore';
import { CashFlowChart } from './CashFlowChart';
import { MLExplanation } from './MLExplanation';
import { getPlainReadinessLabel, StabilityGauge } from './StabilityGauge';
import { StarterTrancheLadderCard } from './StarterTrancheLadderCard';

interface BorrowerPortalProps {
  step: BorrowerStep;
  account: BorrowerAccountProfile | null;
  requestedLoan: number;
  preferredRepaymentSchedule: RepaymentSchedule;
  consentGrantedAtMs: number | null;
  submittedApplication: LoanApplication | null;
  hasUnsyncedChanges: boolean;
  isMobileFrame: boolean;
  onStepChange: (step: BorrowerStep) => void;
  onCreateBorrowerAccount: (businessName: string, mobileNumber: string) => void;
  onRequestedLoanChange: (amount: number) => void;
  onPreferredScheduleChange: (schedule: RepaymentSchedule) => void;
  onNotifyAaOtpSent: (formattedMobile: string, isResend: boolean) => void;
  onConsentApproved: () => void;
  onSubmitToPartnerLender: () => void | Promise<void>;
  onStartNewRequest: () => void;
  onWithdrawRequest: () => void | Promise<void>;
  isWithdrawing: boolean;
  onRevokeConsent: () => void | Promise<void>;
}

const QUICK_LOAN_AMOUNTS = [50000, 100000, 120000, 200000];

function formatIndianMobile(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(-10);
  if (clean.length !== 10) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
}

function formatCountdown(remainingSec: number): string {
  const clamped = Math.max(0, remainingSec);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildPlainLanguageInsights(
  assessment: CreditAssessment,
  requestedLoan: number,
  t: TFunction
): {
  headline: string;
  points: { label: string; text: string; tone: 'good' | 'neutral' | 'care' }[];
} {
  const {
    effectiveSignals,
    monthlyNetSurplus,
    isCashHeavyProfile,
    recommendedLoanAmount,
    remainingMonthlyBuffer,
  } = assessment;

  let headline = t('borrower.insightHeadlineStrong');
  if (monthlyNetSurplus <= 0) {
    headline = t('borrower.insightHeadlineDeficit');
  } else if (assessment.knockOutTriggered) {
    headline = t('borrower.insightHeadlineBounces');
  } else if (assessment.readinessTier === 'Strong') {
    headline = t('borrower.insightHeadlineStrong');
  } else if (assessment.readinessTier === 'Moderate') {
    headline = t('borrower.insightHeadlineModerate');
  } else {
    headline = t('borrower.insightHeadlineWatchlist');
  }

  const points: { label: string; text: string; tone: 'good' | 'neutral' | 'care' }[] = [];

  // 1. Income steadiness
  if (effectiveSignals.inflowOutflowCv <= 0.2) {
    points.push({
      label: t('borrower.insightSteadyTitle'),
      text: t('borrower.insightSteadyText'),
      tone: 'good',
    });
  } else if (effectiveSignals.inflowOutflowCv <= 0.34) {
    points.push({
      label: t('borrower.insightModSwingTitle'),
      text: t('borrower.insightModSwingText'),
      tone: 'neutral',
    });
  } else {
    points.push({
      label: t('borrower.insightSeasonalTitle'),
      text: t('borrower.insightSeasonalText'),
      tone: 'care',
    });
  }

  // 2. Auto-debit discipline
  if (effectiveSignals.nachBounces6m === 0) {
    points.push({
      label: t('borrower.insightCleanPayTitle'),
      text: t('borrower.insightCleanPayText'),
      tone: 'good',
    });
  } else if (effectiveSignals.nachBounces6m <= 2) {
    points.push({
      label: t('borrower.insightPayReminderTitle'),
      text:
        effectiveSignals.nachBounces6m === 1
          ? t('borrower.insightPayReminderTextOne')
          : t('borrower.insightPayReminderTextMany', {
            count: effectiveSignals.nachBounces6m,
          }),
      tone: 'neutral',
    });
  } else {
    points.push({
      label: t('borrower.insightBounceCapTitle'),
      text: t('borrower.insightBounceCapText', {
        count: effectiveSignals.nachBounces6m,
      }),
      tone: 'care',
    });
  }

  // 3. Cushion / liquidity
  if (effectiveSignals.minToAvgBalanceRatio >= 0.35) {
    points.push({
      label: t('borrower.insightGoodCushionTitle'),
      text: t('borrower.insightGoodCushionText'),
      tone: 'good',
    });
  } else if (effectiveSignals.minToAvgBalanceRatio >= 0.22) {
    points.push({
      label: t('borrower.insightModCushionTitle'),
      text: t('borrower.insightModCushionText'),
      tone: 'neutral',
    });
  } else {
    points.push({
      label: t('borrower.insightTightCushionTitle'),
      text: t('borrower.insightTightCushionText'),
      tone: 'care',
    });
  }

  // 4. Customer payment style
  if (isCashHeavyProfile) {
    points.push({
      label: t('borrower.insightCashFirstTitle'),
      text: t('borrower.insightCashFirstText'),
      tone: 'good',
    });
  } else if (effectiveSignals.uniqueUpiPayersPerMonth >= 90) {
    points.push({
      label: t('borrower.insightBroadUpiTitle'),
      text: t('borrower.insightBroadUpiText', {
        count: effectiveSignals.uniqueUpiPayersPerMonth,
      }),
      tone: 'good',
    });
  } else {
    points.push({
      label: t('borrower.insightGrowingUpiTitle'),
      text: t('borrower.insightGrowingUpiText', {
        count: effectiveSignals.uniqueUpiPayersPerMonth,
      }),
      tone: 'neutral',
    });
  }

  // 5. Repayment comfort
  if (recommendedLoanAmount > 0) {
    points.push({
      label: t('borrower.insightBufferTitle'),
      text:
        recommendedLoanAmount < requestedLoan
          ? t('borrower.insightBufferAdjusted', {
            requested: formatINR(requestedLoan),
            recommended: formatINR(recommendedLoanAmount),
            buffer: formatINR(remainingMonthlyBuffer),
          })
          : t('borrower.insightBufferFull', {
            requested: formatINR(requestedLoan),
            buffer: formatINR(remainingMonthlyBuffer),
          }),
      tone: recommendedLoanAmount < requestedLoan ? 'neutral' : 'good',
    });
  }

  return { headline, points };
}

export function BorrowerPortal({
  step,
  account,
  requestedLoan,
  preferredRepaymentSchedule,
  consentGrantedAtMs,
  submittedApplication,
  hasUnsyncedChanges,
  isMobileFrame,
  onStepChange,
  onCreateBorrowerAccount,
  onRequestedLoanChange,
  onPreferredScheduleChange,
  onNotifyAaOtpSent,
  onConsentApproved,
  onSubmitToPartnerLender,
  onStartNewRequest,
  onWithdrawRequest,
  isWithdrawing,
  onRevokeConsent,
}: BorrowerPortalProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || 'en';
  const withdrawText = withdrawalCopy(language);
  const historyText = requestHistoryCopy(language);

  const tf = (text: string | null | undefined) => {
    const locale = (i18n.language || language).toLowerCase().split(/[-_]/)[0];

    if (!text || (locale !== 'hi' && locale !== 'kn')) {
      return translateFinancial(text, language);
    }

    const hi = locale === 'hi';
    const value = text.trim().replace(/\s+/g, ' ').replace(/[‐‑–—]/g, '-');

    switch (value.replace(/[.!]$/, '').toLowerCase()) {
      case 'route more walk-in customers through your business upi qr':
        return hi
          ? 'दुकान पर आने वाले अधिक ग्राहकों से अपने बिज़नेस UPI QR पर भुगतान लें'
          : 'ಅಂಗಡಿಗೆ ಬರುವ ಹೆಚ್ಚಿನ ಗ್ರಾಹಕರಿಂದ ನಿಮ್ಮ ವ್ಯಾಪಾರದ UPI QR ಮೂಲಕ ಪಾವತಿ ಸ್ವೀಕರಿಸಿ';

      case 'preserve your monthly operating buffer through the repayment term':
        return hi
          ? 'ऋण चुकाने की पूरी अवधि में हर महीने कारोबार के खर्च के लिए पैसे अलग रखें'
          : 'ಸಾಲ ಮರುಪಾವತಿಯ ಅವಧಿಯುದ್ದಕ್ಕೂ ಪ್ರತಿ ತಿಂಗಳು ವ್ಯಾಪಾರದ ಖರ್ಚಿಗೆ ಹಣ ಮೀಸಲಿಡಿ';

      case 'step-up track':
        return hi
          ? 'अगली बार ऋण सीमा बढ़ाने की राह'
          : 'ಮುಂದಿನ ಬಾರಿ ಸಾಲದ ಮಿತಿ ಹೆಚ್ಚಿಸಿಕೊಳ್ಳುವ ಮಾರ್ಗ';
    }

    const target = value.match(
      /^target:\s*([\d,]+\+?)\s*payers\s*\/\s*(?:mo|month)\.?$/i
    );
    if (target) {
      return hi
        ? `लक्ष्य: हर महीने ${target[1]} अलग-अलग भुगतानकर्ता`
        : `ಗುರಿ: ತಿಂಗಳಿಗೆ ${target[1]} ಪ್ರತ್ಯೇಕ ಪಾವತಿದಾರರು`;
    }

    const payerDetail = value.match(
      /^growing verified monthly unique UPI payers beyond ([\d,]+) reduces buyer-concentration risk and strengthens your unique UPI payers score\.?$/i
    );
    if (payerDetail) {
      const count = payerDetail[1];
      return hi
        ? `हर महीने UPI से भुगतान करने वाले अलग-अलग सत्यापित ग्राहकों की संख्या ${count} से अधिक होने पर कुछ ही खरीदारों पर निर्भरता घटती है और आपका UPI भुगतानकर्ता स्कोर बेहतर होता है।`
        : `ಪ್ರತಿ ತಿಂಗಳು UPI ಮೂಲಕ ಪಾವತಿಸುವ ಪ್ರತ್ಯೇಕ ದೃಢೀಕೃತ ಗ್ರಾಹಕರ ಸಂಖ್ಯೆ ${count} ಮೀರಿದರೆ, ಕೆಲವೇ ಖರೀದಿದಾರರ ಮೇಲಿನ ಅವಲಂಬನೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ ಮತ್ತು ನಿಮ್ಮ UPI ಪಾವತಿದಾರರ ಅಂಕ ಸುಧಾರಿಸುತ್ತದೆ.`;
    }

    const bufferDetail = value.match(
      /^keeping (.+?)\s*\/\s*(?:mo|month) free after scheduled repayments protects working capital and speeds up renewal step-ups\.?$/i
    );
    if (bufferDetail) {
      const amount = bufferDetail[1];
      return hi
        ? `तय किस्तें चुकाने के बाद हर महीने ${amount} अलग रखने से कारोबार चलाने के लिए पूँजी बची रहती है और नवीनीकरण के समय ऋण सीमा बढ़ाने में मदद मिलती है।`
        : `ನಿಗದಿತ ಕಂತುಗಳನ್ನು ಪಾವತಿಸಿದ ನಂತರ ಪ್ರತಿ ತಿಂಗಳು ${amount} ಮೀಸಲಿಟ್ಟರೆ, ವ್ಯಾಪಾರ ನಡೆಸಲು ಬೇಕಾದ ಬಂಡವಾಳ ಉಳಿಯುತ್ತದೆ ಮತ್ತು ನವೀಕರಣದ ವೇಳೆ ಸಾಲದ ಮಿತಿಯನ್ನು ಹೆಚ್ಚಿಸಿಕೊಳ್ಳಲು ನೆರವಾಗುತ್ತದೆ.`;
    }

    return translateFinancial(text, language);
  };

  const stepLabels: { id: BorrowerStep; num: string; label: string }[] = [
    { id: 'login', num: '01', label: t('borrower.step1Label') },
    { id: 'request', num: '02', label: t('borrower.step2Label') },
    { id: 'consent', num: '03', label: t('borrower.step3Label') },
    { id: 'dashboard', num: '04', label: t('borrower.step4Label') },
  ];

  const rhythmOptions: {
    value: RepaymentSchedule;
    label: string;
    helper: string;
  }[] = [
      {
        value: 'Daily',
        label: t('common.rhythmDaily'),
        helper: t('borrower.rhythmDailyHelper'),
      },
      {
        value: 'Weekly',
        label: t('common.rhythmWeekly'),
        helper: t('borrower.rhythmWeeklyHelper'),
      },
      {
        value: 'Monthly',
        label: t('common.rhythmMonthly'),
        helper: t('borrower.rhythmMonthlyHelper'),
      },
    ];

  const translateTier = (tier: string) => {
    if (tier === 'Strong') return t('common.tierStrong');
    if (tier === 'Moderate') return t('common.tierModerate');
    return t('common.tierWatchlist');
  };

  const translateStatus = (status: string) => {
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

  // Step 1 — Create New Borrower Account form state
  const [shopNameInput, setShopNameInput] = useState<string>(account?.businessName ?? '');
  const [phoneInput, setPhoneInput] = useState<string>(account?.mobileNumber ?? '');
  const [accountError, setAccountError] = useState<string | null>(null);

  // Step 3 — Interactive RBI AA Consent OTP state
  const [aaOtpSent, setAaOtpSent] = useState<boolean>(false);
  const [aaOtpCode, setAaOtpCode] = useState<string>('');
  const [aaOtpError, setAaOtpError] = useState<string | null>(null);
  const [aaResendCount, setAaResendCount] = useState<number>(0);
  const [verifyingStage, setVerifyingStage] = useState<number | null>(null);

  // Step 4 — Dashboard tab + submission state
  const [activeTab, setActiveTab] = useState<BorrowerDashboardTab>('overview');
  const [showSubmittedConfirmation, setShowSubmittedConfirmation] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [remainingConsentSeconds, setRemainingConsentSeconds] = useState<number>(() => {
    if (!consentGrantedAtMs) return 0;
    return Math.max(0, 600 - Math.floor((Date.now() - consentGrantedAtMs) / 1000));
  });

  useEffect(() => {
    if (account) {
      setShopNameInput((prev) => prev || account.businessName);
      setPhoneInput((prev) => prev || account.mobileNumber);
    } else {
      setShopNameInput('');
      setPhoneInput('');
      setAccountError(null);
      setShowSubmittedConfirmation(false);
    }
  }, [account]);

  useEffect(() => {
    if (step !== 'consent') {
      setAaOtpSent(false);
      setAaOtpCode('');
      setAaOtpError(null);
      setAaResendCount(0);
      setVerifyingStage(null);
    }
  }, [step]);

  useEffect(() => {
    if (!consentGrantedAtMs) {
      setRemainingConsentSeconds(0);
      return;
    }
    const updateRemaining = () => {
      const elapsedSec = Math.floor((Date.now() - consentGrantedAtMs) / 1000);
      setRemainingConsentSeconds(Math.max(0, 600 - elapsedSec));
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [consentGrantedAtMs]);

  const isConsentValid = Boolean(consentGrantedAtMs && remainingConsentSeconds > 0);

  const baseAssessment = useMemo(() => {
    if (!account) return null;
    return evaluateMSMECredit(account.signals, requestedLoan);
  }, [account, requestedLoan]);

  const { assessment } = useMLAssessment(baseAssessment, requestedLoan);

  const plainInsights = useMemo(() => {
    if (!assessment) return null;
    return buildPlainLanguageInsights(assessment, requestedLoan, t);
  }, [assessment, requestedLoan, t]);

  const formattedMobile = account ? formatIndianMobile(account.mobileNumber) : '';

  const verificationStages = account
    ? [
      t('borrower.stage1', { handle: account.aaHandle }),
      t('borrower.stage2'),
      t('borrower.stage3'),
    ]
    : [
      t('borrower.stage1NoHandle'),
      t('borrower.stage2'),
      t('borrower.stage3'),
    ];

  // Step 1 handlers
  const handleCreateAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = shopNameInput.trim();
    const cleanedDigits = phoneInput.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setAccountError(t('borrower.errNameShort'));
      return;
    }
    if (cleanedDigits.length !== 10) {
      setAccountError(t('borrower.errMobileInvalid'));
      return;
    }

    setAccountError(null);
    onCreateBorrowerAccount(trimmedName, cleanedDigits);
  };

  const handleQuickDemoFill = () => {
    setAccountError(null);
    if (!shopNameInput.trim()) {
      setShopNameInput('Kaveri Fresh Mart');
    }
    if (phoneInput.replace(/\D/g, '').length !== 10) {
      setPhoneInput('9845071289');
    }
  };

  // Step 2 handlers
  const handleLoanInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onRequestedLoanChange(10000);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      onRequestedLoanChange(Math.min(500000, Math.max(0, parsed)));
    }
  };

  const handleLoanInputBlur = () => {
    if (requestedLoan < 10000) onRequestedLoanChange(10000);
    if (requestedLoan > 500000) onRequestedLoanChange(500000);
  };

  // Step 3 handlers
  const handleSendAaOtp = () => {
    if (!account) return;
    setAaOtpSent(true);
    setAaOtpError(null);
    onNotifyAaOtpSent(formatIndianMobile(account.mobileNumber), false);
  };

  const handleResendAaOtp = () => {
    if (!account || verifyingStage !== null) return;
    setAaOtpCode('');
    setAaOtpError(null);
    setAaResendCount((prev) => prev + 1);
    onNotifyAaOtpSent(formatIndianMobile(account.mobileNumber), true);
  };

  const handleVerifyAaOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingStage !== null) return;

    const cleanedOtp = aaOtpCode.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setAaOtpError(t('borrower.errOtpInvalid'));
      return;
    }

    setAaOtpError(null);
    setVerifyingStage(0);
    window.setTimeout(() => setVerifyingStage(1), 500);
    window.setTimeout(() => setVerifyingStage(2), 1000);
    window.setTimeout(() => {
      setVerifyingStage(null);
      setActiveTab('overview');
      setShowSubmittedConfirmation(false);
      onConsentApproved();
    }, 1500);
  };

  const handleSubmitApplication = async () => {
    if (isSubmitting || isWithdrawing) return;
    if (submittedApplication && !hasUnsyncedChanges) {
      setShowSubmittedConfirmation(true);
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmitToPartnerLender();
      setShowSubmittedConfirmation(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentStepIndex = stepLabels.findIndex((s) => s.id === step);
  const previewDigits = phoneInput.replace(/\D/g, '');
  const loanSliderPercent = Math.min(
    100,
    Math.max(0, ((Math.min(500000, Math.max(10000, requestedLoan)) - 10000) / (500000 - 10000)) * 100)
  );

  return (
    <div className={isMobileFrame ? 'space-y-4' : 'mx-auto max-w-[1220px] space-y-6'}>
      {/* Step Progress Bar (Onboarding Steps 1-3) */}
      {step !== 'dashboard' && (
        <nav
          aria-label={t('borrower.onboardingAria')}
          className="mx-auto max-w-2xl rounded-2xl border border-[#E8DCC4]/18 bg-[#14291D]/80 px-4 py-3 backdrop-blur-md"
        >
          <ol className="flex items-center justify-between gap-2">
            {stepLabels.map((item, idx) => {
              const isCompleted = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <li key={item.id} className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold transition-all ${isCompleted
                      ? 'bg-[#E8DCC4] text-[#1F3D2B]'
                      : isCurrent
                        ? 'bg-[#8B5CF6] text-white shadow-[0_0_16px_rgba(139,92,246,0.7)]'
                        : 'border border-[#E8DCC4]/15 bg-[#1F3D2B] text-[#E8DCC4]/45'
                      }`}
                  >
                    {isCompleted ? '✓' : item.num}
                  </span>
                  <span
                    className={`truncate text-xs ${isCurrent
                      ? 'font-semibold text-[#E8DCC4]'
                      : isCompleted
                        ? 'font-medium text-[#C4B5FD]'
                        : 'text-[#E8DCC4]/45'
                      } ${isMobileFrame && !isCurrent ? 'hidden' : ''}`}
                  >
                    {item.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <AnimatePresence mode="wait">
        {/* ===================================================================
            STEP 1 — BORROWER SIGN IN / CREATE ACCOUNT (CENTERED LOGIN BOX ONLY)
            =================================================================== */}
        {step === 'login' && (
          <motion.div
            key="borrower-step-login"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-xl"
          >
            <div className="rounded-3xl border border-[#8B5CF6]/35 bg-[#E8DCC4] p-5 text-[#1F3D2B] shadow-[0_24px_54px_-24px_rgba(0,0,0,0.55)] sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#6D28D9]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={handleQuickDemoFill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/12 px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9] transition-all duration-150 hover:bg-[#8B5CF6] hover:text-white active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('borrower.quickDemoFill')}</span>
                </button>
              </div>

              <h1 className="font-display mt-4 text-2xl font-bold tracking-tight text-[#1F3D2B]">
                {t('borrower.tellUsHeading')}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#274834] sm:text-sm">
                {t('borrower.tellUsDesc')}
              </p>

              <form onSubmit={handleCreateAccountSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="borrower-shop-name"
                    className="block text-xs font-semibold text-[#1F3D2B]"
                  >
                    {t('borrower.nameLabel')}
                  </label>
                  <input
                    id="borrower-shop-name"
                    type="text"
                    maxLength={64}
                    placeholder={t('borrower.namePlaceholder')}
                    value={shopNameInput}
                    onChange={(e) => {
                      setShopNameInput(e.target.value);
                      setAccountError(null);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#1F3D2B]/20 bg-[#F5EFE3] px-3.5 py-2.5 text-sm font-medium text-[#1F3D2B] placeholder:text-[#3B5B47]/65 focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/25"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="borrower-mobile"
                      className="block text-xs font-semibold text-[#1F3D2B]"
                    >
                      {t('borrower.mobileLabel')}
                    </label>
                    {previewDigits.length === 10 && (
                      <span className="font-mono text-[11px] font-semibold text-[#6D28D9]">
                        AA: {previewDigits}@finvu
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#1F3D2B]/20 bg-[#F5EFE3] px-3.5 py-2.5 focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/25">
                    <span className="mr-2 font-mono text-xs font-semibold text-[#3B5B47] select-none">
                      +91
                    </span>
                    <input
                      id="borrower-mobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9845071289"
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10));
                        setAccountError(null);
                      }}
                      className="w-full bg-transparent font-mono text-sm font-semibold text-[#1F3D2B] tabular-nums placeholder:font-normal placeholder:text-[#3B5B47]/65 focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#3B5B47]">
                    {t('borrower.aaHelper')}
                  </p>
                </div>

                {accountError && (
                  <p className="text-xs font-medium text-[#A93B2F]" role="alert">
                    {accountError}
                  </p>
                )}

                <button
                  type="submit"
                  className="el-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8DCC4]"
                >
                  <span>{t('borrower.continueToRequest')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-5 flex items-start gap-2 border-t border-[#1F3D2B]/15 pt-4 text-[11px] text-[#3B5B47]">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6D28D9]" aria-hidden="true" />
                <span>{t('borrower.privateSessionNote')}</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            STEP 2 — LOAN REQUEST SETUP
            =================================================================== */}
        {step === 'request' && account && (
          <motion.div
            key="borrower-step-request"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-xl"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onStepChange('consent');
              }}
              className="rounded-3xl border border-[#8B5CF6]/35 bg-[#E8DCC4] text-[#1F3D2B] shadow-[0_24px_54px_-24px_rgba(0,0,0,0.55)]"
            >
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#6D28D9]">
                    {t('borrower.step2Badge')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onStepChange('login')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#274834] hover:text-[#1F3D2B]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('borrower.editDetails')}</span>
                  </button>
                </div>

                <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#1F3D2B]">
                  {t('borrower.howMuchTitle')}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#274834] sm:text-sm">
                  {t('borrower.howMuchDesc')}
                </p>

                {/* Identity Summary Pill */}
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#6D28D9]"
                    aria-hidden="true"
                  >
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1F3D2B]">{account.businessName}</p>
                      <span className="font-mono text-[11px] font-semibold text-[#6D28D9]">
                        {account.aaHandle}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#3B5B47]">
                      +91 {formattedMobile} · {account.location}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#1F3D2B]/12" />

              <div className="space-y-6 p-5 sm:p-7">
                {/* Requested Loan Amount + Synced Electric Purple Slider */}
                <div>
                  <label
                    htmlFor="borrower-requested-loan-amount"
                    className="block text-xs font-semibold text-[#1F3D2B]"
                  >
                    {t('borrower.amountNeeded')}
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#1F3D2B]/20 bg-[#F5EFE3] px-4 py-3 focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/25">
                    <span className="mr-2 font-mono text-base font-semibold text-[#3B5B47] select-none">
                      ₹
                    </span>
                    <input
                      id="borrower-requested-loan-amount"
                      type="number"
                      min={10000}
                      max={500000}
                      step={5000}
                      value={requestedLoan}
                      onChange={handleLoanInputChange}
                      onBlur={handleLoanInputBlur}
                      className="w-full bg-transparent font-mono text-2xl font-bold text-[#1F3D2B] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>

                  {/* Interactive Range Slider */}
                  <div className="mt-3">
                    <input
                      type="range"
                      min={10000}
                      max={500000}
                      step={5000}
                      aria-label={t('borrower.amountNeeded')}
                      value={Math.min(500000, Math.max(10000, requestedLoan))}
                      onChange={(e) => onRequestedLoanChange(Number(e.target.value))}
                      className="credit-slider w-full"
                      style={{
                        background: `linear-gradient(to right, #8B5CF6 0%, #8B5CF6 ${loanSliderPercent}%, rgba(31, 61, 43, 0.2) ${loanSliderPercent}%, rgba(31, 61, 43, 0.2) 100%)`,
                        borderRadius: '9999px',
                        height: '6px',
                      }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {QUICK_LOAN_AMOUNTS.map((amount) => {
                      const active = requestedLoan === amount;
                      return (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => onRequestedLoanChange(amount)}
                          className={`rounded-xl border px-2 py-2 font-mono text-xs font-semibold tabular-nums transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${active
                            ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white shadow-[0_0_16px_rgba(139,92,246,0.45)]'
                            : 'border-[#1F3D2B]/18 bg-[#F5EFE3] text-[#1F3D2B] hover:border-[#8B5CF6]'
                            }`}
                        >
                          {formatCompactINR(amount)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#3B5B47] tabular-nums">
                    {t('borrower.amountRange')}
                  </p>
                </div>

                {/* Preferred Repayment Rhythm */}
                <div>
                  <span className="block text-xs font-semibold text-[#1F3D2B]">
                    {t('borrower.rhythmQuestion')}
                  </span>
                  <p className="mt-0.5 text-xs text-[#3B5B47]">
                    {t('borrower.rhythmDesc')}
                  </p>
                  <div
                    className={`mt-3 grid gap-2.5 ${isMobileFrame ? 'grid-cols-1' : 'grid-cols-3'
                      }`}
                    role="radiogroup"
                    aria-label={t('borrower.rhythmQuestion')}
                  >
                    {rhythmOptions.map((option) => {
                      const active = preferredRepaymentSchedule === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onPreferredScheduleChange(option.value)}
                          className={`rounded-2xl border-2 p-3.5 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${active
                            ? 'border-[#8B5CF6] bg-[#8B5CF6]/14 shadow-[0_0_18px_-4px_rgba(139,92,246,0.45)]'
                            : 'border-[#1F3D2B]/15 bg-[#F5EFE3] hover:border-[#8B5CF6]/55'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p
                              className={`text-sm font-bold ${active ? 'text-[#6D28D9]' : 'text-[#1F3D2B]'
                                }`}
                            >
                              {option.label}
                            </p>
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#8B5CF6] el-live-dot" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#3B5B47]">
                            {option.helper}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-[#1F3D2B]/15 bg-[#DFD1B5] px-5 py-4 sm:px-7">
                <p className="text-[11px] font-medium text-[#274834]">
                  {t('borrower.noPaperwork')}
                </p>
                <button
                  type="submit"
                  className="el-glow-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#DFD1B5]"
                >
                  <span>{t('borrower.continueToConsent')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* ===================================================================
            STEP 3 — SIMULATED RBI ACCOUNT AGGREGATOR CONSENT
            =================================================================== */}
        {step === 'consent' && account && (
          <motion.div
            key="borrower-step-consent"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-xl"
          >
            <div className="rounded-3xl border border-[#E8DCC4]/22 bg-[#14291D]/85 text-[#E8DCC4] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] backdrop-blur-md">
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4B5FD]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6] el-live-dot" />
                    {t('borrower.step3Badge')}
                  </p>
                  <button
                    type="button"
                    disabled={verifyingStage !== null}
                    onClick={() => onStepChange('request')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E8DCC4]/80 hover:text-[#E8DCC4] disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                    <span>{t('borrower.editLoanRequest')}</span>
                  </button>
                </div>

                <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#E8DCC4]">
                  {t('borrower.consentTitle')}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E8DCC4]/80 sm:text-sm">
                  {t('borrower.consentDesc')}
                </p>

                {/* Consent Artifact Summary */}
                <dl className="mt-5 divide-y divide-[#E8DCC4]/12 rounded-2xl border border-[#E8DCC4]/16 bg-[#1F3D2B]/70 px-4 text-xs">
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#E8DCC4]/70">{t('borrower.aaHandle')}</dt>
                    <dd className="font-mono font-semibold text-[#C4B5FD]">{account.aaHandle}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#E8DCC4]/70">{t('borrower.linkedAccount')}</dt>
                    <dd className="font-mono font-semibold text-[#E8DCC4]">
                      {account.accountMask}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#E8DCC4]/70">{t('borrower.applicantBusiness')}</dt>
                    <dd className="text-right font-semibold text-[#E8DCC4]">
                      {account.businessName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#E8DCC4]/70">{t('borrower.accessWindow')}</dt>
                    <dd className="font-mono font-semibold text-[#E8DCC4]">
                      {t('borrower.accessWindowValue')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#E8DCC4]/70">{t('borrower.yourLoanRequest')}</dt>
                    <dd className="font-mono font-semibold text-[#E8DCC4] tabular-nums">
                      {formatINR(requestedLoan)} · {tf(preferredRepaymentSchedule)}
                    </dd>
                  </div>
                </dl>

                {/* Zero-Retention Privacy Badge */}
                <div
                  className="mt-4 flex items-start gap-3 rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 p-4"
                  role="note"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#E8DCC4]">
                      {t('borrower.zeroRetentionTitle')}
                    </p>
                    <p className="text-xs leading-relaxed text-[#E8DCC4]/80">
                      {t('borrower.zeroRetentionDesc')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive OTP Step Container */}
              <div className="rounded-b-3xl border-t border-[#E8DCC4]/15 bg-[#1F3D2B]/55 p-5 sm:p-7">
                {verifyingStage !== null ? (
                  <div
                    className="space-y-3 rounded-2xl border border-[#8B5CF6]/50 bg-[#E8DCC4] p-4 text-[#1F3D2B]"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="flex items-center gap-2.5">
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-[#6D28D9]"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[#1F3D2B]">
                        {verificationStages[verifyingStage]}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1F3D2B]/15">
                      <motion.div
                        className="h-full origin-left rounded-full bg-[#8B5CF6] shadow-[0_0_12px_rgba(139,92,246,0.75)]"
                        initial={{ scaleX: 0.12 }}
                        animate={{ scaleX: (verifyingStage + 1) / verificationStages.length }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>

                    <ul className="space-y-1 text-[11px]">
                      {verificationStages.map((stageLabel, idx) => {
                        const done = idx < verifyingStage;
                        const active = idx === verifyingStage;
                        return (
                          <li
                            key={stageLabel}
                            className={`flex items-center gap-1.5 ${done
                              ? 'text-[#1F3D2B]'
                              : active
                                ? 'font-semibold text-[#6D28D9]'
                                : 'text-[#3B5B47]/65'
                              }`}
                          >
                            <span className="font-mono">{done ? '✓' : active ? '→' : '·'}</span>
                            <span>{stageLabel}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : !aaOtpSent ? (
                  <button
                    type="button"
                    onClick={handleSendAaOtp}
                    className="el-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14291D]"
                  >
                    <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('borrower.sendOtp', { mobile: formattedMobile })}</span>
                  </button>
                ) : (
                  <motion.form
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleVerifyAaOtpSubmit}
                    className="space-y-4 rounded-2xl border border-[#8B5CF6]/45 bg-[#E8DCC4] p-4 text-[#1F3D2B]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <label
                          htmlFor="aa-consent-otp"
                          className="block text-xs font-bold text-[#1F3D2B]"
                        >
                          {t('borrower.enterOtpLabel')}
                        </label>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#3B5B47]">
                          {t('borrower.otpSentTo', { mobile: formattedMobile })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResendAaOtp}
                        className="inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#1F3D2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>{t('borrower.resendOtp')}</span>
                      </button>
                    </div>

                    <div>
                      <input
                        id="aa-consent-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        maxLength={6}
                        placeholder="• • • • • •"
                        value={aaOtpCode}
                        onChange={(e) => {
                          setAaOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                          setAaOtpError(null);
                        }}
                        className="w-full rounded-xl border-2 border-[#8B5CF6]/45 bg-[#F5EFE3] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.55em] text-[#1F3D2B] tabular-nums placeholder:tracking-[0.45em] placeholder:text-[#3B5B47]/55 focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/25"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#3B5B47]">
                        <span className="font-mono tabular-nums">
                          {t('borrower.otpDigitsEntered', { count: aaOtpCode.length })}
                        </span>
                        {aaResendCount > 0 && (
                          <span className="font-medium text-[#6D28D9]">
                            {t('borrower.otpResentCount', { count: aaResendCount })}
                          </span>
                        )}
                      </div>
                    </div>

                    {aaOtpError && (
                      <p className="text-xs font-medium text-[#A93B2F]" role="alert">
                        {aaOtpError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="el-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8DCC4]"
                    >
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('borrower.verifyViewSummary')}</span>
                    </button>
                  </motion.form>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            STEP 4 — CONSENT EXPIRED / UNAUTHORIZED GUARD
            =================================================================== */}
        {step === 'dashboard' && account && !isConsentValid && (
          <motion.div
            key="borrower-consent-expired"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-lg rounded-3xl border border-[#8B5CF6]/35 bg-[#E8DCC4] p-6 text-[#1F3D2B] shadow-xl sm:p-8"
            role="alert"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B96B2B]/15 text-[#B96B2B]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-bold text-[#1F3D2B]">
              {t('borrower.expiredTitle')}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#274834]">
              {t('borrower.expiredDesc', { amount: formatINR(requestedLoan) })}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStepChange('consent')}
                className="el-glow-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('borrower.renewConsent')}</span>
              </button>
              <button
                type="button"
                onClick={() => onStepChange('request')}
                className="inline-flex items-center gap-2 rounded-full border border-[#1F3D2B]/25 bg-[#F5EFE3] px-4 py-2.5 text-sm font-semibold text-[#1F3D2B] transition-colors hover:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <Edit3 className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                <span>{t('borrower.editLoanRequest')}</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            STEP 4 — PERSONAL BORROWER DASHBOARD
            =================================================================== */}
        {step === 'dashboard' && account && assessment && plainInsights && isConsentValid && (
          <motion.div
            key="borrower-step-dashboard"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {/* Top Welcome Identity Header + Live Consent Timer */}
            <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-[#E8DCC4]/20 bg-[#14291D]/85 p-5 text-[#E8DCC4] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.6)] backdrop-blur-md sm:p-6">
              <div>
                <p className="text-xs font-semibold text-[#C4B5FD]">
                  {t('borrower.summaryHeader', { handle: account.aaHandle })}
                </p>
                <h1
                  className={`font-display mt-1 font-bold tracking-tight text-[#E8DCC4] ${isMobileFrame ? 'text-xl' : 'text-2xl sm:text-3xl'
                    }`}
                >
                  {account.businessName}
                </h1>
                <p className="mt-1 text-xs text-[#E8DCC4]/75">
                  +91 {formattedMobile} · {account.businessType} · {account.location}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-3.5 py-1.5 text-xs text-[#E8DCC4]">
                  <span className="h-2 w-2 rounded-full bg-[#8B5CF6] el-live-dot" />
                  <Clock className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                  <span>{t('borrower.sessionActive')}</span>
                  <span className="font-mono font-bold tabular-nums text-white">
                    {formatCountdown(remainingConsentSeconds)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onStepChange('request')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC4]/25 bg-[#1F3D2B] px-3.5 py-1.5 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                  <span>{t('borrower.editLoanRequest')}</span>
                </button>
              </div>
            </div>

            {/* Sidebar (Desktop) + Tabs (Mobile Frame) */}
            <div
              className={
                isMobileFrame
                  ? 'space-y-4'
                  : 'grid grid-cols-1 items-start gap-6 lg:grid-cols-12'
              }
            >
              <aside className={isMobileFrame ? '' : 'space-y-4 lg:sticky lg:top-20 lg:col-span-3'}>
                <nav
                  aria-label={t('borrower.dashboardSectionsAria')}
                  className={
                    isMobileFrame
                      ? 'grid grid-cols-3 gap-1 rounded-2xl border border-[#E8DCC4]/20 bg-[#14291D]/85 p-1 backdrop-blur-md'
                      : 'space-y-1 rounded-2xl border border-[#E8DCC4]/20 bg-[#14291D]/85 p-2 backdrop-blur-md'
                  }
                >
                  {[
                    {
                      id: 'overview' as const,
                      label: t('borrower.tabSummary'),
                      Icon: LayoutDashboard,
                    },
                    {
                      id: 'signals' as const,
                      label: t('borrower.tabHabits'),
                      Icon: Activity,
                    },
                    {
                      id: 'privacy' as const,
                      label: t('borrower.tabConsent'),
                      Icon: ShieldCheck,
                    },
                  ].map(({ id, label, Icon }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setActiveTab(id);
                          setShowSubmittedConfirmation(false);
                        }}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2 rounded-xl text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${isMobileFrame
                          ? `justify-center px-2 py-2 ${active
                            ? 'bg-[#8B5CF6] text-white shadow-[0_0_16px_rgba(139,92,246,0.55)]'
                            : 'text-[#E8DCC4]/75 hover:text-[#E8DCC4]'
                          }`
                          : `w-full px-3.5 py-2.5 text-left ${active
                            ? 'bg-[#8B5CF6] text-white shadow-[0_0_16px_rgba(139,92,246,0.55)]'
                            : 'text-[#E8DCC4]/80 hover:bg-[#1F3D2B] hover:text-[#E8DCC4]'
                          }`
                          }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#C4B5FD]'
                            }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {isMobileFrame ? label.split(' ')[0] : label}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                {!isMobileFrame && (
                  <div className="rounded-2xl border border-[#E8DCC4]/20 bg-[#14291D]/85 p-4 text-xs text-[#E8DCC4] backdrop-blur-md">
                    <p className="font-semibold text-[#E8DCC4]">{t('borrower.quickActions')}</p>
                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        disabled={isSubmitting || isWithdrawing}
                        onClick={() => void handleSubmitApplication()}
                        className="el-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-3.5 py-2.5 text-xs font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                      >
                        {isSubmitting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {submittedApplication
                            ? hasUnsyncedChanges
                              ? t('borrower.updateSentApp')
                              : t('borrower.viewReceipt')
                            : t('borrower.submitToLender')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onStepChange('request')}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] px-3.5 py-2 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6]"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                        <span>{t('borrower.editLoanRequest')}</span>
                      </button>

                      {submittedApplication && (
                        <>
                          <button
                            type="button"
                            disabled={isSubmitting || isWithdrawing}
                            onClick={onStartNewRequest}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3.5 py-2 text-xs font-semibold text-[#E8DCC4] transition-colors hover:bg-[#8B5CF6]/30 disabled:opacity-50"
                          >
                            <PlusCircle className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                            <span>{historyText.startNew}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isWithdrawing || isSubmitting}
                            onClick={() => void onWithdrawRequest()}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E6B8AF]/40 bg-[#A93B2F]/15 px-3.5 py-2 text-xs font-semibold text-[#F6C8C1] transition-colors hover:bg-[#A93B2F]/35 disabled:opacity-50"
                          >
                            {isWithdrawing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{isWithdrawing ? withdrawText.busy : withdrawText.label}</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('privacy');
                          setShowSubmittedConfirmation(false);
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8DCC4]/15 bg-transparent px-3.5 py-2 text-xs font-semibold text-[#E8DCC4]/80 transition-colors hover:border-[#E8DCC4]/35 hover:text-[#E8DCC4]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                        <span>{t('borrower.tabConsent')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </aside>

              {/* Main Tab Content */}
              <div className={isMobileFrame ? '' : 'lg:col-span-9'}>
                <AnimatePresence mode="wait">
                  {/* TAB 1A: SUBMISSION RECEIPT */}
                  {activeTab === 'overview' && showSubmittedConfirmation && submittedApplication ? (
                    <motion.div
                      key="borrower-confirmation"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="rounded-3xl border border-[#8B5CF6]/45 bg-[#E8DCC4] p-6 text-[#1F3D2B] shadow-[0_24px_54px_-24px_rgba(0,0,0,0.55)] sm:p-8"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6] text-white shadow-[0_0_20px_rgba(139,92,246,0.55)]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <h2 className="font-display mt-4 text-2xl font-bold tracking-tight text-[#1F3D2B]">
                        {t('borrower.sentTitle')}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#274834]">
                        {t('borrower.sentDesc', { business: account.businessName })}
                      </p>

                      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-4 text-xs sm:grid-cols-4">
                        <div>
                          <dt className="text-[11px] text-[#3B5B47]">{t('borrower.refId')}</dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#1F3D2B] tabular-nums">
                            {submittedApplication.referenceCode}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#3B5B47]">{t('borrower.yourRequest')}</dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#1F3D2B] tabular-nums">
                            {formatINR(submittedApplication.requestedLoan)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#3B5B47]">
                            {t('borrower.suggestedLimit')}
                          </dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#6D28D9] tabular-nums">
                            {formatINR(assessment.recommendedLoanAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#3B5B47]">{t('borrower.status')}</dt>
                          <dd className="mt-0.5 font-semibold text-[#6D28D9]">
                            {translateStatus(submittedApplication.reviewStatus)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setShowSubmittedConfirmation(false)}
                          className="el-glow-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                          <span>{t('borrower.backToSummary')}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isWithdrawing}
                          onClick={onStartNewRequest}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/50 bg-[#F5EFE3] px-4 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-[#8B5CF6] hover:text-white disabled:opacity-50"
                        >
                          <PlusCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{historyText.startNew}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isWithdrawing}
                          onClick={() => void onWithdrawRequest()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#A93B2F]/40 bg-[#FDF1EF] px-4 py-2.5 text-sm font-semibold text-[#A93B2F] transition-colors hover:bg-[#A93B2F] hover:text-white disabled:opacity-50"
                        >
                          {isWithdrawing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>{isWithdrawing ? withdrawText.busy : withdrawText.label}</span>
                        </button>
                      </div>
                    </motion.div>
                  ) : activeTab === 'overview' ? (
                    /* TAB 1B: SIMPLIFIED BORROWER OVERVIEW */
                    <motion.div
                      key="borrower-tab-overview"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-6"
                    >
                      {/* Hero Card: Your Financial Health */}
                      <div className="rounded-3xl border border-[#8B5CF6]/35 bg-[#E8DCC4] p-5 text-[#1F3D2B] shadow-[0_24px_54px_-24px_rgba(0,0,0,0.55)] sm:p-7">
                        <div
                          className={`flex gap-6 ${isMobileFrame
                            ? 'flex-col items-center text-center'
                            : 'flex-col items-start justify-between sm:flex-row sm:items-center'
                            }`}
                        >
                          <div className={isMobileFrame ? 'order-2 w-full' : 'min-w-0 flex-1'}>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6] px-3 py-1 font-semibold text-white shadow-[0_0_16px_rgba(139,92,246,0.45)]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#E8DCC4]" />
                                {t('borrower.healthTag', {
                                  label: getPlainReadinessLabel(assessment.readinessTier),
                                })}
                              </span>
                              <span className="rounded-full border border-[#1F3D2B]/20 bg-[#DFD1B5] px-3 py-1 font-medium text-[#1F3D2B]">
                                {assessment.isCashHeavyProfile
                                  ? t('borrower.cashFirstBadge')
                                  : t('borrower.digitalVerifiedBadge')}
                              </span>
                            </div>

                            <h2 className="font-display mt-3 text-xl font-bold tracking-tight text-[#1F3D2B] sm:text-2xl">
                              {tf(plainInsights.headline)}
                            </h2>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#274834] sm:text-sm">
                              {assessment.recommendedLoanAmount > 0
                                ? t('borrower.eligibleMsg', {
                                  amount: formatINR(assessment.recommendedLoanAmount),
                                  months: assessment.tenureMonths,
                                  range: assessment.indicativeInterestRange,
                                })
                                : t('borrower.deficitMsg')}
                            </p>
                            {assessment.recommendedLoanAmount > 0 && (
                              <p className="mt-3 inline-block rounded-xl border border-[#8B5CF6]/40 bg-[#DFD1B5] px-3 py-2 text-sm font-bold text-[#1F3D2B]">
                                {{ hi: 'सांकेतिक ब्याज दर', kn: 'ಸೂಚಕ ಬಡ್ಡಿ ದರ' }[i18n.language.slice(0, 2)] ?? 'Indicative interest rate'}: {assessment.indicativeInterestRange}
                              </p>
                            )}
                          </div>

                          <div className={isMobileFrame ? 'order-1' : 'shrink-0'}>
                            <StabilityGauge
                              score={displayScore(assessment)}
                              tier={assessment.readinessTier}
                              subtitle="ACRIS Score"
                            />
                          </div>
                        </div>

                        {assessment.knockOutTriggered && (
                          <div className="mt-5 rounded-2xl border border-[#A93B2F]/35 bg-[#FDF1EF] p-4 text-xs text-[#6B241C]">
                            <p className="font-semibold text-[#A93B2F]">
                              {t('borrower.protectiveLimitTitle')}
                            </p>
                            <p className="mt-1 leading-relaxed">
                              {t('borrower.protectiveLimitDesc')}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* 6 Plain-Language Financial Summary Cards */}
                      <div
                        className={`grid gap-3.5 ${isMobileFrame
                          ? 'grid-cols-1'
                          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                          }`}
                      >
                        <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#E8DCC4] p-4 text-[#1F3D2B] sm:p-5">
                          <p className="text-xs font-medium text-[#3B5B47]">
                            {t('borrower.cardHealth')}
                          </p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#6D28D9] tabular-nums">
                            {displayScore(assessment)}
                            <span className="text-sm font-normal text-[#3B5B47]"> / 900</span>
                          </p>
                          <p className="mt-1 text-xs text-[#274834]">
                            {tf(getPlainReadinessLabel(assessment.readinessTier))}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#E8DCC4] p-4 text-[#1F3D2B] sm:p-5">
                          <p className="text-xs font-medium text-[#3B5B47]">
                            {t('borrower.cardMoneyIn')}
                          </p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#1F3D2B] tabular-nums">
                            {formatINR(assessment.effectiveSignals.avgMonthlyInflow)}
                          </p>
                          <p className="mt-1 text-xs text-[#274834]">
                            {t('borrower.cardMoneyInSub')}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#E8DCC4] p-4 text-[#1F3D2B] sm:p-5">
                          <p className="text-xs font-medium text-[#3B5B47]">
                            {t('borrower.cardMoneyOut')}
                          </p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#1F3D2B] tabular-nums">
                            {formatINR(assessment.effectiveSignals.avgMonthlyOutflow)}
                          </p>
                          <p className="mt-1 text-xs text-[#274834]">
                            {t('borrower.cardMoneyOutSub')}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#E8DCC4] p-4 text-[#1F3D2B] sm:p-5">
                          <p className="text-xs font-medium text-[#3B5B47]">
                            {t('borrower.cardMoneyLeft')}
                          </p>
                          <p
                            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${assessment.monthlyNetSurplus > 0
                              ? 'text-[#1F3D2B]'
                              : 'text-[#A93B2F]'
                              }`}
                          >
                            {assessment.monthlyNetSurplus < 0
                              ? `-${formatINR(Math.abs(assessment.monthlyNetSurplus))}`
                              : formatINR(assessment.monthlyNetSurplus)}
                          </p>
                          <p className="mt-1 text-xs text-[#274834]">
                            {assessment.monthlyNetSurplus > 0
                              ? t('borrower.cardMoneyLeftGood')
                              : t('borrower.cardMoneyLeftDeficit')}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#E8DCC4] p-4 text-[#1F3D2B] sm:p-5">
                          <p className="text-xs font-medium text-[#3B5B47]">
                            {t('borrower.cardEstRepayment')}
                          </p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#1F3D2B] tabular-nums">
                            {assessment.recommendedLoanAmount === 0
                              ? '₹0'
                              : formatINR(assessment.estimatedMonthlyRepayment)}
                            <span className="text-xs font-normal text-[#3B5B47]">
                              {' '}
                              {t('common.perMonth')}
                            </span>
                          </p>
                          <p className="mt-1 font-mono text-xs text-[#274834] tabular-nums">
                            {assessment.recommendedLoanAmount === 0
                              ? t('borrower.cardNotEligible')
                              : `${formatINR(assessment.periodicInstalment)} (${tf(
                                assessment.repaymentSchedule
                              )}) · ${assessment.tenureMonths}m`}
                          </p>
                        </div>

                        <div className="rounded-2xl border-2 border-[#8B5CF6]/55 bg-[#E8DCC4] p-4 text-[#1F3D2B] shadow-[0_0_24px_-8px_rgba(139,92,246,0.45)] sm:p-5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#6D28D9]">
                              {t('borrower.cardYourRequest')}
                            </p>
                            <button
                              type="button"
                              onClick={() => onStepChange('request')}
                              className="text-[11px] font-semibold text-[#6D28D9] underline underline-offset-2 hover:text-[#1F3D2B]"
                            >
                              {t('common.edit')}
                            </button>
                          </div>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#1F3D2B] tabular-nums">
                            {formatINR(requestedLoan)}
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold text-[#6D28D9] tabular-nums">
                            {t('borrower.cardSafeLimit', {
                              amount: formatINR(assessment.recommendedLoanAmount),
                            })}
                          </p>
                        </div>
                      </div>

                      {/* What This Means for You — Dark Forest Insights Card */}
                      <section
                        aria-labelledby="what-this-means-heading"
                        className="rounded-3xl border border-[#E8DCC4]/20 bg-[#14291D]/85 p-5 text-[#E8DCC4] backdrop-blur-md sm:p-7"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#C4B5FD]">
                            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h3
                              id="what-this-means-heading"
                              className="font-display text-lg font-bold text-[#E8DCC4]"
                            >
                              {t('borrower.whatThisMeansTitle')}
                            </h3>
                            <p className="text-xs text-[#E8DCC4]/75">
                              {t('borrower.whatThisMeansSub')}
                            </p>
                          </div>
                        </div>

                        <ul className="mt-4 space-y-3">
                          {plainInsights.points.map((point) => (
                            <li
                              key={point.label}
                              className="flex items-start gap-3 rounded-2xl border border-[#E8DCC4]/14 bg-[#1F3D2B]/70 p-3.5"
                            >
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${point.tone === 'good'
                                  ? 'bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.8)]'
                                  : point.tone === 'care'
                                    ? 'bg-[#F59E0B]'
                                    : 'bg-[#E8DCC4]/70'
                                  }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#E8DCC4]">
                                  {tf(point.label)}
                                </p>
                                <p className="mt-0.5 text-xs leading-relaxed text-[#E8DCC4]/78">
                                  {tf(point.text)}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>

                      {/* Starter Tranche Ladder (if cash-heavy) */}
                      {assessment.starterTrancheLadder.isActive && (
                        <StarterTrancheLadderCard
                          ladder={assessment.starterTrancheLadder}
                          recommendedLoanAmount={assessment.recommendedLoanAmount}
                          isMobileFrame={isMobileFrame}
                        />
                      )}

                      {/* AI explanation of the model score */}
                      {assessment.ml && (
                        <MLExplanation
                          signals={assessment.effectiveSignals}
                          requestedLoan={requestedLoan}
                          audience="borrower"
                        />
                      )}

                      {/* Monthly Money Flow Graph */}
                      <CashFlowChart assessment={assessment} simplified={true} />

                      {/* Primary Action Card: Submit / Sync / Start New / Delete */}
                      <div className="rounded-3xl border border-[#8B5CF6]/45 bg-[#14291D]/85 p-5 text-[#E8DCC4] shadow-[0_20px_50px_-24px_rgba(139,92,246,0.35)] backdrop-blur-md sm:p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div className="min-w-0 space-y-1">
                            <p className="text-base font-bold text-[#E8DCC4]">
                              {submittedApplication
                                ? t('borrower.sharedWithLender', {
                                  ref: submittedApplication.referenceCode,
                                })
                                : t('borrower.readyToShare')}
                            </p>
                            <p className="text-xs leading-relaxed text-[#E8DCC4]/80">
                              {submittedApplication
                                ? t(
                                  hasUnsyncedChanges
                                    ? 'borrower.sharedStatusHintUpdated'
                                    : 'borrower.sharedStatusHintVisible',
                                  { status: translateStatus(submittedApplication.reviewStatus) }
                                )
                                : t('borrower.readyToShareDesc')}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              disabled={isSubmitting || isWithdrawing}
                              onClick={() => void handleSubmitApplication()}
                              className="el-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold active:scale-[0.98] whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14291D]"
                            >
                              {isSubmitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>
                                {submittedApplication
                                  ? hasUnsyncedChanges
                                    ? t('borrower.syncUpdatedRequest')
                                    : t('borrower.viewReceipt')
                                  : t('borrower.submitAssessmentBtn')}
                              </span>
                            </button>

                            {submittedApplication && (
                              <>
                                <button
                                  type="button"
                                  disabled={isSubmitting || isWithdrawing}
                                  onClick={onStartNewRequest}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC4]/25 bg-[#1F3D2B] px-4 py-3 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6] disabled:opacity-50"
                                >
                                  <PlusCircle
                                    className="h-3.5 w-3.5 text-[#C4B5FD]"
                                    aria-hidden="true"
                                  />
                                  <span>{historyText.startNew}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isWithdrawing || isSubmitting}
                                  onClick={() => void onWithdrawRequest()}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6B8AF]/40 bg-[#A93B2F]/20 px-4 py-3 text-xs font-semibold text-[#F6C8C1] transition-colors hover:bg-[#A93B2F]/40 disabled:opacity-50"
                                >
                                  {isWithdrawing ? (
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  <span>
                                    {isWithdrawing ? withdrawText.busy : withdrawText.label}
                                  </span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : activeTab === 'signals' ? (
                    /* TAB 2: MONEY & HABITS */
                    <motion.div
                      key="borrower-tab-signals"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-6 rounded-3xl border border-[#8B5CF6]/30 bg-[#E8DCC4] p-5 text-[#1F3D2B] sm:p-7"
                    >
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-display text-xl font-bold text-[#1F3D2B]">
                            {t('borrower.habitsTitle')}
                          </h2>
                          <span className="text-xs font-semibold text-[#6D28D9]">
                            {account.aaSourceLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#3B5B47]">
                          {t('borrower.habitsSub')}
                        </p>

                        <dl
                          className={`mt-4 grid gap-3 ${isMobileFrame ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                            }`}
                        >
                          <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                            <dt className="text-[11px] text-[#3B5B47]">
                              {t('borrower.metricUpiPayers')}
                            </dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#1F3D2B] tabular-nums">
                              {assessment.effectiveSignals.uniqueUpiPayersPerMonth}{' '}
                              {t('common.perMonth')}
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                            <dt className="text-[11px] text-[#3B5B47]">
                              {t('borrower.metricMissedDebits')}
                            </dt>
                            <dd
                              className={`mt-1 font-mono text-sm font-bold tabular-nums ${assessment.effectiveSignals.nachBounces6m > 2
                                ? 'text-[#A93B2F]'
                                : assessment.effectiveSignals.nachBounces6m > 0
                                  ? 'text-[#B96B2B]'
                                  : 'text-[#6D28D9]'
                                }`}
                            >
                              {t('borrower.metricMissedCount', {
                                count: assessment.effectiveSignals.nachBounces6m,
                              })}
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                            <dt className="text-[11px] text-[#3B5B47]">
                              {t('borrower.metricMonthlySwing')}
                            </dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#1F3D2B] tabular-nums">
                              {assessment.effectiveSignals.inflowOutflowCv <= 0.2
                                ? t('borrower.swingSteady')
                                : assessment.effectiveSignals.inflowOutflowCv <= 0.34
                                  ? t('borrower.swingModerate')
                                  : t('borrower.swingVariable')}{' '}
                              ({assessment.effectiveSignals.inflowOutflowCv.toFixed(2)})
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                            <dt className="text-[11px] text-[#3B5B47]">
                              {t('borrower.metricCushion')}
                            </dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#1F3D2B] tabular-nums">
                              {Math.round(assessment.effectiveSignals.minToAvgBalanceRatio * 100)}%
                              min/avg
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] p-3.5">
                            <dt className="text-[11px] text-[#3B5B47]">
                              {t('borrower.metricCashReg')}
                            </dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#1F3D2B] tabular-nums">
                              {assessment.effectiveSignals.cashDepositRegularity}/100
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 p-3.5">
                            <dt className="text-[11px] text-[#6D28D9]">
                              {t('borrower.metricLeftAfter')}
                            </dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#6D28D9] tabular-nums">
                              {formatINR(assessment.remainingMonthlyBuffer)}/mo
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="border-t border-[#1F3D2B]/15 pt-5">
                        <CashFlowChart assessment={assessment} simplified={true} />
                      </div>

                      <div className="border-t border-[#1F3D2B]/15 pt-5">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                          <h3 className="text-sm font-bold text-[#1F3D2B]">
                            {t('borrower.improveTitle')}
                          </h3>
                        </div>

                        <ul className="mt-3 divide-y divide-[#1F3D2B]/12">
                          {assessment.borrowerImprovementSteps.map((item) => (
                            <li key={item.title} className="py-3 first:pt-0 last:pb-0">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-xs font-semibold text-[#1F3D2B]">
                                  {tf(item.title)}
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#6D28D9]">
                                  {tf(item.targetMetric)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-[#274834]">
                                {tf(item.detail)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  ) : (
                    /* TAB 3: CONSENT & PRIVACY */
                    <motion.div
                      key="borrower-tab-privacy"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-5 rounded-3xl border border-[#8B5CF6]/30 bg-[#E8DCC4] p-5 text-[#1F3D2B] sm:p-7"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-display text-xl font-bold tracking-tight text-[#1F3D2B]">
                            {t('borrower.privacyTitle')}
                          </h2>
                          <p className="mt-1 text-xs text-[#3B5B47]">
                            {t('borrower.privacySub')}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-4 py-2 text-right">
                          <p className="text-[10px] font-semibold text-[#6D28D9]">
                            {t('borrower.sessionExpiresIn')}
                          </p>
                          <p className="font-mono text-lg font-bold text-[#1F3D2B] tabular-nums">
                            {formatCountdown(remainingConsentSeconds)}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-start gap-3 rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 p-4"
                        role="note"
                      >
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]"
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-[#1F3D2B]">
                            {t('borrower.zeroRetentionActive')}
                          </p>
                          <p className="text-xs leading-relaxed text-[#274834]">
                            {t('borrower.zeroRetentionActiveDesc')}
                          </p>
                        </div>
                      </div>

                      <dl className="divide-y divide-[#1F3D2B]/12 rounded-2xl border border-[#1F3D2B]/15 bg-[#DFD1B5] px-4 text-xs">
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#3B5B47]">{t('borrower.aaHandle')}</dt>
                          <dd className="font-mono font-semibold text-[#6D28D9]">
                            {account.aaHandle}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#3B5B47]">{t('borrower.linkedAccount')}</dt>
                          <dd className="font-mono font-semibold text-[#1F3D2B]">
                            {account.accountMask}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#3B5B47]">{t('borrower.dataRetentionLabel')}</dt>
                          <dd className="font-semibold text-[#6D28D9]">
                            {t('borrower.dataRetentionValue')}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#3B5B47]">{t('borrower.partnerSyncLabel')}</dt>
                          <dd className="font-semibold text-[#1F3D2B]">
                            {submittedApplication
                              ? t('borrower.partnerSyncSubmitted', {
                                ref: submittedApplication.referenceCode,
                              })
                              : t('borrower.partnerSyncPrivate')}
                          </dd>
                        </div>
                      </dl>

                      {/* Update Requested Loan Amount Inline */}
                      <div className="border-t border-[#1F3D2B]/15 pt-4">
                        <h3 className="text-xs font-semibold text-[#1F3D2B]">
                          {t('borrower.adjustAmountTitle')}
                        </h3>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {QUICK_LOAN_AMOUNTS.map((amount) => {
                            const active = requestedLoan === amount;
                            return (
                              <button
                                key={amount}
                                type="button"
                                onClick={() => onRequestedLoanChange(amount)}
                                className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${active
                                  ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white'
                                  : 'border-[#1F3D2B]/18 bg-[#F5EFE3] text-[#1F3D2B] hover:border-[#8B5CF6]'
                                  }`}
                              >
                                {formatCompactINR(amount)}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => onStepChange('request')}
                            className="ml-auto text-xs font-semibold text-[#6D28D9] hover:text-[#1F3D2B]"
                          >
                            {t('borrower.editFullRequest')}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F3D2B]/15 pt-4">
                        <p className="text-xs text-[#3B5B47]">{t('borrower.revokeNote')}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          {submittedApplication && (
                            <button
                              type="button"
                              disabled={isWithdrawing}
                              onClick={() => void onWithdrawRequest()}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#A93B2F]/40 bg-[#FDF1EF] px-4 py-2.5 text-xs font-semibold text-[#A93B2F] transition-all duration-150 hover:bg-[#A93B2F] hover:text-white active:scale-[0.98] disabled:opacity-50"
                            >
                              {isWithdrawing ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>
                                {isWithdrawing ? withdrawText.busy : withdrawText.label}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isWithdrawing}
                            onClick={() => void onRevokeConsent()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#A93B2F]/45 bg-[#FDF1EF] px-4 py-2.5 text-xs font-semibold text-[#A93B2F] transition-all duration-150 hover:bg-[#F9E2DE] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A93B2F]"
                          >
                            <ShieldOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t('borrower.revokeBtn')}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
