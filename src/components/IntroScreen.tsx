import { ArrowRight, Monitor, Smartphone, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ViewMode } from '../types/credit';
import { BrandMark } from './BrandMark';
import { EasyLendLogo } from './EasyLendLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LiveWaveCanvas } from './LiveWaveCanvas';

interface IntroScreenProps {
  isMobileFrame: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onExplore: () => void;
}

const INTRO_COPY: Record<string, { hi: string; kn: string }> = {
  'Zero collateral required': { hi: 'कोई गिरवी ज़रूरी नहीं', kn: 'ಯಾವುದೇ ಅಡಮಾನ ಬೇಕಿಲ್ಲ' },
  'Cash-flow based credit readiness': { hi: 'नकदी प्रवाह पर आधारित ऋण पात्रता', kn: 'ನಗದು ಹರಿವಿನ ಆಧಾರದ ಸಾಲ ಸಿದ್ಧತೆ' },
  '10-minute read-only RBI Account Aggregator consent': { hi: '10 मिनट की केवल-पढ़ने वाली RBI अकाउंट एग्रीगेटर सहमति', kn: '10 ನಿಮಿಷಗಳ ಓದಲು ಮಾತ್ರದ RBI ಅಕೌಂಟ್ ಅಗ್ರಿಗೇಟರ್ ಸಮ್ಮತಿ' },
  'Zero raw bank statement retention': { hi: 'बैंक स्टेटमेंट सहेजे नहीं जाते', kn: 'ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಉಳಿಸುವುದಿಲ್ಲ' },
  'Built for UPI & cash-first Indian small businesses': { hi: 'UPI और नकद वाले भारतीय छोटे कारोबारों के लिए', kn: 'UPI ಮತ್ತು ನಗದು ಆಧಾರಿತ ಭಾರತೀಯ ಸಣ್ಣ ವ್ಯಾಪಾರಗಳಿಗಾಗಿ' },
  'Starter tranches & transparent instalments': { hi: 'शुरुआती ऋण राशि और पारदर्शी किस्तें', kn: 'ಆರಂಭಿಕ ಸಾಲ ಮತ್ತು ಪಾರದರ್ಶಕ ಕಂತುಗಳು' },
  'Get started': { hi: 'शुरू करें', kn: 'ಪ್ರಾರಂಭಿಸಿ' },
  'Zero collateral': { hi: 'बिना गिरवी', kn: 'ಅಡಮಾನ ಇಲ್ಲ' },
  'No CIBIL required': { hi: 'CIBIL ज़रूरी नहीं', kn: 'CIBIL ಬೇಕಿಲ್ಲ' },
  'Loans up to ₹5 lakh': { hi: '₹5 लाख तक का ऋण', kn: '₹5 ಲಕ್ಷದವರೆಗೆ ಸಾಲ' },
  'Are you ready for': { hi: 'क्या आप बिना गिरवी', kn: 'ಅಡಮಾನವಿಲ್ಲದ ಸಾಲಕ್ಕೆ' },
  'an asset free loan?': { hi: 'ऋण के लिए तैयार हैं?', kn: 'ನೀವು ಸಿದ್ಧರೇ?' },
  'Apply now': { hi: 'अभी आवेदन करें', kn: 'ಈಗ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' },
  'Pre-assessed in seconds · Read-only RBI AA verified': { hi: 'कुछ सेकंड में प्रारंभिक आकलन · केवल-पढ़ने वाला RBI AA सत्यापन', kn: 'ಕೆಲವೇ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಪೂರ್ವ ಮೌಲ್ಯಮಾಪನ · ಓದಲು ಮಾತ್ರದ RBI AA ಪರಿಶೀಲನೆ' },
  'LIVE ENGINE': { hi: 'लाइव इंजन', kn: 'ಲೈವ್ ಎಂಜಿನ್' },
};

const LIVE_TICKER_ITEMS = [
  'Zero collateral required',
  'Cash-flow based credit readiness',
  '10-minute read-only RBI Account Aggregator consent',
  'Zero raw bank statement retention',
  'Built for UPI & cash-first Indian small businesses',
  'Starter tranches & transparent instalments',
];

