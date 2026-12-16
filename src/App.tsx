import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { withdrawalCopy } from './withdrawalCopy';
import { requestHistoryCopy } from './requestHistoryCopy';
import { BorrowerPortal } from './components/BorrowerPortal';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { IntroScreen } from './components/IntroScreen';
import { LoanOffers } from './components/LoanOffers';
import { LenderPortal } from './components/LenderPortal';
import { LiveWaveCanvas } from './components/LiveWaveCanvas';
import { ToastContainer } from './components/ToastContainer';
import { ChatWidget } from './components/ChatWidget';
import {
  createSyntheticBorrowerAccount,
  INITIAL_LENDER_QUEUE,
} from './data/msmeProfiles';
import { useAppNavigation } from './hooks/useAppNavigation';
import {
  BorrowerAccountProfile,
  BorrowerStep,
  LoanApplication,
  RepaymentSchedule,
  ToastItem,
  ToastVariant,
  UnderwriterStatus,
  ViewMode,
} from './types/credit';
import { formatINR } from './utils/format';

function formatCurrentTime(): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());
}

function normalizeMobile(mobile?: string): string {
  return (mobile ?? '').replace(/\D/g, '');
}

export default function App() {
  const { t, i18n } = useTranslation();
  const copy = withdrawalCopy(i18n.language);
  const historyCopy = requestHistoryCopy(i18n.language);
  const queueRevision = useRef(0);
  type RequestSummary = Pick<LoanApplication, 'id' | 'referenceCode' | 'requestedLoan'>;
  const [history, setHistory] = useState<RequestSummary[] | null>(null);
  const [newRequest, setNewRequest] = useState(false);
  const submitting = useRef(false);
  const withdrawing = useRef(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');

  // Centralized navigation & browser history synchronization
  const {
    location,
    canGoBack,
    backLabel,
    navigate,
    goBack,
  } = useAppNavigation(INITIAL_LENDER_QUEUE[0].id);

  // Declare route before any effect or dependency array reads it.
  const route = location.route;

  // Borrower multi-step isolated state (preserved across Back navigation & role switches)
  const [borrowerAccount, setBorrowerAccount] = useState<BorrowerAccountProfile | null>(null);
  const [requestedLoan, setRequestedLoan] = useState<number>(100000);
  const [preferredRepaymentSchedule, setPreferredRepaymentSchedule] =
    useState<RepaymentSchedule>('Weekly');
  const [consentGrantedAtMs, setConsentGrantedAtMs] = useState<number | null>(null);

  // Lender multi-screen state
  const [lenderPartnerId, setLenderPartnerId] = useState<string>('');
  const [isLenderAuthenticated, setIsLenderAuthenticated] = useState<boolean>(false);
  const [applications, setApplications] = useState<LoanApplication[]>(
    INITIAL_LENDER_QUEUE
  );

  const [rejections, setRejections] = useState<{ partnerId: string; ids: string[] } | null>(null);
  const lenderApplications = useMemo(() => {
    if (!lenderPartnerId) return applications;
    if (rejections?.partnerId !== lenderPartnerId) return [];
    const hidden = new Set(rejections.ids);
    return applications.filter((item) => !hidden.has(item.id));
  }, [applications, lenderPartnerId, rejections]);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastVariant = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const fetchApplications = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const revision = queueRevision.current;
        const query = lenderPartnerId ? '?partnerId=' + encodeURIComponent(lenderPartnerId) : '';
        const response = await fetch('/api/applications' + query, { signal });
        if (!response.ok) return;
        const data = (await response.json()) as {
          applications?: LoanApplication[];
          rejectedIds?: string[];
        };
        if (revision !== queueRevision.current || signal?.aborted || !Array.isArray(data.applications)) {
          return;
        }

        setApplications(data.applications);
        setRejections({ partnerId: lenderPartnerId, ids: data.rejectedIds ?? [] });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Failed to load applications from server:', err);
        }
      }
    },
    [lenderPartnerId]
  );

  // Load persisted applications on initial mount
  useEffect(() => {
    const controller = new AbortController();
    void fetchApplications(controller.signal);
    return () => controller.abort();
  }, [fetchApplications]);

  // Refresh lender queue immediately when entering Lender Portal and every 5 seconds
  useEffect(() => {
    if (route !== 'lender' && route !== 'borrower') return;

    const controller = new AbortController();
    void fetchApplications(controller.signal);

    const intervalId = window.setInterval(() => {
      void fetchApplications(controller.signal);
    }, 5000);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [route, fetchApplications]);

  const isBorrowerAuthenticated = borrowerAccount !== null;

  // Protected route guards: never display unauthorized borrower/lender content on Back/Forward
  const effectiveBorrowerStep: BorrowerStep = !isBorrowerAuthenticated
    ? 'login'
    : location.borrowerStep;

  const effectiveLenderStep = !isLenderAuthenticated ? 'login' : location.lenderStep;

  const submittedBorrowerApp = useMemo(() => {
    if (!borrowerAccount || newRequest) return null;
    const targetMobile = normalizeMobile(borrowerAccount.mobileNumber);
    return (
      applications.find(
        (app) =>
          app.source === 'borrower-consent' &&
          normalizeMobile(app.mobileNumber) === targetMobile
      ) ?? null
    );
  }, [applications, borrowerAccount, newRequest]);

  const hasUnsyncedChanges = Boolean(
    submittedBorrowerApp &&
    borrowerAccount &&
    (submittedBorrowerApp.requestedLoan !== requestedLoan ||
      submittedBorrowerApp.preferredRepaymentSchedule !== preferredRepaymentSchedule ||
      submittedBorrowerApp.businessName !== borrowerAccount.businessName ||
      submittedBorrowerApp.aaHandle !== borrowerAccount.aaHandle)
  );

  // Navigation handlers
  const handleEnterHomeFromIntro = () => {
    navigate({ route: 'home' });
  };

  const handleBackToIntro = () => {
    if (canGoBack) {
      goBack();
    } else {
      navigate({ route: 'intro' });
    }
  };

  const handleGoHome = () => {
    navigate({ route: 'home' });
  };

  const handleOpenBorrowerPortal = () => {
    if (!isBorrowerAuthenticated) {
      navigate({ route: 'borrower', borrowerStep: 'login' });
    } else if (consentGrantedAtMs !== null) {
      navigate({ route: 'borrower', borrowerStep: 'dashboard' });
    } else {
      navigate({ route: 'borrower', borrowerStep: location.borrowerStep });
    }
  };

  const handleOpenLenderPortal = () => {
    if (!isLenderAuthenticated) {
      navigate({ route: 'lender', lenderStep: 'login' });
    } else {
      navigate({
        route: 'lender',
        lenderStep: location.lenderStep === 'login' ? 'queue' : location.lenderStep,
      });
    }
  };

  const handleSwitchRole = () => {
    if (location.route === 'borrower') {
      const targetStep = !isLenderAuthenticated
        ? 'login'
        : location.lenderStep === 'login'
          ? 'queue'
          : location.lenderStep;
      navigate({ route: 'lender', lenderStep: targetStep });
      pushToast(t('toasts.switchedLenderTitle'), t('toasts.switchedLenderDesc'), 'info');
    } else {
      const targetStep: BorrowerStep = !isBorrowerAuthenticated
        ? 'login'
        : consentGrantedAtMs !== null
          ? 'dashboard'
          : location.borrowerStep;
      navigate({ route: 'borrower', borrowerStep: targetStep });
      pushToast(t('toasts.switchedBorrowerTitle'), t('toasts.switchedBorrowerDesc'), 'info');
    }
  };

  const handleLogout = () => {
    if (location.route === 'borrower') {
      setHistory(null);
      setNewRequest(false);
      setBorrowerAccount(null);
      setConsentGrantedAtMs(null);
      navigate({ route: 'home', borrowerStep: 'login' }, { replace: true });
      pushToast(t('toasts.loggedOutTitle'), t('toasts.loggedOutBorrower'), 'info');
    } else if (location.route === 'lender') {
      setIsLenderAuthenticated(false);
      queueRevision.current++;
      setRejections(null);
      setLenderPartnerId('');
      navigate({ route: 'home', lenderStep: 'login' }, { replace: true });
      pushToast(t('toasts.loggedOutTitle'), t('toasts.loggedOutLender'), 'info');
    }
  };

  // Borrower flow handlers
  const handleBorrowerStepChange = (step: BorrowerStep) => {
    if (!isBorrowerAuthenticated && step !== 'login') {
      navigate({ route: 'borrower', borrowerStep: 'login' });
      return;
    }
    navigate({ route: 'borrower', borrowerStep: step });
  };

  const handleCreateBorrowerAccount = (businessName: string, mobileNumber: string) => {
    setHistory(null);
    setNewRequest(false);
    const previousMobile = borrowerAccount?.mobileNumber;
    const nextAccount = createSyntheticBorrowerAccount(businessName, mobileNumber);
    setBorrowerAccount(nextAccount);

    // If switching to a different mobile number, require fresh RBI AA consent
    if (previousMobile && previousMobile !== nextAccount.mobileNumber) {
      setConsentGrantedAtMs(null);
    }

    navigate({ route: 'borrower', borrowerStep: 'request' });
    pushToast(
      t('toasts.accountReadyTitle'),
      t('toasts.accountReadyDesc', {
        name: nextAccount.businessName,
        handle: nextAccount.aaHandle,
      }),
      'success'
    );
  };

  const handleNotifyAaOtpSent = (formattedMobile: string, isResend: boolean) => {
    pushToast(
      isResend ? t('toasts.otpResentTitle') : t('toasts.otpSentTitle'),
      t('toasts.otpDesc', { mobile: formattedMobile }),
      'info'
    );
  };

  const handleConsentApproved = () => {
    setConsentGrantedAtMs(Date.now());
    navigate({ route: 'borrower', borrowerStep: 'dashboard' });
    pushToast(
      t('toasts.consentGrantedTitle'),
      t('toasts.consentGrantedDesc'),
      'success'
    );
  };

  const handleSubmitToPartnerLender = async () => {
    if (!borrowerAccount || submitting.current || withdrawing.current) return;
    submitting.current = true;
    const timestamp = `Today, ${formatCurrentTime()}`;
    const refCode = `AA-${normalizeMobile(borrowerAccount.mobileNumber).slice(-4)}`;

    // Submit to the server first: it determines the real application ID.
    // Do not show a success message for a failed or unsaved request.
    const payload = {
      applicationId: submittedBorrowerApp?.id ?? null,
      referenceCode: refCode,
      profileId: 'borrower-personal' as const,
      businessName: borrowerAccount.businessName,
      businessType: borrowerAccount.businessType,
      accountMask: borrowerAccount.accountMask,
      aaHandle: borrowerAccount.aaHandle,
      mobileNumber: borrowerAccount.mobileNumber,
      location: borrowerAccount.location,
      sectorNote: borrowerAccount.sectorNote,
      aaSourceLabel: borrowerAccount.aaSourceLabel,
      source: 'borrower-consent' as const,
      consentGrantedAt: timestamp,
      requestedLoan,
      preferredRepaymentSchedule,
      signals: { ...borrowerAccount.signals },
    };

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = (await response.json()) as {
        application: LoanApplication;
        isUpdate: boolean;
      };
      const savedApp = data.application;

      queueRevision.current++;
      setNewRequest(false);
      setApplications((prev) => [savedApp, ...prev.filter((app) => app.id !== savedApp.id)]);
      navigate({ selectedApplicationId: savedApp.id }, { replace: true });

      pushToast(
        data.isUpdate ? 'Application Updated' : 'Application Submitted',
        `${savedApp.businessName} (${savedApp.referenceCode} · ${formatINR(savedApp.requestedLoan)}) pushed to Partner Lender Queue.`,
        'success'
      );
    } catch (err) {
      console.error('Failed to submit application:', err);
      pushToast(
        'Submission Failed',
        'Could not reach the server to save your application. Please try again.',
        'warning'
      );
    } finally {
      submitting.current = false;
    }
  };

  const withdrawRequest = async (showHistory = false) => {
    if (!submittedBorrowerApp || withdrawing.current || submitting.current) return false;
    const id = submittedBorrowerApp.id;
    withdrawing.current = true;
    setIsWithdrawing(true);
    try {
      const response = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (response.status === 403) {
        pushToast(copy.denied, undefined, 'warning');
        return false;
      }
      const result = await response.json();
      const alreadyDeleted =
        response.status === 404 && result.error === 'Application not found.';
      if (!(response.ok && result.deleted === true) && !alreadyDeleted) {
        throw new Error(String(response.status));
      }
      queueRevision.current++;
      setApplications((previous) => previous.filter((application) => application.id !== id));
      if (showHistory) {
        setHistory(Array.isArray(result.remaining) ? result.remaining : null);
        setBorrowerAccount(null);
        setConsentGrantedAtMs(null);
        setRequestedLoan(100000);
        setPreferredRepaymentSchedule('Weekly');
        setNewRequest(false);
        navigate({ route: 'borrower', borrowerStep: 'login' }, { replace: true });
      }
      return true;
    } catch {
      pushToast(copy.failed, undefined, 'warning');
      return false;
    } finally {
      withdrawing.current = false;
      setIsWithdrawing(false);
    }
  };

  const handleWithdrawRequest = async () => {
    if (window.confirm(copy.confirm) && (await withdrawRequest(true))) {
      pushToast(copy.done);
    }
  };

  const handleRevokeConsent = async () => {
    const revokedAppId = submittedBorrowerApp?.id;
    if (revokedAppId && (!window.confirm(copy.confirm) || !(await withdrawRequest()))) return;
    setConsentGrantedAtMs(null);

    const nextApplicationId = applications.find((app) => app.id !== revokedAppId)?.id;
    navigate(
      {
        route: 'borrower',
        borrowerStep: 'consent',
        ...(revokedAppId && location.selectedApplicationId === revokedAppId && nextApplicationId
          ? { selectedApplicationId: nextApplicationId }
          : {}),
      },
      { replace: true }
    );

    pushToast(
      t('toasts.consentRevokedTitle'),
      t('toasts.consentRevokedDesc'),
      'warning'
    );
  };

  // Lender flow handlers
  const handleLenderAuthenticated = (partnerId: string) => {
    setLenderPartnerId(partnerId);
    setIsLenderAuthenticated(true);
    navigate({ route: 'lender', lenderStep: 'queue' });
    pushToast(
      t('toasts.lenderSignedInTitle'),
      t('toasts.lenderSignedInDesc', { partnerId }),
      'success'
    );
  };

  const handleOpenApplication = (appId: string) => {
    navigate({
      route: 'lender',
      lenderStep: 'workspace',
      selectedApplicationId: appId,
    });
  };

  const handleBackToQueue = () => {
    navigate({ route: 'lender', lenderStep: 'queue' });
  };

  const handleReject = async (appId: string) => {
    const response = await fetch(`/api/applications/${encodeURIComponent(appId)}/rejection`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: lenderPartnerId }),
    });
    if (!response.ok) throw new Error('Could not save rejection');
    queueRevision.current++;
    setRejections((previous) =>
      previous?.partnerId === lenderPartnerId
        ? { ...previous, ids: [...previous.ids, appId] }
        : previous
    );
  };

  const handleReviewStatusChange = async (appId: string, status: UnderwriterStatus) => {
    const target = applications.find((a) => a.id === appId);

    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, reviewStatus: status } : app))
    );
    // Confirm success only after the backend saves the decision.
    try {
      const response = await fetch(`/api/applications/${encodeURIComponent(appId)}/decision`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId: lenderPartnerId,
          status,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = (await response.json()) as { application: LoanApplication };
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? data.application : app))
      );

      pushToast(
        'Decision Saved',
        `${target ? target.businessName : 'Applicant'} updated to "${status}".`,
        status === 'Watchlist Hold' ? 'warning' : 'success'
      );
    } catch (err) {
      console.error('Failed to save lender decision:', err);
      if (target) {
        setApplications((previous) =>
          previous.map((app) =>
            app.id === appId && app.reviewStatus === status
              ? { ...app, reviewStatus: target.reviewStatus }
              : app
          )
        );
      }
      void fetchApplications();
      pushToast(
        'Decision Not Saved',
        'Could not update the decision on the server. Please try again.',
        'warning'
      );
    }
  };

  // Select a valid queue record even if data is reloaded from the server.
  const selectedApplicationId = lenderApplications.some(
    (app) => app.id === location.selectedApplicationId
  )
    ? location.selectedApplicationId
    : lenderApplications[0]?.id ?? location.selectedApplicationId;

  const isMobileFrame = viewMode === 'mobile';

  const portalScreens = (
    <AnimatePresence mode="wait">
      {route === 'home' && (
        <motion.div
          key="screen-home"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          <HomeScreen
            isMobileFrame={isMobileFrame}
            isBorrowerAuthenticated={isBorrowerAuthenticated}
            isLenderAuthenticated={isLenderAuthenticated}
            queueCount={lenderApplications.length}
            hasBorrowerSubmission={submittedBorrowerApp !== null}
            onBackToIntro={handleBackToIntro}
            onSelectBorrower={handleOpenBorrowerPortal}
            onSelectLender={handleOpenLenderPortal}
          />
        </motion.div>
      )}

      {route === 'borrower' && (
        <motion.div
          key={`screen-borrower-${effectiveBorrowerStep}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="easylend-portal-theme"
        >
          {effectiveBorrowerStep === 'login' && history !== null && (
            <section className="mx-auto my-4 max-w-xl rounded-2xl border border-[#8B5CF6]/40 bg-[#E8DCC4] p-4 text-[#1F3D2B] shadow-lg">
              <h2 className="font-semibold text-[#1F3D2B]">{historyCopy.history}</h2>
              {history.length ? (
                <ul className="mt-2 space-y-1 text-sm text-[#274834]">
                  {history.map((item) => (
                    <li key={item.id} className="font-mono">
                      {item.referenceCode} · {formatINR(item.requestedLoan)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-[#3B5B47]">{historyCopy.empty}</p>
              )}
            </section>
          )}
          {effectiveBorrowerStep === 'dashboard' && borrowerAccount && (
            <LoanOffers
              applications={applications.filter(a => a.source === 'borrower-consent' &&
                normalizeMobile(a.mobileNumber) === normalizeMobile(borrowerAccount.mobileNumber))}
              onChanged={() => void fetchApplications()}
            />
          )}
          <BorrowerPortal
            step={effectiveBorrowerStep}
            account={borrowerAccount}
            requestedLoan={requestedLoan}
            preferredRepaymentSchedule={preferredRepaymentSchedule}
            consentGrantedAtMs={consentGrantedAtMs}
            submittedApplication={submittedBorrowerApp}
            hasUnsyncedChanges={hasUnsyncedChanges}
            isMobileFrame={isMobileFrame}
            onStepChange={handleBorrowerStepChange}
            onCreateBorrowerAccount={handleCreateBorrowerAccount}
            onRequestedLoanChange={setRequestedLoan}
            onPreferredScheduleChange={setPreferredRepaymentSchedule}
            onNotifyAaOtpSent={handleNotifyAaOtpSent}
            onConsentApproved={handleConsentApproved}
            onSubmitToPartnerLender={handleSubmitToPartnerLender}
            onStartNewRequest={() => {
              if (submitting.current || withdrawing.current) return;
              setNewRequest(true);
              setConsentGrantedAtMs(null);
              setRequestedLoan(100000);
              setPreferredRepaymentSchedule('Weekly');
              navigate({ route: 'borrower', borrowerStep: 'request' });
            }}
            onWithdrawRequest={handleWithdrawRequest}
            isWithdrawing={isWithdrawing}
            onRevokeConsent={handleRevokeConsent}
          />
        </motion.div>
      )}

      {route === 'lender' && (
        <motion.div
          key={`screen-lender-${effectiveLenderStep}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="easylend-portal-theme"
        >
          <LenderPortal
            step={effectiveLenderStep}
            partnerId={lenderPartnerId}
            applications={lenderApplications}
            onReject={handleReject}
            selectedApplicationId={selectedApplicationId}
            isMobileFrame={isMobileFrame}
            onAuthenticated={handleLenderAuthenticated}
            onOpenApplication={handleOpenApplication}
            onBackToQueue={handleBackToQueue}
            onReviewStatusChange={handleReviewStatusChange}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Full-screen Desktop Front Page (easylend live hero)
  if (route === 'intro' && !isMobileFrame) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#1F3D2B] text-[#E8DCC4]">
          <AnimatePresence mode="wait">
            <motion.div
              key="screen-intro-desktop"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -36 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              <IntroScreen
                isMobileFrame={false}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onExplore={handleEnterHomeFromIntro}
              />
            </motion.div>
          </AnimatePresence>
          <ToastContainer toasts={toasts} isMobileFrame={false} onDismiss={dismissToast} />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#1F3D2B] text-[#E8DCC4]">
        {/* Site-wide ambient live waves, dot grid & electric purple glow orbs */}
        <LiveWaveCanvas variant="ambient" />

        {route !== 'intro' && (
          <Header
            route={route}
            viewMode={viewMode}
            canGoBack={canGoBack}
            backLabel={backLabel}
            isBorrowerAuthenticated={isBorrowerAuthenticated}
            isLenderAuthenticated={isLenderAuthenticated}
            queueCount={lenderApplications.length}
            hasBorrowerSubmission={submittedBorrowerApp !== null}
            onGoBack={goBack}
            onGoHome={handleGoHome}
            onSwitchRole={handleSwitchRole}
            onViewModeChange={setViewMode}
            onLogout={handleLogout}
          />
        )}

        <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {isMobileFrame ? (
            <div className="mx-auto flex flex-col items-center">
              <div className="mb-3 flex items-center gap-2 text-xs text-[#E8DCC4]/80">
                <span>
                  {route === 'intro'
                    ? t('common.mobileFrameIntro')
                    : route === 'home'
                      ? t('common.mobileFrameHome')
                      : route === 'borrower'
                        ? t('common.mobileFrameBorrower')
                        : t('common.mobileFrameLender')}{' '}
                  · {t('common.mobileFrameSuffix')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#C4B5FD]">
                  {t('common.viewport390')}
                </span>
              </div>

              <div className="relative w-full max-w-[390px] overflow-hidden rounded-[2rem] border-[6px] border-[#14291D] bg-[#1F3D2B] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(139,92,246,0.3)]">
                <div
                  className="flex items-center justify-center border-b border-[#E8DCC4]/15 bg-[#14291D] py-2"
                  aria-hidden="true"
                >
                  <div className="h-1.5 w-16 rounded-full bg-[#E8DCC4]/30" />
                </div>

                {route === 'intro' ? (
                  <IntroScreen
                    isMobileFrame={true}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    onExplore={handleEnterHomeFromIntro}
                  />
                ) : (
                  <div className="h-[760px] overflow-y-auto bg-[#1F3D2B] p-3.5">
                    {portalScreens}
                  </div>
                )}

                <ToastContainer
                  toasts={toasts}
                  isMobileFrame={true}
                  onDismiss={dismissToast}
                />
              </div>
            </div>
          ) : (
            portalScreens
          )}
        </main>

        {!isMobileFrame && (
          <ToastContainer toasts={toasts} isMobileFrame={false} onDismiss={dismissToast} />
        )}

        <ChatWidget />
      </div>
    </MotionConfig>
  );
}
