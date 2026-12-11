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

const headerLayout = `
  .fs-header__inner {
    display: flex;
    align-items: center;
    gap: .5rem;
  }

  .fs-header__strip {
    display: flex;
    align-items: center;
    gap: .75rem;
    flex: 1 1 0;
    min-width: 0;
    overflow-x: auto;
    padding: 4px;
    scrollbar-width: thin;
    white-space: nowrap;
  }

  .fs-header__identity,
  .fs-header__actions,
  .fs-header__nav,
  .fs-header__session,
  .fs-header__modes {
    display: flex;
    flex: none;
    align-items: center;
    gap: .375rem;
  }

  .fs-header__actions {
    margin-inline-start: auto;
  }

  .fs-header__details {
    display: contents;
  }

  .fs-header__back {
    order: -1;
    width: 4.75rem;
  }

  .fs-header__identity [role="status"] {
    display: block;
    width: 8.25rem;
    text-align: center;
  }

  .fs-header__role {
    display: flex;
    flex-wrap: nowrap;
  }

  .fs-header__role > .font-semibold {
    width: 4.5rem;
  }

  .fs-header__strip button {
    flex: none;
  }

  .fs-header__actions button,
  .fs-header__back {
    height: 2rem;
    min-width: 0;
    justify-content: center;
    padding-inline: .5rem;
  }

  .fs-header__strip button > span,
  .fs-header__role > .font-semibold,
  .fs-header__identity [role="status"] {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .fs-header__nav button:first-child {
    width: 4.5rem;
  }

  .fs-header__nav button:last-child {
    width: 9.5rem;
  }

  .fs-header__session > button {
    width: 5rem;
  }

  .fs-header__modes {
    height: 2rem;
    padding: 2px;
    gap: 0;
  }

  .fs-header__modes button {
    height: 1.625rem;
  }

  .fs-header__modes button:first-child {
    width: 5rem;
  }

  .fs-header__modes button:last-child {
    width: 7.25rem;
  }

  .fs-header__language {
    flex: 0 0 6.5rem;
    min-width: 0;
  }

  .fs-header__language > *,
  .fs-header__language select,
  .fs-header__language [aria-haspopup] {
    width: 100%;
    min-width: 0;
  }

  .fs-header__language select,
  .fs-header__language [aria-haspopup] {
    height: 2rem;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
`;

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
    <header className="fs-header sticky top-0 z-30 border-b border-[#E6DFD1] bg-[#FAF8F4]/95 backdrop-blur-md">
      <style>{headerLayout}</style>

      <div className="fs-header__inner mx-auto w-full max-w-[1360px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="fs-header__strip">
          <div className="fs-header__identity">
            <button
              type="button"
              onClick={onGoHome}
              title={t('common.home')}
              className="fs-header__brand group rounded-xl py-0.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
            >
              <BrandMark size="sm" />
            </button>

            <div className="fs-header__details">
              {canGoBack && (
                <button
                  type="button"
                  onClick={onGoBack}
                  title={translatedBackLabel}
                  aria-label={translatedBackLabel}
                  className="fs-header__back inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/40 hover:bg-[#E7F0EC]/50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]"
                    aria-hidden="true"
                  />
                  <span>{t('common.back')}</span>
                </button>
              )}

              <span
                role="status"
                title={t('common.demoBadge')}
                className="inline-flex items-center rounded-full border border-[#E2D4BC] bg-[#FBF2E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F1D]"
              >
                {t('common.demoBadge')}
              </span>

              <div className="fs-header__role min-w-0 items-center gap-1.5 text-xs text-[#5A6B61] md:inline-flex">
                <span aria-hidden="true" className="text-[#D0C7B7]">
                  ·
                </span>

                {route === 'borrower' ? (
                  <User
                    className="h-3.5 w-3.5 text-[#1B4D3E]"
                    aria-hidden="true"
                  />
                ) : route === 'lender' ? (
                  <Briefcase
                    className="h-3.5 w-3.5 text-[#14221B]"
                    aria-hidden="true"
                  />
                ) : null}

                <span
                  title={activeRoleLabel}
                  className="font-semibold text-[#14221B]"
                >
                  {activeRoleLabel}
                </span>

                {route === 'lender' && hasBorrowerSubmission && (
                  <span className="font-mono text-[11px] font-medium text-[#1B4D3E]">
                    {t('common.oneLiveSubmission')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="fs-header__actions">
            {route !== 'home' && route !== 'landing' && (
              <div className="fs-header__nav">
                <button
                  type="button"
                  onClick={onGoHome}
                  title={t('common.home')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#43554B] transition-colors hover:border-[#1B4D3E]/40 hover:text-[#14221B] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                >
                  <Home
                    className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]"
                    aria-hidden="true"
                  />
                  <span>{t('common.home')}</span>
                </button>

                <button
                  type="button"
                  onClick={onSwitchRole}
                  title={switchRoleLabel}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C8DDD2] bg-[#E7F0EC]/70 px-3 py-1.5 text-xs font-semibold text-[#1B4D3E] transition-colors hover:border-[#1B4D3E] hover:bg-[#E7F0EC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
                >
                  <ArrowLeftRight
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{switchRoleLabel}</span>
                </button>
              </div>
            )}

            <div
              className={
                canLogout
                  ? 'fs-header__session fs-header__session--signed-in'
                  : 'fs-header__session'
              }
            >
              <div
                role="group"
                aria-label={t('common.viewportLabel')}
                className="fs-header__modes items-center rounded-full border border-[#E6DFD1] bg-[#F4EFE6] p-1"
              >
                <button
                  type="button"
                  onClick={() => onViewModeChange('desktop')}
                  title={t('common.desktop')}
                  aria-pressed={viewMode === 'desktop'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${viewMode === 'desktop'
                      ? 'bg-white text-[#14221B] shadow-xs'
                      : 'text-[#5A6B61] hover:text-[#14221B]'
                    }`}
                >
                  <Monitor
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('common.desktop')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onViewModeChange('mobile')}
                  title={t('common.mobile390')}
                  aria-pressed={viewMode === 'mobile'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${viewMode === 'mobile'
                      ? 'bg-white text-[#14221B] shadow-xs'
                      : 'text-[#5A6B61] hover:text-[#14221B]'
                    }`}
                >
                  <Smartphone
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('common.mobile390')}</span>
                </button>
              </div>

              {canLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title={t('common.logout')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#43554B] transition-colors hover:border-[#D49A93] hover:bg-[#FDF1EF] hover:text-[#A93B2F] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A93B2F]"
                >
                  <LogOut
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('common.logout')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="fs-header__language">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}