export function IntroScreen({
  isMobileFrame,
  viewMode,
  onViewModeChange,
  onExplore,
}: IntroScreenProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2);
  const tr = (s: string) => (lang === 'hi' || lang === 'kn' ? INTRO_COPY[s]?.[lang] ?? s : s);
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#1F3D2B] text-[#E8DCC4] ${isMobileFrame ? 'min-h-full' : 'min-h-[100dvh]'
        }`}
    >
      {/* Background Dot Grid & Ambient Purple/Beige Orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="el-dot-grid absolute inset-0 opacity-60" />
        <div className="el-orb-purple absolute -right-24 top-8 h-96 w-96 rounded-full" />
        <div className="el-orb-purple absolute -left-24 bottom-12 h-[26rem] w-[26rem] rounded-full opacity-75" />
        <div className="el-orb-beige absolute left-1/3 top-1/2 h-80 w-80 rounded-full" />
      </div>

      {/* Top Navigation Bar */}
      <header
        className={`relative z-20 mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC4]/12 ${isMobileFrame ? 'px-4 py-3.5' : 'px-6 py-4 sm:px-8 lg:px-12'
          }`}
      >
        <BrandMark
          size={isMobileFrame ? 'sm' : 'md'}
          tone="light"
          showTagline={!isMobileFrame}
          showLiveBadge={true}
        />

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {!isMobileFrame && (
            <div
              className="hidden xl:inline-flex items-center rounded-full border border-[#E8DCC4]/15 bg-[#14291D]/70 p-1"
              role="group"
              aria-label={t('common.viewportLabel')}
            >
              <button
                type="button"
                onClick={() => onViewModeChange('desktop')}
                aria-pressed={viewMode === 'desktop'}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${viewMode === 'desktop'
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
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${viewMode === 'mobile'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[#E8DCC4]/75 hover:text-[#E8DCC4]'
                  }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common.mobile')}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onExplore}
            className="rounded-full bg-[#E8DCC4] px-4 py-1.5 text-xs font-bold text-[#1F3D2B] shadow-sm transition-all hover:bg-[#F5EFE3] active:scale-[0.98]"
          >
            {tr('Get started')}
          </button>

          <LanguageSwitcher compact={isMobileFrame} />
        </div>
      </header>

      {/* Hero Center Content */}
      <div
        className={`relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center ${isMobileFrame ? 'px-4 pt-6 pb-2' : 'px-6 pt-12 pb-2 sm:pt-16'
          }`}
      >
        {/* 3 Feature Pills */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {['Zero collateral', 'No CIBIL required', 'Loans up to ₹5 lakh'].map((label) => (
            <span
              key={label}
              className="inline-flex items-center rounded-full border border-[#E8DCC4]/16 bg-[#14291D]/65 px-3.5 py-1 text-[11px] font-medium text-[#E8DCC4]/85 backdrop-blur-sm"
            >
              {tr(label)}
            </span>
          ))}
        </motion.div>

        {/* Larger Main Headline + Floating Electric Purple Sparkles */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="relative mt-6"
        >
          {!isMobileFrame && (
            <Sparkles
              className="el-sparkle pointer-events-none absolute -left-14 top-1/2 hidden h-10 w-10 -translate-y-1/2 text-[#8B5CF6] sm:block"
              aria-hidden="true"
            />
          )}

          <h1
            className={`font-display font-bold tracking-tight text-[#E8DCC4] text-balance ${isMobileFrame
                ? 'text-[38px] leading-[1.06]'
                : 'text-5xl leading-[1.03] sm:text-7xl lg:text-[84px]'
              }`}
          >
            {tr('Are you ready for')}
            <br />
            {tr('an asset free loan?')}
          </h1>
        </motion.div>

        {/* Primary Action Button */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14 }}
          className="mt-8 flex flex-col items-center gap-3"
        >
          <button
            type="button"
            onClick={onExplore}
            className="el-glow-btn inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold active:scale-[0.98]"
          >
            <span>{tr('Apply now')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DCC4]/14 bg-[#14291D]/70 px-3.5 py-1 text-[11px] text-[#E8DCC4]/80 backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-[#8B5CF6]" aria-hidden="true" />
            <span>{tr('Pre-assessed in seconds · Read-only RBI AA verified')}</span>
            <Sparkles className="h-3 w-3 text-[#8B5CF6]" aria-hidden="true" />
          </span>
        </motion.div>
      </div>

      {/* Live Flowing Capital Wave Animation + Ticker */}
      <div className="relative z-10 mt-auto w-full pt-2">
        <LiveWaveCanvas variant="hero" />

        {/* Bottom Live Status Ticker */}
        <div className="overflow-hidden border-t border-[#E8DCC4]/15 bg-[#14291D]/85 py-2.5 backdrop-blur-md">
          <div className="el-ticker-track items-center gap-8 text-xs text-[#E8DCC4]/80">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8 pr-8">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#C4B5FD]">
                  <span className="h-2 w-2 rounded-full bg-[#8B5CF6] el-live-dot" />
                  <span>
                    <EasyLendLogo weight="semibold" className="uppercase" /> {tr('LIVE ENGINE')}
                  </span>
                </span>
                {LIVE_TICKER_ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className="inline-flex items-center gap-3 whitespace-nowrap"
                  >
                    <span className="h-1 w-1 rounded-full bg-[#E8DCC4]/40" aria-hidden="true" />
                    <span>{tr(item)}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
