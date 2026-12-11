import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  LenderQueueFilter,
  LenderStep,
  LoanApplication,
  StressTestScenario,
  UnderwriterStatus,
} from '../types/credit';
import {
  DEFAULT_STRESS_SCENARIO,
  evaluateMSMECredit,
} from '../utils/creditModel';
import { useMLAssessment, useMLAssessments } from '../utils/mlScore';
import { ApplicantQueue, EvaluatedApplication } from './ApplicantQueue';
import { LenderEvaluator } from './LenderEvaluator';

interface LenderPortalProps {
  step: LenderStep;
  partnerId: string;
  applications: LoanApplication[];
  selectedApplicationId: string;
  isMobileFrame: boolean;
  onAuthenticated: (partnerId: string) => void;
  onOpenApplication: (id: string) => void;
  onBackToQueue: () => void;
  onReject: (appId: string) => Promise<void>;
  onReviewStatusChange: (appId: string, status: UnderwriterStatus) => void;
}

const PRESET_PARTNER_IDS = ['PRAVAH-NBFC-04', 'KAVACH-MICRO-12'];

export function LenderPortal({
  step,
  partnerId,
  applications,
  selectedApplicationId,
  isMobileFrame,
  onAuthenticated,
  onOpenApplication,
  onBackToQueue,
  onReject,
  onReviewStatusChange,
}: LenderPortalProps) {
  const { t } = useTranslation();
  const [partnerInput, setPartnerInput] = useState(partnerId || 'PRAVAH-NBFC-04');
  const [accessPin, setAccessPin] = useState('482910');
  const [loginError, setLoginError] = useState('');
  const [activeFilter, setActiveFilter] = useState<LenderQueueFilter>('All');
  const [stressByAppId, setStressByAppId] = useState<Record<string, StressTestScenario>>({});

  const baseItems = useMemo(
    () =>
      applications.map((app) => ({
        application: app,
        assessment: evaluateMSMECredit(app.signals, app.requestedLoan),
        requestedLoan: app.requestedLoan,
      })),
    [applications]
  );

  // ML score from /api/score, overlaid on the existing assessment (falls back to it if the server is down)
  const { assessments: mlAssessments } = useMLAssessments(baseItems);

  const evaluatedItems: EvaluatedApplication[] = useMemo(
    () =>
      baseItems.map((b, i) => ({
        application: b.application,
        assessment: mlAssessments[i] ?? b.assessment,
      })),
    [baseItems, mlAssessments]
  );

  const selectedItem =
    evaluatedItems.find((item) => item.application.id === selectedApplicationId) ??
    evaluatedItems[0] ??
    null;

  const activeStressScenario = selectedItem
    ? stressByAppId[selectedItem.application.id] ?? DEFAULT_STRESS_SCENARIO
    : DEFAULT_STRESS_SCENARIO;

  const selectedApp = selectedItem?.application ?? null;
  const stressedBase = useMemo(() => {
    if (!selectedApp) return null;
    return evaluateMSMECredit(selectedApp.signals, selectedApp.requestedLoan, activeStressScenario);
  }, [selectedApp, activeStressScenario]);

  const { assessment: stressedAssessment } = useMLAssessment(
    stressedBase,
    selectedApp?.requestedLoan ?? 0
  );

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = partnerInput.trim().toUpperCase();
    if (cleaned.length < 4) {
      setLoginError(t('lender.errPartnerId'));
      return;
    }
    if (accessPin.trim().length < 4) {
      setLoginError(t('lender.errPasskey'));
      return;
    }
    setLoginError('');
    onAuthenticated(cleaned);
  };

  // STEP 1: LENDER LOGIN
  if (step === 'login') {
    return (
      <div className="mx-auto max-w-[960px] py-4 sm:py-8">
        <div
          className={`grid gap-6 rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-6 shadow-[0_18px_48px_-30px_rgba(20,34,27,0.22)] sm:p-8 ${
            isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12 md:gap-8'
          }`}
        >
          {/* Left Intro Column */}
          <div className={`space-y-4 ${isMobileFrame ? '' : 'md:col-span-5'}`}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8DDD2] bg-[#E7F0EC] px-3 py-1 text-xs font-semibold text-[#1B4D3E]">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              {t('lender.workspaceBadge')}
            </span>

            <h1 className="font-display text-2xl font-semibold leading-tight text-[#14221B] sm:text-3xl">
              {t('lender.loginHeading')}
            </h1>
            <p className="text-sm leading-relaxed text-[#43554B]">
              {t('lender.loginDesc')}
            </p>

            <div className="space-y-2.5 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 text-xs text-[#43554B]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                <span>{t('lender.loginBullet1')}</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                <span>{t('lender.loginBullet2')}</span>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                <span>{t('lender.loginBullet3')}</span>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <form
            onSubmit={handleLoginSubmit}
            className={`space-y-5 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-5 sm:p-6 ${
              isMobileFrame ? '' : 'md:col-span-7'
            }`}
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14221B]">
                {t('lender.signInTitle')}
              </h2>
              <p className="mt-1 text-xs text-[#5A6B61]">
                {t('lender.signInSub')}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lender-partner-id"
                className="block text-xs font-semibold text-[#14221B]"
              >
                {t('lender.partnerIdLabel')}
              </label>
              <input
                id="lender-partner-id"
                type="text"
                value={partnerInput}
                onChange={(e) => setPartnerInput(e.target.value)}
                placeholder="e.g. PRAVAH-NBFC-04"
                className="w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 font-mono text-sm font-medium text-[#14221B] placeholder:text-[#8E9B92] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {PRESET_PARTNER_IDS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPartnerInput(preset)}
                    className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      partnerInput.trim().toUpperCase() === preset
                        ? 'border-[#1B4D3E] bg-[#E7F0EC] text-[#1B4D3E]'
                        : 'border-[#E6DFD1] bg-white text-[#5A6B61] hover:border-[#1B4D3E]/40'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lender-passkey"
                className="block text-xs font-semibold text-[#14221B]"
              >
                {t('lender.passkeyLabel')}
              </label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8B81]"
                  aria-hidden="true"
                />
                <input
                  id="lender-passkey"
                  type="password"
                  value={accessPin}
                  onChange={(e) => setAccessPin(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D0C1] bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm text-[#14221B] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                />
              </div>
            </div>

            {loginError && (
              <p
                role="alert"
                className="rounded-xl border border-[#E6B8AF] bg-[#FDF1EF] px-3.5 py-2 text-xs font-medium text-[#A93B2F]"
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4D3E] px-6 py-3 text-sm font-semibold text-[#FAF8F4] shadow-xs transition-all hover:bg-[#143B2F] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
            >
              <span>{t('lender.enterDashboard')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // STEP 3: APPLICANT DETAILS WORKSPACE
  if (step === 'workspace' && selectedItem && stressedAssessment) {
    return (
      <div className="mx-auto max-w-[1240px] space-y-5 py-2 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToQueue}
            className="inline-flex items-center gap-2 rounded-full border border-[#D8D0C1] bg-white px-4 py-2 text-xs font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/40 hover:bg-[#E7F0EC]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
            <span>{t('common.backToApplications')}</span>
          </button>

          <span className="font-mono text-xs text-[#5A6B61]">
            {t('lender.partnerLabel')}{' '}
            <strong className="text-[#14221B]">{partnerId || 'PRAVAH-NBFC-04'}</strong>
          </span>
        </div>

        <LenderEvaluator
          application={selectedItem.application}
          baselineAssessment={selectedItem.assessment}
          activeAssessment={stressedAssessment}
          stressScenario={activeStressScenario}
          isMobileFrame={isMobileFrame}
          onStressScenarioChange={(scenario) =>
            setStressByAppId((prev) => ({
              ...prev,
              [selectedItem.application.id]: scenario,
            }))
          }
          onReject={onReject}
          onRejected={onBackToQueue}
          onReviewStatusChange={onReviewStatusChange}
        />
      </div>
    );
  }

  // STEP 2: APPLICATIONS QUEUE & 4-CARD OVERVIEW
  const totalCount = evaluatedItems.length;
  const waitingCount = evaluatedItems.filter(
    (item) => item.application.reviewStatus === 'Pending Review'
  ).length;
  const lowerRiskCount = evaluatedItems.filter(
    (item) =>
      item.assessment.readinessTier === 'Strong' && !item.assessment.knockOutTriggered
  ).length;
  const attentionCount = evaluatedItems.filter(
    (item) =>
      item.assessment.readinessTier === 'Watchlist' || item.assessment.knockOutTriggered
  ).length;

  return (
    <div className="mx-auto max-w-[1240px] space-y-6 py-2 sm:py-4">
      {/* Top Lender Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4D3E]">
            {t('lender.overviewEyebrow', { partnerId: partnerId || 'PRAVAH-NBFC-04' })}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#14221B] sm:text-3xl">
            {t('lender.deskTitle')}
          </h1>
        </div>
        <p className="text-xs text-[#5A6B61]">
          {t('lender.deskSub')}
        </p>
      </div>

      {/* 4 Clean Overview Summary Cards */}
      <section aria-label={t('lender.deskTitle')}>
        <div
          className={`grid gap-4 ${
            isMobileFrame ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
          }`}
        >
          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[#5A6B61]">
              <span className="text-xs font-semibold">{t('lender.kpiTotal')}</span>
              <FileText className="h-4 w-4 text-[#1B4D3E]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] sm:text-3xl">
              {totalCount}
            </p>
            <p className="mt-1 text-xs text-[#5A6B61]">{t('lender.kpiTotalSub')}</p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[#5A6B61]">
              <span className="text-xs font-semibold">{t('lender.kpiWaiting')}</span>
              <Clock className="h-4 w-4 text-[#8A4F1D]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#14221B] sm:text-3xl">
              {waitingCount}
            </p>
            <p className="mt-1 text-xs text-[#5A6B61]">{t('lender.kpiWaitingSub')}</p>
          </div>

          <div className="rounded-2xl border border-[#C8DDD2] bg-[#E7F0EC]/55 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[#1B4D3E]">
              <span className="text-xs font-semibold">{t('lender.kpiLowerRisk')}</span>
              <ShieldCheck className="h-4 w-4 text-[#1B4D3E]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#1B4D3E] sm:text-3xl">
              {lowerRiskCount}
            </p>
            <p className="mt-1 text-xs text-[#2A3B32]">{t('lender.kpiLowerRiskSub')}</p>
          </div>

          <div className="rounded-2xl border border-[#E6B8AF] bg-[#FDF1EF]/65 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[#A93B2F]">
              <span className="text-xs font-semibold">{t('lender.kpiAttention')}</span>
              <ShieldAlert className="h-4 w-4 text-[#A93B2F]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#A93B2F] sm:text-3xl">
              {attentionCount}
            </p>
            <p className="mt-1 text-xs text-[#7D2B22]">{t('lender.kpiAttentionSub')}</p>
          </div>
        </div>
      </section>

      {/* Applications List */}
      <ApplicantQueue
        items={evaluatedItems}
        activeFilter={activeFilter}
        isMobileFrame={isMobileFrame}
        onFilterChange={setActiveFilter}
        onSelectApplication={onOpenApplication}
      />
    </div>
  );
}
