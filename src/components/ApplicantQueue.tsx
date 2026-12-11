import { displayScore } from '../utils/mlScore';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  Sparkles,
  Store,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CreditAssessment,
  LenderQueueFilter,
  LoanApplication,
  ReadinessTier,
  UnderwriterStatus,
} from '../types/credit';
import { formatINR } from '../utils/format';

export interface EvaluatedApplication {
  application: LoanApplication;
  assessment: CreditAssessment;
}

interface ApplicantQueueProps {
  items: EvaluatedApplication[];
  activeFilter: LenderQueueFilter;
  isMobileFrame: boolean;
  onFilterChange: (filter: LenderQueueFilter) => void;
  onSelectApplication: (id: string) => void;
}

export function ApplicantQueue({
  items,
  activeFilter,
  isMobileFrame,
  onFilterChange,
  onSelectApplication,
}: ApplicantQueueProps) {
  const { t } = useTranslation();

  const filterOptions: { id: LenderQueueFilter; label: string }[] = [
    { id: 'All', label: t('lender.filterAll') },
    { id: 'Strong', label: t('lender.filterLower') },
    { id: 'Moderate', label: t('lender.filterModerate') },
    { id: 'Watchlist', label: t('lender.filterAttention') },
    { id: 'Cash-Heavy', label: t('lender.filterCashHeavy') },
  ];

  const translateStatus = (status: UnderwriterStatus): string => {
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

  const counts: Record<LenderQueueFilter, number> = {
    All: items.length,
    Strong: items.filter((i) => i.assessment.readinessTier === 'Strong').length,
    Moderate: items.filter((i) => i.assessment.readinessTier === 'Moderate').length,
    Watchlist: items.filter((i) => i.assessment.readinessTier === 'Watchlist').length,
    'Cash-Heavy': items.filter((i) => i.assessment.isCashHeavyProfile).length,
  };

  const filteredItems = items.filter(({ assessment }) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Cash-Heavy') return assessment.isCashHeavyProfile;
    return assessment.readinessTier === activeFilter;
  });

  const getStatusBadge = (status: UnderwriterStatus) => {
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
  };

  const getRiskBadge = (tier: ReadinessTier, knockOutTriggered: boolean) => {
    if (knockOutTriggered || tier === 'Watchlist') {
      return {
        label: knockOutTriggered ? t('lender.riskAttentionAlertBadge') : t('lender.riskAttentionBadge'),
        className: 'border-[#E6B8AF] bg-[#FDF1EF] text-[#A93B2F]',
        Icon: ShieldAlert,
      };
    }
    if (tier === 'Strong') {
      return {
        label: t('lender.riskLowerBadge'),
        className: 'border-[#C8DDD2] bg-[#E7F0EC] text-[#1B4D3E]',
        Icon: CheckCircle2,
      };
    }
    return {
      label: t('lender.riskModerateBadge'),
      className: 'border-[#E2D4BC] bg-[#FBF2E6] text-[#8A4F1D]',
      Icon: AlertTriangle,
    };
  };

  return (
    <section
      aria-labelledby="applications-list-heading"
      className="rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] p-5 shadow-[0_14px_40px_-28px_rgba(20,34,27,0.18)] sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-[#EFEAE0] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            id="applications-list-heading"
            className="font-display text-xl font-semibold text-[#14221B] sm:text-2xl"
          >
            {t('lender.queueTitle')}
          </h2>
          <p className="mt-1 text-sm text-[#5A6B61]">
            {t('lender.queueSub')}
          </p>
        </div>

        {/* Filter Pills */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label={t('lender.queueTitle')}
        >
          {filterOptions.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
                  isActive
                    ? 'border-[#1B4D3E] bg-[#1B4D3E] text-[#FAF8F4]'
                    : 'border-[#E6DFD1] bg-[#FAF8F4] text-[#43554B] hover:border-[#1B4D3E]/40 hover:text-[#14221B]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#EFEAE0] text-[#43554B]'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications List */}
      <div className="mt-5 space-y-3.5">
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8D0C1] bg-[#FAF8F4] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[#14221B]">
              {t('lender.noMatches')}
            </p>
            <button
              type="button"
              onClick={() => onFilterChange('All')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-4 py-1.5 text-xs font-semibold text-[#1B4D3E] hover:border-[#1B4D3E]"
            >
              {t('lender.showAll')}
            </button>
          </div>
        ) : (
          filteredItems.map(({ application, assessment }) => {
            const risk = getRiskBadge(assessment.readinessTier, assessment.knockOutTriggered);
            const RiskIcon = risk.Icon;
            const isLiveSubmission = application.source === 'borrower-consent';

            return (
              <article
                key={application.id}
                className="group rounded-2xl border border-[#E6DFD1] bg-white p-4 transition-all hover:border-[#1B4D3E]/45 hover:shadow-[0_10px_28px_-20px_rgba(20,34,27,0.22)] sm:p-5"
              >
                <div
                  className={`flex gap-4 ${
                    isMobileFrame
                      ? 'flex-col'
                      : 'flex-col lg:flex-row lg:items-center lg:justify-between'
                  }`}
                >
                  {/* Applicant Identity */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E7F0EC] text-[#1B4D3E]">
                        <Store className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#14221B]">
                            {application.businessName}
                          </h3>
                          {isLiveSubmission && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#C8DDD2] bg-[#E7F0EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4D3E]">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              {t('lender.liveSubmission')}
                            </span>
                          )}
                          {assessment.isCashHeavyProfile && (
                            <span className="inline-flex items-center rounded-full border border-[#E2D4BC] bg-[#FBF2E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F1D]">
                              {t('lender.cashHeavyShop')}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A6B61]">
                          <span>{application.businessType}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#7A8B81]" aria-hidden="true" />
                            {application.location}
                          </span>
                          <span className="font-mono text-[11px] text-[#7A8B81]">
                            {application.referenceCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Risk & Application Status Row */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${risk.className}`}
                      >
                        <RiskIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{risk.label}</span>
                        <span className="font-mono text-[11px] opacity-85">
                          ({displayScore(assessment)}/900)
                        </span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusBadge(
                          application.reviewStatus
                        )}`}
                      >
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{translateStatus(application.reviewStatus)}</span>
                      </span>
                    </div>
                  </div>

                  {/* Financial Snapshot + Prominent Action */}
                  <div
                    className={`flex flex-wrap items-center gap-4 border-[#EFEAE0] ${
                      isMobileFrame
                        ? 'justify-between border-t pt-3.5'
                        : 'border-t pt-3.5 lg:border-t-0 lg:pt-0 lg:pl-4'
                    }`}
                  >
                    <div className="grid grid-cols-2 gap-4 sm:gap-6">
                      <div>
                        <p className="text-xs font-medium text-[#5A6B61]">{t('lender.requestedLoan')}</p>
                        <p className="mt-0.5 font-mono text-base font-bold text-[#14221B]">
                          {formatINR(application.requestedLoan)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#5A6B61]">{t('lender.estSafeLimit')}</p>
                        <p className="mt-0.5 font-mono text-base font-bold text-[#1B4D3E]">
                          {formatINR(assessment.recommendedLoanAmount)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectApplication(application.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] shadow-xs transition-all hover:bg-[#143B2F] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2"
                    >
                      <span>{t('lender.viewDetails')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
