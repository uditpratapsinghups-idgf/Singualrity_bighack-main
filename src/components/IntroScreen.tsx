import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, Monitor, ShieldCheck, Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ViewMode } from '../types/credit';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

interface IntroScreenProps {
  isMobileFrame: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onExplore: () => void;
}

export function IntroScreen({
  isMobileFrame,
  viewMode,
  onViewModeChange,
  onExplore,
}: IntroScreenProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  const triggeredRef = useRef<boolean>(false);
  const wheelAccumRef = useRef<number>(0);

  const triggerExplore = () => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    onExplore();
  };

  // Keyboard navigation: ArrowDown / PageDown advances from Intro to Home
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        const el = containerRef.current;
        const atBottom = el
          ? el.scrollHeight - el.scrollTop - el.clientHeight <= 24
          : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (atBottom) {
          e.preventDefault();
          triggerExplore();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onExplore]);

  const isScrollAtBottom = (): boolean => {
    const el = containerRef.current;
    if (isMobileFrame && el) {
      return el.scrollHeight - el.scrollTop - el.clientHeight <= 16;
    }
    if (el && el.scrollHeight > el.clientHeight + 8) {
      return el.scrollHeight - el.scrollTop - el.clientHeight <= 16;
    }
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 16;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY <= 0) {
      wheelAccumRef.current = 0;
      return;
    }
    if (!isScrollAtBottom()) {
      wheelAccumRef.current = 0;
      return;
    }
    wheelAccumRef.current += e.deltaY;
    if (wheelAccumRef.current >= 48) {
      triggerExplore();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      touchStartYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || e.changedTouches.length === 0) return;
    const endY = e.changedTouches[0].clientY;
    const swipeUpDistance = touchStartYRef.current - endY;
    touchStartYRef.current = null;

    if (swipeUpDistance > 44 && isScrollAtBottom()) {
      triggerExplore();
    }
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ touchAction: 'pan-y' }}
      className={`relative flex flex-col justify-between bg-[#FAF8F4] text-[#14221B] ${
        isMobileFrame
          ? 'min-h-full px-4 py-4'
          : 'min-h-[100dvh] px-5 py-6 sm:px-8 lg:px-12'
      }`}
    >
      {/* Top Editorial Header */}
      <header className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark size={isMobileFrame ? 'sm' : 'md'} />
          <span className="inline-flex items-center rounded-full border border-[#E2D4BC] bg-[#FBF2E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F1D]">
            {t('common.demoBadge')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop / Mobile Preview Toggle */}
          <div
            className="hidden sm:inline-flex items-center rounded-full border border-[#E6DFD1] bg-[#F4EFE6] p-1"
            role="group"
            aria-label={t('common.viewportLabel')}
          >
            <button
              type="button"
              onClick={() => onViewModeChange('desktop')}
              aria-pressed={viewMode === 'desktop'}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
                viewMode === 'desktop'
                  ? 'bg-white text-[#14221B] shadow-xs'
                  : 'text-[#5A6B61] hover:text-[#14221B]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.desktop')}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('mobile')}
              aria-pressed={viewMode === 'mobile'}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
                viewMode === 'mobile'
                  ? 'bg-white text-[#14221B] shadow-xs'
                  : 'text-[#5A6B61] hover:text-[#14221B]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.mobile')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={triggerExplore}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B4D3E]/25 bg-white px-4 py-1.5 text-xs font-semibold text-[#1B4D3E] transition-colors hover:border-[#1B4D3E] hover:bg-[#E7F0EC]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
          >
            <span>{t('intro.explore')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <LanguageSwitcher compact={isMobileFrame} />
        </div>
      </header>

      {/* Center Hero Composition */}
      <div
        className={`mx-auto my-auto grid w-full max-w-[1240px] items-center ${
          isMobileFrame
            ? 'grid-cols-1 gap-5 py-5'
            : 'grid-cols-1 gap-10 py-8 lg:grid-cols-12 lg:gap-12 lg:py-10'
        }`}
      >
        {/* Editorial Copy & Primary Action */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={isMobileFrame ? 'space-y-4' : 'space-y-6 lg:col-span-6'}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8DDD2] bg-[#E7F0EC] px-3 py-1 text-xs font-semibold text-[#1B4D3E]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('intro.heroPill')}</span>
          </div>

          <h1
            className={`font-display font-semibold tracking-tight text-[#14221B] text-balance ${
              isMobileFrame
                ? 'text-[30px] leading-[1.12]'
                : 'text-4xl leading-[1.08] sm:text-5xl lg:text-[54px]'
            }`}
          >
            {t('intro.headline')}
          </h1>

          <p
            className={`max-w-xl leading-relaxed text-[#43554B] ${
              isMobileFrame ? 'text-sm' : 'text-base sm:text-lg'
            }`}
          >
            {t('intro.supporting')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={triggerExplore}
              className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4D3E] font-semibold text-[#FAF8F4] transition-all duration-150 hover:bg-[#153D31] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4] ${
                isMobileFrame ? 'w-full px-5 py-3 text-sm' : 'px-6 py-3.5 text-sm sm:text-base'
              }`}
            >
              <span>{t('intro.getStarted')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className={`flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E6DFD1] pt-4 text-xs text-[#5A6B61] ${
              isMobileFrame ? 'text-[11px]' : ''
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
              {t('intro.point1')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
              {t('intro.point2')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
              {t('intro.point3')}
            </span>
          </div>
        </motion.div>

        {/* Editorial Photograph + Restrained Financial Preview */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className={isMobileFrame ? 'relative' : 'relative lg:col-span-6'}
        >
          <div
            className={`relative overflow-hidden border border-[#E6DFD1] bg-[#F4EFE6] shadow-[0_22px_50px_-28px_rgba(20,34,27,0.28)] ${
              isMobileFrame ? 'rounded-2xl' : 'rounded-[28px]'
            }`}
          >
            <img
              src="/images/freelancer-founder.jpg"
              alt={t('intro.imageAlt')}
              className={`w-full object-cover object-top ${
                isMobileFrame ? 'h-[260px]' : 'h-[380px] sm:h-[440px] lg:h-[500px]'
              }`}
              loading="eager"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14221B]/45 via-transparent to-transparent"
              aria-hidden="true"
            />

            {/* Integrated Financial Interface Element */}
            <div
              className={`absolute inset-x-3 bottom-3 rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9]/95 backdrop-blur-md ${
                isMobileFrame ? 'p-3' : 'inset-x-5 bottom-5 p-4 sm:p-5'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#5A6B61]">
                    {t('intro.snapshotEyebrow')}
                  </p>
                  <p
                    className={`font-semibold text-[#14221B] ${
                      isMobileFrame ? 'text-sm' : 'text-base'
                    }`}
                  >
                    {t('intro.snapshotTitle')}
                  </p>
                </div>
                <div className="rounded-xl bg-[#E7F0EC] px-3 py-1.5 text-right">
                  <span className="font-mono text-base font-bold text-[#1B4D3E] tabular-nums">
                    84
                  </span>
                  <span className="font-mono text-[11px] text-[#43554B]">/100</span>
                </div>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DFD1]">
                <div className="h-full w-[84%] rounded-full bg-[#1B4D3E]" />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#EFEAE0] pt-2.5 text-xs">
                <div>
                  <span className="block text-[11px] text-[#6B7C72]">{t('intro.moneyIn')}</span>
                  <span className="font-mono font-semibold text-[#14221B] tabular-nums">
                    {t('intro.sampleInflow')}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-[#6B7C72]">
                    {t('intro.comfortableRepayment')}
                  </span>
                  <span className="font-mono font-semibold text-[#1B4D3E] tabular-nums">
                    {t('intro.sampleRepayment')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Swipe / Scroll to Explore Indicator */}
      <div className="mx-auto flex w-full max-w-[1240px] items-center justify-center pt-2">
        <button
          type="button"
          onClick={triggerExplore}
          className="group inline-flex flex-col items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-medium text-[#43554B] transition-colors hover:text-[#1B4D3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
          aria-label={t('intro.swipeAria')}
        >
          <span>{isMobileFrame ? t('intro.swipeMobile') : t('intro.swipeDesktop')}</span>
          <motion.span
            animate={prefersReducedMotion ? undefined : { y: [0, 4, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            }
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D8D0C1] bg-white text-[#1B4D3E] transition-colors group-hover:border-[#1B4D3E] group-hover:bg-[#E7F0EC]"
            aria-hidden="true"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </motion.span>
        </button>
      </div>
    </div>
  );
}
