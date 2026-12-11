import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Lock, ShieldCheck, Store } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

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

  const howItWorksSteps = [
    {
      step: '01',
      title: t('home.step1Title'),
      description: t('home.step1Desc'),
    },
    {
      step: '02',
      title: t('home.step2Title'),
      description: t('home.step2Desc'),
    },
    {
      step: '03',
      title: t('home.step3Title'),
      description: t('home.step3Desc'),
    },
  ];

  return (
    <div
      className={
        isMobileFrame
          ? 'space-y-6 pb-4'
          : 'mx-auto max-w-[1200px] space-y-10 py-4 sm:py-8'
      }
    >
      {/* Top Contextual Intro + Back to Introduction */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className={isMobileFrame ? 'space-y-2' : 'max-w-2xl space-y-3'}>
          <button
            type="button"
            onClick={onBackToIntro}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD1] bg-white px-3 py-1 text-xs font-semibold text-[#43554B] transition-colors hover:border-[#1B4D3E]/40 hover:text-[#14221B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.backToIntro')}</span>
          </button>

          <h1
            className={`font-display font-semibold tracking-tight text-[#14221B] text-balance ${
              isMobileFrame ? 'text-2xl leading-tight' : 'text-3xl sm:text-4xl leading-[1.12]'
            }`}
          >
            {t('home.welcome')}
          </h1>
          <p
            className={`leading-relaxed text-[#43554B] ${
              isMobileFrame ? 'text-xs' : 'text-sm sm:text-base'
            }`}
          >
            {t('home.introCopy')}
          </p>
        </div>
      </div>

      {/* Primary Two-Path Choice Cards */}
      <section aria-label={t('home.choosePathAria')}>
        <div
          className={`grid gap-4 ${
            isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 md:gap-6'
          }`}
        >
          {/* Option 1: I Want to Borrow */}
          <motion.button
            type="button"
            onClick={onSelectBorrower}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group flex flex-col justify-between rounded-2xl border border-[#C8DDD2] bg-[#FFFDF9] p-6 text-left shadow-[0_12px_32px_-24px_rgba(20,34,27,0.2)] transition-all hover:border-[#1B4D3E] hover:shadow-[0_18px_40px_-24px_rgba(27,77,62,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7F0EC] text-[#1B4D3E] transition-colors group-hover:bg-[#1B4D3E] group-hover:text-white"
                  aria-hidden="true"
                >
                  <Store className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#C8DDD2] bg-[#E7F0EC]/70 px-3 py-1 text-[11px] font-semibold text-[#1B4D3E]">
                  {isBorrowerAuthenticated ? t('home.borrowerBadgeActive') : t('home.borrowerBadgeDefault')}
                </span>
              </div>

              <h2 className="font-display mt-5 text-xl font-semibold tracking-tight text-[#14221B] sm:text-2xl">
                {t('home.borrowerTitle')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#43554B]">
                {t('home.borrowerDesc')}
              </p>

              <ul className="mt-4 space-y-2 border-t border-[#EFEAE0] pt-4 text-xs text-[#43554B]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                  <span>{t('home.borrowerPoint1')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                  <span>{t('home.borrowerPoint2')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                  <span>{t('home.borrowerPoint3')}</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#EFEAE0] pt-4 text-sm font-semibold text-[#1B4D3E]">
              <span>
                {isBorrowerAuthenticated ? t('home.borrowerCtaActive') : t('home.borrowerCtaDefault')}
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
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group flex flex-col justify-between rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-6 text-left shadow-[0_12px_32px_-24px_rgba(20,34,27,0.18)] transition-all hover:border-[#14221B] hover:shadow-[0_18px_40px_-24px_rgba(20,34,27,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4EFE6] text-[#14221B] transition-colors group-hover:bg-[#14221B] group-hover:text-white"
                  aria-hidden="true"
                >
                  <Briefcase className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[#E6DFD1] bg-[#F4EFE6] px-3 py-1 font-mono text-[11px] font-semibold text-[#43554B] tabular-nums">
                  {t('home.lenderBadge', { count: queueCount })}
                  {hasBorrowerSubmission ? t('home.lenderBadgeNew') : ''}
                </span>
              </div>

              <h2 className="font-display mt-5 text-xl font-semibold tracking-tight text-[#14221B] sm:text-2xl">
                {t('home.lenderTitle')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#43554B]">
                {t('home.lenderDesc')}
              </p>

              <ul className="mt-4 space-y-2 border-t border-[#EFEAE0] pt-4 text-xs text-[#43554B]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14221B]" aria-hidden="true" />
                  <span>{t('home.lenderPoint1')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14221B]" aria-hidden="true" />
                  <span>{t('home.lenderPoint2')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14221B]" aria-hidden="true" />
                  <span>{t('home.lenderPoint3')}</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#EFEAE0] pt-4 text-sm font-semibold text-[#14221B]">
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

      {/* Editorial Feature Pairing: Real Business Photography + Product Preview */}
      <section
        aria-label={t('home.productPreviewAria')}
        className={`overflow-hidden rounded-3xl border border-[#E6DFD1] bg-[#FFFDF9] ${
          isMobileFrame ? 'p-4 space-y-4' : 'grid grid-cols-1 items-center lg:grid-cols-12'
        }`}
      >
        <div className={isMobileFrame ? '' : 'lg:col-span-5 h-full'}>
          <img
            src="/images/shopkeeper-artisan.jpg"
            alt={t('home.imageAlt')}
            className={`w-full object-cover object-top ${
              isMobileFrame ? 'h-52 rounded-2xl' : 'h-72 lg:h-full lg:min-h-[340px]'
            }`}
            loading="lazy"
          />
        </div>

        <div className={isMobileFrame ? 'space-y-4' : 'p-6 sm:p-8 lg:col-span-7 lg:p-10 space-y-5'}>
          <div>
            <p className="text-xs font-semibold text-[#1B4D3E]">{t('home.featureEyebrow')}</p>
            <h2
              className={`font-display mt-1 font-semibold tracking-tight text-[#14221B] ${
                isMobileFrame ? 'text-xl' : 'text-2xl sm:text-[28px]'
              }`}
            >
              {t('home.featureTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#43554B]">
              {t('home.featureDesc')}
            </p>
          </div>

          {/* Clean Product Preview Snippet */}
          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DFD1] pb-3">
              <div>
                <p className="text-[11px] font-medium text-[#6B7C72]">{t('home.previewEyebrow')}</p>
                <p className="text-sm font-semibold text-[#14221B]">
                  {t('home.previewShop')}
                </p>
              </div>
              <span className="rounded-full bg-[#E7F0EC] px-2.5 py-1 text-xs font-semibold text-[#1B4D3E]">
                {t('home.previewStatus')}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="block text-[11px] text-[#6B7C72]">{t('home.previewMoneyIn')}</span>
                <span className="mt-0.5 block font-mono font-semibold text-[#14221B] tabular-nums">
                  ₹68,000
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#6B7C72]">{t('home.previewLeftMonth')}</span>
                <span className="mt-0.5 block font-mono font-semibold text-[#1B4D3E] tabular-nums">
                  ₹27,000
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#6B7C72]">{t('home.previewEstRepay')}</span>
                <span className="mt-0.5 block font-mono font-semibold text-[#14221B] tabular-nums">
                  ₹6,350{t('common.perMonth')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#5A6B61]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
              {t('home.trustReadOnly')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
              {t('home.trustDemo')}
            </span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section aria-labelledby="how-it-works-heading" className="space-y-4">
        <div>
          <p className="text-xs font-semibold text-[#1B4D3E]">{t('home.howEyebrow')}</p>
          <h2
            id="how-it-works-heading"
            className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#14221B]"
          >
            {t('home.howTitle')}
          </h2>
        </div>

        <div
          className={`grid gap-4 ${
            isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {howItWorksSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] p-5"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E7F0EC] font-mono text-xs font-bold text-[#1B4D3E]">
                {item.step}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#14221B]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#43554B]">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
