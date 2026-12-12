import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Store } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { EasyLendLogo } from './EasyLendLogo';

interface HomeScreenProps {
  isMobileFrame: boolean;
  isBorrowerAuthenticated: boolean;
  isLenderAuthenticated: boolean;
  queueCount: number;
  hasBorrowerSubmission: boolean;
  onBackToIntro: () => void;
  onSelectBorrower: () => void;
  onSelectLender: () => void;
}

export function HomeScreen({
  isMobileFrame,
  isBorrowerAuthenticated,
  isLenderAuthenticated,
  queueCount,
  hasBorrowerSubmission,
  onBackToIntro,
  onSelectBorrower,
  onSelectLender,
}: HomeScreenProps) {
  const { t } = useTranslation();

  return (
    <div
      className={
        isMobileFrame
          ? 'space-y-6 pb-4'
          : 'mx-auto max-w-[1200px] space-y-10 py-4 sm:py-8'
      }
    >
      {/* Top Contextual Intro */}
      <div className={isMobileFrame ? 'space-y-2' : 'max-w-3xl space-y-3'}>
        <button
          type="button"
          onClick={onBackToIntro}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC4]/20 bg-[#14291D]/75 px-3.5 py-1 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
          <span>{t('common.backToIntro')}</span>
        </button>

        <h1
          className={`font-display font-bold tracking-tight text-[#E8DCC4] text-balance ${isMobileFrame ? 'text-3xl leading-tight' : 'text-4xl sm:text-6xl leading-[1.06]'
            }`}
        >
          Welcome to <EasyLendLogo />
        </h1>
      </div>

      {/* Primary Two-Path Choice Cards */}
      <section aria-label={t('home.choosePathAria')}>
        <div
          className={`grid gap-5 ${isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 md:gap-6'
            }`}
        >
          {/* Option 1: I Want to Borrow */}
          <motion.button
            type="button"
            onClick={onSelectBorrower}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group flex flex-col justify-between rounded-3xl border-2 border-[#8B5CF6]/45 bg-[#E8DCC4] p-6 text-left text-[#1F3D2B] shadow-[0_22px_50px_-24px_rgba(139,92,246,0.45)] transition-all hover:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#6D28D9] transition-colors group-hover:bg-[#8B5CF6] group-hover:text-white"
                  aria-hidden="true"
                >
                  <Store className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#1F3D2B]/20 bg-[#1F3D2B]/8 px-3 py-1 text-[11px] font-semibold text-[#1F3D2B]">
                  {isBorrowerAuthenticated
                    ? t('home.borrowerBadgeActive')
                    : t('home.borrowerBadgeDefault')}
                </span>
              </div>

              <h2 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#1F3D2B] sm:text-3xl">
                {t('home.borrowerTitle')}
              </h2>

              <ul className="mt-5 space-y-2 border-t border-[#1F3D2B]/15 pt-4 text-xs text-[#1F3D2B]/85">
                {[t('home.borrowerPoint1'), t('home.borrowerPoint2'), t('home.borrowerPoint3')].map(
                  (pt) => (
                    <li key={pt} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]"
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="el-glow-btn mt-6 flex items-center justify-between rounded-full px-5 py-3 text-sm font-semibold">
              <span>
                {isBorrowerAuthenticated
                  ? t('home.borrowerCtaActive')
                  : t('home.borrowerCtaDefault')}
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </motion.button>

          {/* Option 2: I'm a Lender */}
          <motion.button
            type="button"
            onClick={onSelectLender}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group flex flex-col justify-between rounded-3xl border border-[#E8DCC4]/20 bg-[#14291D]/75 p-6 text-left text-[#E8DCC4] shadow-[0_22px_50px_-24px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all hover:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#C4B5FD] transition-colors group-hover:bg-[#8B5CF6] group-hover:text-white"
                  aria-hidden="true"
                >
                  <Briefcase className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] px-3 py-1 font-mono text-[11px] font-semibold text-[#E8DCC4] tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6] el-live-dot" />
                  {t('home.lenderBadge', { count: queueCount })}
                  {hasBorrowerSubmission ? t('home.lenderBadgeNew') : ''}
                </span>
              </div>

              <h2 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#E8DCC4] sm:text-3xl">
                {t('home.lenderTitle')}
              </h2>

              <ul className="mt-5 space-y-2 border-t border-[#E8DCC4]/15 pt-4 text-xs text-[#E8DCC4]/85">
                {[t('home.lenderPoint1'), t('home.lenderPoint2'), t('home.lenderPoint3')].map(
                  (pt) => (
                    <li key={pt} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]"
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-full border border-[#8B5CF6] bg-[#8B5CF6]/15 px-5 py-3 text-sm font-semibold text-[#E8DCC4] transition-colors group-hover:bg-[#8B5CF6] group-hover:text-white">
              <span>
                {isLenderAuthenticated ? t('home.lenderCtaActive') : t('home.lenderCtaDefault')}
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </motion.button>
        </div>
      </section>
    </div>
  );
}

