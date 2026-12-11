import {
  ArrowLeft,
  ArrowLeftRight,
  Briefcase,
  Home,
  LogOut,
  Monitor,
  Smartphone,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppRoute, ViewMode } from '../types/credit';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  route: AppRoute;
  viewMode: ViewMode;
  canGoBack: boolean;
  backLabel: string;
  isBorrowerAuthenticated: boolean;
  isLenderAuthenticated: boolean;
  queueCount: number;
  hasBorrowerSubmission: boolean;
  onGoBack: () => void;
  onGoHome: () => void;
  onSwitchRole: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  onLogout: () => void;
}

export function Header({
  route,
  viewMode,
  canGoBack,
  backLabel,
  isBorrowerAuthenticated,
  isLenderAuthenticated,
  queueCount,
  hasBorrowerSubmission,
  onGoBack,
  onGoHome,
  onSwitchRole,
  onViewModeChange,
  onLogout,
}: HeaderProps) {
  const { t } = useTranslation();

  const canLogout =
    (route === 'borrower' && isBorrowerAuthenticated) ||
    (route === 'lender' && isLenderAuthenticated);

  const translatedBackLabel = (() => {
    switch (backLabel) {
      case 'Back to Intro':
        return t('common.backToIntro');
      case 'Back to Home':
        return t('common.backToHome');
      case 'Back to Sign In':
        return t('common.backToSignIn');
      case 'Back to Loan Request':
        return t('common.backToLoanRequest');
      case 'Back to Lender':
        return t('common.backToLender');
      case 'Back to Borrower':
        return t('common.backToBorrower');
      case 'Back to Applications':
        return t('common.backToApplications');
      default:
        return t('common.back');
    }
  })();

  const activeRoleLabel =
    route === 'borrower'
      ? t('common.borrower')
      : route === 'lender'
        ? t('common.lender')
        : t('common.home');

  const switchRoleLabel =
    route === 'borrower'
      ? t('common.switchToLender', { count: queueCount })
      : route === 'lender'
        ? t('common.switchToBorrower')
        : t('common.switchRole');

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD1] bg-[#FAF8F4]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left Zone: Back Button + Brand Logo (goes to Home) + Demo Badge + Active Portal */}
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
          {canGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/40 hover:bg-[#E7F0EC]/50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              aria-label={translatedBackLabel}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
              <span className="whitespace-nowrap">{translatedBackLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="group rounded-xl py-0.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
            title={t('common.home')}
          >
            <BrandMark size="sm" />
          </button>

          <span
            className="inline-flex shrink-0 items-center rounded-full border border-[#E2D4BC] bg-[#FBF2E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F1D] whitespace-nowrap"
            role="status"
          >
            {t('common.demoBadge')}
          </span>

          <div className="hidden items-center gap-1.5 text-xs text-[#5A6B61] md:inline-flex whitespace-nowrap">
            <span aria-hidden="true" className="text-[#D0C7B7]">
              ·
            </span>
            {route === 'borrower' ? (
              <User className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
            ) : route === 'lender' ? (
              <Briefcase className="h-3.5 w-3.5 text-[#14221B]" aria-hidden="true" />
            ) : null}
            <span className="font-semibold text-[#14221B]">{activeRoleLabel}</span>
            {route === 'lender' && hasBorrowerSubmission && (
              <span className="font-mono text-[11px] font-medium text-[#1B4D3E]">
                {t('common.oneLiveSubmission')}
              </span>
            )}
          </div>
        </div>

        {/* Right Zone: Home + Switch Role + Desktop/Mobile Toggle + Logout + Language Dropdown */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {route !== 'home' && route !== 'intro' && (
            <>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#43554B] transition-colors hover:border-[#1B4D3E]/40 hover:text-[#14221B] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              >
                <Home className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                <span>{t('common.home')}</span>
              </button>

              <button
                type="button"
                onClick={onSwitchRole}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C8DDD2] bg-[#E7F0EC]/70 px-3 py-1.5 text-xs font-semibold text-[#1B4D3E] transition-colors hover:border-[#1B4D3E] hover:bg-[#E7F0EC] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{switchRoleLabel}</span>
              </button>
            </>
          )}

          {/* Desktop / Mobile (390px) Frame Toggle */}
          <div
            className="inline-flex shrink-0 items-center rounded-full border border-[#E6DFD1] bg-[#F4EFE6] p-1"
            role="group"
            aria-label={t('common.viewportLabel')}
          >
            <button
              type="button"
              onClick={() => onViewModeChange('desktop')}
              aria-pressed={viewMode === 'desktop'}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
                viewMode === 'desktop'
                  ? 'bg-white text-[#14221B] shadow-xs'
                  : 'text-[#5A6B61] hover:text-[#14221B]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('common.desktop')}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('mobile')}
              aria-pressed={viewMode === 'mobile'}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
                viewMode === 'mobile'
                  ? 'bg-white text-[#14221B] shadow-xs'
                  : 'text-[#5A6B61] hover:text-[#14221B]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('common.mobile390')}</span>
            </button>
          </div>

          {canLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#43554B] transition-colors hover:border-[#D49A93] hover:bg-[#FDF1EF] hover:text-[#A93B2F] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A93B2F]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('common.logout')}</span>
            </button>
          )}

          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
