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
import type { AppRoute, ViewMode } from '../types/credit';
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
      case 'Back to Intro': return t('common.backToIntro');
      case 'Back to Home': return t('common.backToHome');
      case 'Back to Sign In': return t('common.backToSignIn');
      case 'Back to Loan Request': return t('common.backToLoanRequest');
      case 'Back to Lender': return t('common.backToLender');
      case 'Back to Borrower': return t('common.backToBorrower');
      case 'Back to Applications': return t('common.backToApplications');
      default: return t('common.back');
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
    <header className="sticky top-0 z-30 border-b border-[#E8DCC4]/15 bg-[#14291D]/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Back + Brand + Active Role */}
        <div className="flex min-w-0 items-center gap-3">
          {canGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              title={translatedBackLabel}
              aria-label={translatedBackLabel}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] px-3 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/20"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
              <span>{t('common.back')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            title={t('common.home')}
            className="rounded-xl py-0.5 text-left transition-opacity hover:opacity-90"
          >
            <BrandMark size="sm" tone="light" showLiveBadge={true} />
          </button>

          <div className="hidden items-center gap-1.5 text-xs text-[#E8DCC4]/70 md:inline-flex">
            <span aria-hidden="true">·</span>
            {route === 'borrower' ? (
              <User className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
            ) : route === 'lender' ? (
              <Briefcase className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
            ) : null}
            <span className="font-semibold text-[#E8DCC4]">{activeRoleLabel}</span>
            {route === 'lender' && hasBorrowerSubmission && (
              <span className="rounded-full bg-[#8B5CF6]/25 px-2 py-0.5 font-mono text-[11px] font-medium text-[#E8DCC4]">
                {t('common.oneLiveSubmission')}
              </span>
            )}
          </div>
        </div>

        {/* Right: Navigation + Viewport Toggle + Logout + Language */}
        <div className="flex flex-wrap items-center gap-2">
          {route !== 'home' && route !== 'intro' && (
            <>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] px-3 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6]"
              >
                <Home className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                <span>{t('common.home')}</span>
              </button>

              <button
                type="button"
                onClick={onSwitchRole}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-3 text-xs font-semibold text-[#E8DCC4] transition-colors hover:bg-[#8B5CF6] hover:text-white"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{switchRoleLabel}</span>
              </button>
            </>
          )}

          <div
            role="group"
            aria-label={t('common.viewportLabel')}
            className="hidden sm:inline-flex items-center rounded-full border border-[#E8DCC4]/15 bg-[#1F3D2B] p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('desktop')}
              aria-pressed={viewMode === 'desktop'}
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${viewMode === 'desktop'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[#E8DCC4]/75 hover:text-[#E8DCC4]'
                }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.desktop')}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('mobile')}
              aria-pressed={viewMode === 'mobile'}
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${viewMode === 'mobile'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[#E8DCC4]/75 hover:text-[#E8DCC4]'
                }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.mobile390')}</span>
            </button>
          </div>

          {canLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] px-3 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-red-400/60 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.logout')}</span>
            </button>
          )}

          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
