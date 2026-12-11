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
  RefreshCw,
  Send,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TFunction } from 'i18next';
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
import { useMLAssessment } from '../utils/mlScore';
import { formatCompactINR, formatINR } from '../utils/format';
import { translateFinancial } from '../utils/financialTranslations';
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
  onSubmitToPartnerLender: () => void;
  onRevokeConsent: () => void;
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
): { headline: string; points: { label: string; text: string; tone: 'good' | 'neutral' | 'care' }[] } {
  const { effectiveSignals, monthlyNetSurplus, isCashHeavyProfile, recommendedLoanAmount, remainingMonthlyBuffer } =
    assessment;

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

  // 1. Income steadiness (CV translated to everyday language)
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

  // 4. Customer payment style (Cash-heavy vs UPI)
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
  onRevokeConsent,
}: BorrowerPortalProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || 'en';
  const tf = (text: string | null | undefined) => {
    const locale = (i18n.language || language).toLowerCase().split(/[-_]/)[0];

    if (!text || (locale !== 'hi' && locale !== 'kn')) {
      return translateFinancial(text, language);
    }

    const hi = locale === 'hi';
    const value = text.trim().replace(/\s+/g, ' ').replace(/[‐‑–—]/g, '-');

    // Recommendation titles and the renewal badge.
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

    // Keep the payer target supplied by the assessment, e.g. 80+.
    const target = value.match(
      /^target:\s*([\d,]+\+?)\s*payers\s*\/\s*(?:mo|month)\.?$/i,
    );

    if (target) {
      return hi
        ? `लक्ष्य: हर महीने ${target[1]} अलग-अलग भुगतानकर्ता`
        : `ಗುರಿ: ತಿಂಗಳಿಗೆ ${target[1]} ಪ್ರತ್ಯೇಕ ಪಾವತಿದಾರರು`;
    }

    // Keep the threshold from the recommendation, e.g. "beyond 80".
    const payerDetail = value.match(
      /^growing verified monthly unique UPI payers beyond ([\d,]+) reduces buyer-concentration risk and strengthens your unique UPI payers score\.?$/i,
    );

    if (payerDetail) {
      const count = payerDetail[1];

      return hi
        ? `हर महीने UPI से भुगतान करने वाले अलग-अलग सत्यापित ग्राहकों की संख्या ${count} से अधिक होने पर कुछ ही खरीदारों पर निर्भरता घटती है और आपका UPI भुगतानकर्ता स्कोर बेहतर होता है।`
        : `ಪ್ರತಿ ತಿಂಗಳು UPI ಮೂಲಕ ಪಾವತಿಸುವ ಪ್ರತ್ಯೇಕ ದೃಢೀಕೃತ ಗ್ರಾಹಕರ ಸಂಖ್ಯೆ ${count} ಮೀರಿದರೆ, ಕೆಲವೇ ಖರೀದಿದಾರರ ಮೇಲಿನ ಅವಲಂಬನೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ ಮತ್ತು ನಿಮ್ಮ UPI ಪಾವತಿದಾರರ ಅಂಕ ಸುಧಾರಿಸುತ್ತದೆ.`;
    }

    // Use this borrower's actual amount, including its existing ₹ formatting.
    const bufferDetail = value.match(
      /^keeping (.+?)\s*\/\s*(?:mo|month) free after scheduled repayments protects working capital and speeds up renewal step-ups\.?$/i,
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
      { value: 'Daily', label: t('common.rhythmDaily'), helper: t('borrower.rhythmDailyHelper') },
      { value: 'Weekly', label: t('common.rhythmWeekly'), helper: t('borrower.rhythmWeeklyHelper') },
      { value: 'Monthly', label: t('common.rhythmMonthly'), helper: t('borrower.rhythmMonthlyHelper') },
    ];

  const translateStatus = (status: string) => tf(status);

  // Step 1 — Create New Borrower Account form state (preserved across Back navigation)
  const [shopNameInput, setShopNameInput] = useState<string>(account?.businessName ?? '');
  const [phoneInput, setPhoneInput] = useState<string>(account?.mobileNumber ?? '');
  const [accountError, setAccountError] = useState<string | null>(null);

  // Step 3 — Interactive RBI AA Consent OTP state
  const [aaOtpSent, setAaOtpSent] = useState<boolean>(false);
  const [aaOtpCode, setAaOtpCode] = useState<string>('');
  const [aaOtpError, setAaOtpError] = useState<string | null>(null);
  const [aaResendCount, setAaResendCount] = useState<number>(0);
  const [verifyingStage, setVerifyingStage] = useState<number | null>(null);

  // Step 4 — Dashboard tab + Submission Confirmation state
  const [activeTab, setActiveTab] = useState<BorrowerDashboardTab>('overview');
  const [showSubmittedConfirmation, setShowSubmittedConfirmation] = useState<boolean>(false);
  const [remainingConsentSeconds, setRemainingConsentSeconds] = useState<number>(() => {
    if (!consentGrantedAtMs) return 0;
    return Math.max(0, 600 - Math.floor((Date.now() - consentGrantedAtMs) / 1000));
  });

  // Sync account into inputs if returning to login with an active account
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

  // Reset AA OTP form whenever leaving or re-entering Step 3
  useEffect(() => {
    if (step !== 'consent') {
      setAaOtpSent(false);
      setAaOtpCode('');
      setAaOtpError(null);
      setAaResendCount(0);
      setVerifyingStage(null);
    }
  }, [step]);

  // Live 10-minute consent countdown timer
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

  // ML score from /api/score overlaid on the base assessment (falls back to it if the server is down)
  const { assessment } = useMLAssessment(baseAssessment, requestedLoan);

  const plainInsights = useMemo(() => {
    if (!assessment) return null;
    return buildPlainLanguageInsights(assessment, requestedLoan, t);
  }, [assessment, requestedLoan, t, language]);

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

  // Step 3 — Interactive RBI AA Consent OTP handlers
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

  const handleSubmitApplication = () => {
    onSubmitToPartnerLender();
    setShowSubmittedConfirmation(true);
  };

  const currentStepIndex = stepLabels.findIndex((s) => s.id === step);
  const previewDigits = phoneInput.replace(/\D/g, '');

  return (
    <div className={isMobileFrame ? 'space-y-4' : 'mx-auto max-w-[1220px] space-y-6'}>
      {/* Step Progress Bar (Onboarding Steps 1-3) */}
      {step !== 'dashboard' && (
        <nav
          aria-label={t('borrower.onboardingAria')}
          className="mx-auto max-w-2xl rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] px-4 py-3"
        >
          <ol className="flex items-center justify-between gap-2">
            {stepLabels.map((item, idx) => {
              const isCompleted = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <li key={item.id} className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold transition-colors ${isCompleted
                      ? 'bg-[#3A7D68] text-white'
                      : isCurrent
                        ? 'bg-[#1B4D3E] text-white'
                        : 'bg-[#F4EFE6] text-[#8C9A90]'
                      }`}
                  >
                    {isCompleted ? '✓' : item.num}
                  </span>
                  <span
                    className={`truncate text-xs ${isCurrent
                      ? 'font-semibold text-[#14221B]'
                      : isCompleted
                        ? 'font-medium text-[#1B4D3E]'
                        : 'text-[#8C9A90]'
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
            STEP 1 — BORROWER SIGN IN / CREATE ACCOUNT
            =================================================================== */}
        {step === 'login' && (
          <motion.div
            key="borrower-step-login"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={
              isMobileFrame
                ? 'space-y-4'
                : 'mx-auto grid max-w-4xl grid-cols-1 items-stretch gap-6 lg:grid-cols-12'
            }
          >
            {/* Friendly Editorial Photo Card */}
            <div
              className={
                isMobileFrame
                  ? 'overflow-hidden rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9]'
                  : 'flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] lg:col-span-5'
              }
            >
              <img
                src="/images/borrower-onboarding.jpg"
                alt={t('borrower.loginImageAlt')}
                className={`w-full object-cover object-center ${isMobileFrame ? 'h-40' : 'h-60 lg:h-72'
                  }`}
                loading="lazy"
              />
              <div className="space-y-2 p-5">
                <p className="text-xs font-semibold text-[#1B4D3E]">{t('borrower.privateSimple')}</p>
                <h2 className="font-display text-lg font-semibold text-[#14221B]">
                  {t('borrower.numbersYours')}
                </h2>
                <p className="text-xs leading-relaxed text-[#43554B]">
                  {t('borrower.numbersYoursDesc')}
                </p>
              </div>
            </div>

            {/* Form Card */}
            <div
              className={`rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7 ${isMobileFrame ? '' : 'lg:col-span-7'
                }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7F0EC] text-[#1B4D3E]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={handleQuickDemoFill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C8DDD2] bg-[#E7F0EC]/70 px-3.5 py-1.5 text-xs font-semibold text-[#1B4D3E] transition-all duration-150 hover:border-[#1B4D3E] hover:bg-[#E7F0EC] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('borrower.quickDemoFill')}</span>
                </button>
              </div>

              <h1 className="font-display mt-4 text-2xl font-semibold tracking-tight text-[#14221B]">
                {t('borrower.tellUsHeading')}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#43554B] sm:text-sm">
                {t('borrower.tellUsDesc')}
              </p>

              <form onSubmit={handleCreateAccountSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="borrower-shop-name"
                    className="block text-xs font-semibold text-[#14221B]"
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
                    className="mt-1.5 w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#14221B] placeholder:text-[#8C9A90] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="borrower-mobile"
                      className="block text-xs font-semibold text-[#14221B]"
                    >
                      {t('borrower.mobileLabel')}
                    </label>
                    {previewDigits.length === 10 && (
                      <span className="font-mono text-[11px] font-medium text-[#1B4D3E]">
                        AA: {previewDigits}@finvu
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 focus-within:border-[#1B4D3E] focus-within:ring-2 focus-within:ring-[#1B4D3E]/20">
                    <span className="mr-2 font-mono text-xs font-semibold text-[#6B7C72] select-none">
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
                      className="w-full bg-transparent font-mono text-sm font-semibold text-[#14221B] tabular-nums placeholder:font-normal placeholder:text-[#8C9A90] focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#5A6B61]">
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
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-3 text-sm font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
                >
                  <span>{t('borrower.continueToRequest')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-5 flex items-start gap-2 border-t border-[#EFEAE0] pt-4 text-[11px] text-[#5A6B61]">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                <span>
                  {t('borrower.privateSessionNote')}
                </span>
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
              className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9]"
            >
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1B4D3E]">
                    {t('borrower.step2Badge')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onStepChange('login')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#43554B] hover:text-[#14221B]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('borrower.editDetails')}</span>
                  </button>
                </div>

                <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#14221B]">
                  {t('borrower.howMuchTitle')}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#43554B] sm:text-sm">
                  {t('borrower.howMuchDesc')}
                </p>

                {/* Identity Summary Pill */}
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E7F0EC] text-[#1B4D3E]"
                    aria-hidden="true"
                  >
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#14221B]">{account.businessName}</p>
                      <span className="font-mono text-[11px] font-semibold text-[#1B4D3E]">
                        {account.aaHandle}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5A6B61]">
                      +91 {formattedMobile} · {account.location}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#EFEAE0]" />

              <div className="space-y-6 p-5 sm:p-7">
                {/* Requested Loan Amount */}
                <div>
                  <label
                    htmlFor="borrower-requested-loan-amount"
                    className="block text-xs font-semibold text-[#14221B]"
                  >
                    {t('borrower.amountNeeded')}
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#D8D0C1] bg-white px-4 py-3 focus-within:border-[#1B4D3E] focus-within:ring-2 focus-within:ring-[#1B4D3E]/20">
                    <span className="mr-2 font-mono text-base font-semibold text-[#6B7C72] select-none">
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
                      className="w-full bg-transparent font-mono text-xl font-bold text-[#14221B] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 gap-2">
                    {QUICK_LOAN_AMOUNTS.map((amount) => {
                      const active = requestedLoan === amount;
                      return (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => onRequestedLoanChange(amount)}
                          className={`rounded-xl border px-2 py-2 font-mono text-xs font-semibold tabular-nums transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${active
                            ? 'border-[#1B4D3E] bg-[#E7F0EC] text-[#1B4D3E]'
                            : 'border-[#E6DFD1] bg-white text-[#43554B] hover:border-[#C8DDD2] hover:text-[#14221B]'
                            }`}
                        >
                          {formatCompactINR(amount)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#6B7C72] tabular-nums">
                    {t('borrower.amountRange')}
                  </p>
                </div>

                {/* Preferred Repayment Rhythm */}
                <div>
                  <span className="block text-xs font-semibold text-[#14221B]">
                    {t('borrower.rhythmQuestion')}
                  </span>
                  <p className="mt-0.5 text-xs text-[#5A6B61]">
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
                          className={`rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${active
                            ? 'border-[#1B4D3E] bg-[#E7F0EC]/75'
                            : 'border-[#E6DFD1] bg-white hover:border-[#C8DDD2]'
                            }`}
                        >
                          <p
                            className={`text-sm font-semibold ${active ? 'text-[#1B4D3E]' : 'text-[#14221B]'
                              }`}
                          >
                            {option.label}
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-[#5A6B61]">
                            {option.helper}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-[#EFEAE0] bg-[#FAF8F4] px-5 py-4 sm:px-7">
                <p className="text-[11px] text-[#5A6B61]">{t('borrower.noPaperwork')}</p>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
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
            <div className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9]">
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1B4D3E]">
                    {t('borrower.step3Badge')}
                  </p>
                  <button
                    type="button"
                    disabled={verifyingStage !== null}
                    onClick={() => onStepChange('request')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#43554B] hover:text-[#14221B] disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('borrower.editLoanRequest')}</span>
                  </button>
                </div>

                <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#14221B]">
                  {t('borrower.consentTitle')}
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#43554B] sm:text-sm">
                  {t('borrower.consentDesc')}
                </p>

                {/* Consent Artifact Summary */}
                <dl className="mt-5 divide-y divide-[#EFEAE0] rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] px-4 text-xs">
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#5A6B61]">{t('borrower.aaHandle')}</dt>
                    <dd className="font-mono font-semibold text-[#1B4D3E]">{account.aaHandle}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#5A6B61]">{t('borrower.linkedAccount')}</dt>
                    <dd className="font-mono font-semibold text-[#14221B]">
                      {account.accountMask}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#5A6B61]">{t('borrower.applicantBusiness')}</dt>
                    <dd className="text-right font-semibold text-[#14221B]">
                      {account.businessName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#5A6B61]">{t('borrower.accessWindow')}</dt>
                    <dd className="font-mono font-semibold text-[#14221B]">
                      {t('borrower.accessWindowValue')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-[#5A6B61]">{t('borrower.yourLoanRequest')}</dt>
                    <dd className="font-mono font-semibold text-[#14221B] tabular-nums">
                      {formatINR(requestedLoan)} · {tf(preferredRepaymentSchedule)}
                    </dd>
                  </div>
                </dl>

                {/* Zero-Retention Privacy Badge */}
                <div
                  className="mt-4 flex items-start gap-3 rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/65 p-4"
                  role="note"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#14221B]">
                      {t('borrower.zeroRetentionTitle')}
                    </p>
                    <p className="text-xs leading-relaxed text-[#2A3B32]">
                      {t('borrower.zeroRetentionDesc')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive OTP Step Container */}
              <div className="rounded-b-3xl border-t border-[#EFEAE0] bg-[#FAF8F4] p-5 sm:p-7">
                {verifyingStage !== null ? (
                  <div
                    className="space-y-3 rounded-2xl border border-[#C8DDD2] bg-white p-4"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="flex items-center gap-2.5">
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-[#1B4D3E]"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[#14221B]">
                        {verificationStages[verifyingStage]}
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                      <motion.div
                        className="h-full origin-left rounded-full bg-[#1B4D3E]"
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
                              ? 'text-[#3A7D68]'
                              : active
                                ? 'font-semibold text-[#1B4D3E]'
                                : 'text-[#8C9A90]'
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
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleSendAaOtp}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-3 text-sm font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
                    >
                      <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('borrower.sendOtp', { mobile: formattedMobile })}</span>
                    </button>
                    <p className="text-center text-[11px] text-[#5A6B61]">
                      {t('borrower.otpDemoNotice')}
                    </p>
                  </div>
                ) : (
                  <motion.form
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleVerifyAaOtpSubmit}
                    className="space-y-4 rounded-2xl border border-[#E6DFD1] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <label
                          htmlFor="aa-consent-otp"
                          className="block text-xs font-bold text-[#14221B]"
                        >
                          {t('borrower.enterOtpLabel')}
                        </label>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A6B61]">
                          {t('borrower.otpSentTo', { mobile: formattedMobile })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResendAaOtp}
                        className="inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold text-[#1B4D3E] transition-colors hover:text-[#14221B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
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
                        className="w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.55em] text-[#14221B] tabular-nums placeholder:tracking-[0.45em] placeholder:text-[#8C9A90] focus:border-[#1B4D3E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#5A6B61]">
                        <span className="font-mono tabular-nums">
                          {t('borrower.otpDigitsEntered', { count: aaOtpCode.length })}
                        </span>
                        {aaResendCount > 0 && (
                          <span className="font-medium text-[#1B4D3E]">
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
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-3 text-sm font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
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
            className="mx-auto max-w-lg rounded-3xl border border-[#E2D4BC] bg-[#FFFDF9] p-6 sm:p-8"
            role="alert"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FBF2E6] text-[#B96B2B]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-semibold text-[#14221B]">
              {t('borrower.expiredTitle')}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#43554B]">
              {t('borrower.expiredDesc', { amount: formatINR(requestedLoan) })}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStepChange('consent')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('borrower.renewConsent')}</span>
              </button>
              <button
                type="button"
                onClick={() => onStepChange('request')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D8D0C1] bg-white px-4 py-2.5 text-sm font-semibold text-[#14221B] transition-colors hover:bg-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                <span>{t('borrower.editLoanRequest')}</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            STEP 4 — PERSONAL BORROWER DASHBOARD (Plain-Language Finova Design)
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
            <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold text-[#1B4D3E]">
                  {t('borrower.summaryHeader', { handle: account.aaHandle })}
                </p>
                <h1
                  className={`font-display mt-1 font-semibold tracking-tight text-[#14221B] ${isMobileFrame ? 'text-xl' : 'text-2xl sm:text-3xl'
                    }`}
                >
                  {account.businessName}
                </h1>
                <p className="mt-1 text-xs text-[#5A6B61]">
                  +91 {formattedMobile} · {account.businessType} · {account.location}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#C8DDD2] bg-[#E7F0EC]/70 px-3.5 py-1.5 text-xs text-[#1B4D3E]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('borrower.sessionActive')}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCountdown(remainingConsentSeconds)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onStepChange('request')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/50 hover:bg-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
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
              <aside className={isMobileFrame ? '' : 'lg:col-span-3 lg:sticky lg:top-20 space-y-4'}>
                <nav
                  aria-label={t('borrower.dashboardSectionsAria')}
                  className={
                    isMobileFrame
                      ? 'grid grid-cols-3 gap-1 rounded-2xl border border-[#E6DFD1] bg-[#F4EFE6] p-1'
                      : 'space-y-1 rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-2'
                  }
                >
                  {[
                    { id: 'overview' as const, label: t('borrower.tabSummary'), Icon: LayoutDashboard },
                    { id: 'signals' as const, label: t('borrower.tabHabits'), Icon: Activity },
                    { id: 'privacy' as const, label: t('borrower.tabConsent'), Icon: ShieldCheck },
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
                        className={`flex items-center gap-2 rounded-xl text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${isMobileFrame
                          ? `justify-center px-2 py-2 ${active
                            ? 'bg-white text-[#1B4D3E] shadow-xs'
                            : 'text-[#5A6B61] hover:text-[#14221B]'
                          }`
                          : `w-full px-3.5 py-2.5 text-left ${active
                            ? 'bg-[#E7F0EC] text-[#1B4D3E]'
                            : 'text-[#43554B] hover:bg-[#FAF8F4] hover:text-[#14221B]'
                          }`
                          }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-[#1B4D3E]' : 'text-[#8C9A90]'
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
                  <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 text-xs">
                    <p className="font-semibold text-[#14221B]">{t('borrower.quickActions')}</p>
                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        onClick={handleSubmitApplication}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] px-3.5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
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
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD1] bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/40"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
                        <span>{t('borrower.editLoanRequest')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('privacy');
                          setShowSubmittedConfirmation(false);
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD1] bg-white px-3.5 py-2 text-xs font-semibold text-[#43554B] transition-colors hover:text-[#14221B]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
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
                      className="rounded-3xl border border-[#C8DDD2] bg-[#FFFDF9] p-6 sm:p-8"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F0EC] text-[#1B4D3E]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <h2 className="font-display mt-4 text-2xl font-semibold tracking-tight text-[#14221B]">
                        {t('borrower.sentTitle')}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#43554B]">
                        {t('borrower.sentDesc', { business: account.businessName })}
                      </p>

                      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-4 text-xs sm:grid-cols-4">
                        <div>
                          <dt className="text-[11px] text-[#6B7C72]">{t('borrower.refId')}</dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#14221B] tabular-nums">
                            {submittedApplication.referenceCode}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#6B7C72]">{t('borrower.yourRequest')}</dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#14221B] tabular-nums">
                            {formatINR(submittedApplication.requestedLoan)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#6B7C72]">{t('borrower.suggestedLimit')}</dt>
                          <dd className="mt-0.5 font-mono font-bold text-[#1B4D3E] tabular-nums">
                            {formatINR(assessment.recommendedLoanAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-[#6B7C72]">{t('borrower.status')}</dt>
                          <dd className="mt-0.5 font-semibold text-[#1B4D3E]">
                            {translateStatus(submittedApplication.reviewStatus)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setShowSubmittedConfirmation(false)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] transition-colors hover:bg-[#153D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                          <span>{t('borrower.backToSummary')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSubmittedConfirmation(false);
                            setActiveTab('privacy');
                          }}
                          className="rounded-xl border border-[#D8D0C1] bg-white px-4 py-2.5 text-sm font-semibold text-[#14221B] transition-colors hover:bg-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                        >
                          {t('borrower.tabConsent')}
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
                      <div className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7">
                        <div
                          className={`flex gap-6 ${isMobileFrame
                            ? 'flex-col items-center text-center'
                            : 'flex-col items-start justify-between sm:flex-row sm:items-center'
                            }`}
                        >
                          <div className={isMobileFrame ? 'order-2 w-full' : 'min-w-0 flex-1'}>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-full bg-[#E7F0EC] px-3 py-1 font-semibold text-[#1B4D3E]">
                                {t('borrower.healthTag', {
                                  label: tf(getPlainReadinessLabel(assessment.readinessTier)),
                                })}
                              </span>
                              <span className="rounded-full border border-[#E6DFD1] bg-[#FAF8F4] px-3 py-1 text-[#43554B]">
                                {assessment.isCashHeavyProfile
                                  ? t('borrower.cashFirstBadge')
                                  : t('borrower.digitalVerifiedBadge')}
                              </span>
                            </div>

                            <h2 className="font-display mt-3 text-xl font-semibold tracking-tight text-[#14221B] sm:text-2xl">
                              {tf(plainInsights.headline)}
                            </h2>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#43554B] sm:text-sm">
                              {assessment.recommendedLoanAmount > 0
                                ? t('borrower.eligibleMsg', {
                                  amount: formatINR(assessment.recommendedLoanAmount),
                                  months: assessment.tenureMonths,
                                  range: assessment.indicativeInterestRange,
                                })
                                : t('borrower.deficitMsg')}
                            </p>
                          </div>

                          <div className={isMobileFrame ? 'order-1' : 'shrink-0'}>
                            <StabilityGauge
                              score={assessment.stabilityScore}
                              tier={assessment.readinessTier}
                              subtitle={tf(getPlainReadinessLabel(assessment.readinessTier))}
                            />
                          </div>
                        </div>

                        {assessment.knockOutTriggered && (
                          <div className="mt-5 rounded-2xl border border-[#E2B5AF] bg-[#FDF1EF] p-4 text-xs text-[#6B241C]">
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
                        className={`grid gap-3.5 ${isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                          }`}
                      >
                        {/* 1. Your Financial Health */}
                        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
                          <p className="text-xs font-medium text-[#5A6B61]">{t('borrower.cardHealth')}</p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#1B4D3E] tabular-nums">
                            {assessment.stabilityScore}
                            <span className="text-sm font-normal text-[#6B7C72]"> / 100</span>
                          </p>
                          <p className="mt-1 text-xs text-[#43554B]">
                            {tf(getPlainReadinessLabel(assessment.readinessTier))}
                          </p>
                        </div>

                        {/* 2. Money Coming In */}
                        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
                          <p className="text-xs font-medium text-[#5A6B61]">{t('borrower.cardMoneyIn')}</p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] tabular-nums">
                            {formatINR(assessment.effectiveSignals.avgMonthlyInflow)}
                          </p>
                          <p className="mt-1 text-xs text-[#43554B]">{t('borrower.cardMoneyInSub')}</p>
                        </div>

                        {/* 3. Money Going Out */}
                        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
                          <p className="text-xs font-medium text-[#5A6B61]">{t('borrower.cardMoneyOut')}</p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] tabular-nums">
                            {formatINR(assessment.effectiveSignals.avgMonthlyOutflow)}
                          </p>
                          <p className="mt-1 text-xs text-[#43554B]">{t('borrower.cardMoneyOutSub')}</p>
                        </div>

                        {/* 4. Money Left Each Month */}
                        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
                          <p className="text-xs font-medium text-[#5A6B61]">{t('borrower.cardMoneyLeft')}</p>
                          <p
                            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${assessment.monthlyNetSurplus > 0
                              ? 'text-[#1B4D3E]'
                              : 'text-[#A93B2F]'
                              }`}
                          >
                            {assessment.monthlyNetSurplus < 0
                              ? `-${formatINR(Math.abs(assessment.monthlyNetSurplus))}`
                              : formatINR(assessment.monthlyNetSurplus)}
                          </p>
                          <p className="mt-1 text-xs text-[#43554B]">
                            {assessment.monthlyNetSurplus > 0
                              ? t('borrower.cardMoneyLeftGood')
                              : t('borrower.cardMoneyLeftDeficit')}
                          </p>
                        </div>

                        {/* 5. Estimated Repayment */}
                        <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
                          <p className="text-xs font-medium text-[#5A6B61]">{t('borrower.cardEstRepayment')}</p>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] tabular-nums">
                            {assessment.recommendedLoanAmount === 0
                              ? '₹0'
                              : `${formatINR(assessment.estimatedMonthlyRepayment)}`}
                            <span className="text-xs font-normal text-[#6B7C72]"> {t('common.perMonth')}</span>
                          </p>
                          <p className="mt-1 font-mono text-xs text-[#43554B] tabular-nums">
                            {assessment.recommendedLoanAmount === 0
                              ? t('borrower.cardNotEligible')
                              : `${formatINR(assessment.periodicInstalment)} (${tf(assessment.repaymentSchedule)}) · ${assessment.tenureMonths}m`}
                          </p>
                        </div>

                        {/* 6. Your Loan Request */}
                        <div className="rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/45 p-4 sm:p-5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#1B4D3E]">{t('borrower.cardYourRequest')}</p>
                            <button
                              type="button"
                              onClick={() => onStepChange('request')}
                              className="text-[11px] font-semibold text-[#1B4D3E] underline underline-offset-2 hover:text-[#14221B]"
                            >
                              {t('common.edit')}
                            </button>
                          </div>
                          <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] tabular-nums">
                            {formatINR(requestedLoan)}
                          </p>
                          <p className="mt-1 font-mono text-xs text-[#1B4D3E] tabular-nums">
                            {t('borrower.cardSafeLimit', {
                              amount: formatINR(assessment.recommendedLoanAmount),
                            })}
                          </p>
                        </div>
                      </div>

                      {/* What This Means for You — Plain-Language Explanation */}
                      <section
                        aria-labelledby="what-this-means-heading"
                        className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F0EC] text-[#1B4D3E]">
                            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h3
                              id="what-this-means-heading"
                              className="font-display text-lg font-semibold text-[#14221B]"
                            >
                              {t('borrower.whatThisMeansTitle')}
                            </h3>
                            <p className="text-xs text-[#5A6B61]">
                              {t('borrower.whatThisMeansSub')}
                            </p>
                          </div>
                        </div>

                        <ul className="mt-4 space-y-3">
                          {plainInsights.points.map((point) => (
                            <li
                              key={point.label}
                              className="flex items-start gap-3 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5"
                            >
                              <span
                                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${point.tone === 'good'
                                  ? 'bg-[#1B4D3E]'
                                  : point.tone === 'care'
                                    ? 'bg-[#B96B2B]'
                                    : 'bg-[#6B7C72]'
                                  }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#14221B]">
                                  {tf(point.label)}
                                </p>
                                <p className="mt-0.5 text-xs leading-relaxed text-[#43554B]">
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
                      <div className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7">
                        <CashFlowChart assessment={assessment} simplified={true} />
                      </div>

                      {/* Primary Action Card: Submit to Partner Lender */}
                      <div className="rounded-3xl border border-[#C8DDD2] bg-[#E7F0EC]/65 p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div className="min-w-0 space-y-1">
                            <p className="text-base font-semibold text-[#14221B]">
                              {submittedApplication
                                ? t('borrower.sharedWithLender', {
                                  ref: submittedApplication.referenceCode,
                                })
                                : t('borrower.readyToShare')}
                            </p>
                            <p className="text-xs leading-relaxed text-[#2A3B32]">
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

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={handleSubmitApplication}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] px-5 py-3 text-xs font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {submittedApplication
                                  ? hasUnsyncedChanges
                                    ? t('borrower.syncUpdatedRequest')
                                    : t('borrower.viewReceipt')
                                  : t('borrower.submitAssessmentBtn')}
                              </span>
                            </button>

                            {isMobileFrame && (
                              <button
                                type="button"
                                onClick={() => setActiveTab('privacy')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8DDD2] bg-white px-4 py-3 text-xs font-semibold text-[#1B4D3E]"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('borrower.tabConsent')}</span>
                              </button>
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
                      className="space-y-6 rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7"
                    >
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-display text-xl font-semibold text-[#14221B]">
                            {t('borrower.habitsTitle')}
                          </h2>
                          <span className="text-xs font-medium text-[#1B4D3E]">
                            {account.aaSourceLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5A6B61]">
                          {t('borrower.habitsSub')}
                        </p>

                        <dl
                          className={`mt-4 grid gap-3 ${isMobileFrame ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                            }`}
                        >
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricUpiPayers')}</dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#14221B] tabular-nums">
                              {assessment.effectiveSignals.uniqueUpiPayersPerMonth}{' '}
                              {t('common.perMonth')}
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricMissedDebits')}</dt>
                            <dd
                              className={`mt-1 font-mono text-sm font-bold tabular-nums ${assessment.effectiveSignals.nachBounces6m > 2
                                ? 'text-[#A93B2F]'
                                : assessment.effectiveSignals.nachBounces6m > 0
                                  ? 'text-[#B96B2B]'
                                  : 'text-[#1B4D3E]'
                                }`}
                            >
                              {t('borrower.metricMissedCount', {
                                count: assessment.effectiveSignals.nachBounces6m,
                              })}
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricMonthlySwing')}</dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#14221B] tabular-nums">
                              {assessment.effectiveSignals.inflowOutflowCv <= 0.2
                                ? t('borrower.swingSteady')
                                : assessment.effectiveSignals.inflowOutflowCv <= 0.34
                                  ? t('borrower.swingModerate')
                                  : t('borrower.swingVariable')}{' '}
                              ({assessment.effectiveSignals.inflowOutflowCv.toFixed(2)})
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricCushion')}</dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#14221B] tabular-nums">
                              {Math.round(assessment.effectiveSignals.minToAvgBalanceRatio * 100)}%
                              min/avg
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricCashReg')}</dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#14221B] tabular-nums">
                              {assessment.effectiveSignals.cashDepositRegularity}/100
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5">
                            <dt className="text-[11px] text-[#5A6B61]">{t('borrower.metricLeftAfter')}</dt>
                            <dd className="mt-1 font-mono text-sm font-bold text-[#1B4D3E] tabular-nums">
                              {formatINR(assessment.remainingMonthlyBuffer)}/mo
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="border-t border-[#EFEAE0] pt-5">
                        <CashFlowChart assessment={assessment} simplified={true} />
                      </div>

                      <div className="border-t border-[#EFEAE0] pt-5">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-[#1B4D3E]" aria-hidden="true" />
                          <h3 className="text-sm font-semibold text-[#14221B]">
                            {t('borrower.improveTitle')}
                          </h3>
                        </div>

                        <ul className="mt-3 divide-y divide-[#EFEAE0]">
                          {assessment.borrowerImprovementSteps.map((item) => (
                            <li key={item.title} className="py-3 first:pt-0 last:pb-0">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-xs font-semibold text-[#14221B]">
                                  {tf(item.title)}
                                </span>
                                <span className="font-mono text-[11px] font-medium text-[#1B4D3E]">
                                  {tf(item.targetMetric)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-[#43554B]">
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
                      className="space-y-5 rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 sm:p-7"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-display text-xl font-semibold tracking-tight text-[#14221B]">
                            {t('borrower.privacyTitle')}
                          </h2>
                          <p className="mt-1 text-xs text-[#5A6B61]">
                            {t('borrower.privacySub')}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC] px-4 py-2 text-right">
                          <p className="text-[10px] font-semibold text-[#1B4D3E]">
                            {t('borrower.sessionExpiresIn')}
                          </p>
                          <p className="font-mono text-lg font-bold text-[#14221B] tabular-nums">
                            {formatCountdown(remainingConsentSeconds)}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-start gap-3 rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/50 p-4"
                        role="note"
                      >
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]"
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-[#14221B]">
                            {t('borrower.zeroRetentionActive')}
                          </p>
                          <p className="text-xs leading-relaxed text-[#2A3B32]">
                            {t('borrower.zeroRetentionActiveDesc')}
                          </p>
                        </div>
                      </div>

                      <dl className="divide-y divide-[#EFEAE0] rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] px-4 text-xs">
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#5A6B61]">{t('borrower.aaHandle')}</dt>
                          <dd className="font-mono font-semibold text-[#1B4D3E]">
                            {account.aaHandle}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#5A6B61]">{t('borrower.linkedAccount')}</dt>
                          <dd className="font-mono font-semibold text-[#14221B]">
                            {account.accountMask}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#5A6B61]">{t('borrower.dataRetentionLabel')}</dt>
                          <dd className="font-semibold text-[#1B4D3E]">
                            {t('borrower.dataRetentionValue')}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-3">
                          <dt className="text-[#5A6B61]">{t('borrower.partnerSyncLabel')}</dt>
                          <dd className="font-semibold text-[#14221B]">
                            {submittedApplication
                              ? t('borrower.partnerSyncSubmitted', {
                                ref: submittedApplication.referenceCode,
                              })
                              : t('borrower.partnerSyncPrivate')}
                          </dd>
                        </div>
                      </dl>

                      {/* Update Requested Loan Amount Inline */}
                      <div className="border-t border-[#EFEAE0] pt-4">
                        <h3 className="text-xs font-semibold text-[#14221B]">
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
                                  ? 'border-[#1B4D3E] bg-[#E7F0EC] text-[#1B4D3E]'
                                  : 'border-[#E6DFD1] bg-white text-[#43554B] hover:border-[#C8DDD2]'
                                  }`}
                              >
                                {formatCompactINR(amount)}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => onStepChange('request')}
                            className="ml-auto text-xs font-semibold text-[#1B4D3E] hover:text-[#14221B]"
                          >
                            {t('borrower.editFullRequest')}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD1] pt-4">
                        <p className="text-xs text-[#5A6B61]">
                          {t('borrower.revokeNote')}
                        </p>
                        <button
                          type="button"
                          onClick={onRevokeConsent}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2B5AF] bg-[#FDF1EF] px-4 py-2.5 text-xs font-semibold text-[#A93B2F] transition-all duration-150 hover:bg-[#F9E2DE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A93B2F]"
                        >
                          <ShieldOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t('borrower.revokeBtn')}</span>
                        </button>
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
