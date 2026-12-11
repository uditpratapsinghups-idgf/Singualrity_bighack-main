import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

import type { ReadinessTier } from '../types/credit';
import { translateFinancial } from '../utils/financialTranslations';

interface StabilityGaugeProps {
  score: number;
  tier: ReadinessTier;
  subtitle?: string;
  label?: string;
}

type Language = 'en' | 'hi' | 'kn';

const TIER_STYLES: Record<
  ReadinessTier,
  {
    stroke: string;
    glow: string;
    dotCore: string;
    textClass: string;
  }
> = {
  Strong: {
    stroke: '#8B5CF6',
    glow: 'rgba(139, 92, 246, 0.55)',
    dotCore: '#E8DCC4',
    textClass: 'text-[#6D28D9]',
  },
  Moderate: {
    stroke: '#7C3AED',
    glow: 'rgba(124, 58, 237, 0.45)',
    dotCore: '#E8DCC4',
    textClass: 'text-[#6D28D9]',
  },
  Watchlist: {
    stroke: '#B96B2B',
    glow: 'rgba(185, 107, 43, 0.45)',
    dotCore: '#FFF6E6',
    textClass: 'text-[#B96B2B]',
  },
};

const translations = {
  en: {
    Strong: {
      label: 'Strong Financial Health',
      description:
        'Steady incoming money and a comfortable monthly cushion.',
    },
    Moderate: {
      label: 'Steady Financial Health',
      description:
        'Reliable income with manageable monthly changes.',
    },
    Watchlist: {
      label: 'Needs Care',
      description:
        'Limited monthly savings or irregular payments may require a smaller initial loan.',
    },
    score: 'Financial health score',
    digital: 'Digital-Verified · Standard AA',
    cash: 'Cash-Heavy · Outflow-Verified',
  },

  hi: {
    Strong: {
      label: 'मजबूत वित्तीय स्थिति',
      description: 'नियमित आय और हर महीने पर्याप्त बचत।',
    },
    Moderate: {
      label: 'स्थिर वित्तीय स्थिति',
      description:
        'नियमित आय और मासिक उतार-चढ़ाव को संभालने की क्षमता।',
    },
    Watchlist: {
      label: 'विशेष ध्यान आवश्यक',
      description:
        'कम मासिक बचत या अनियमित भुगतान के कारण शुरुआत में छोटा ऋण उपयुक्त हो सकता है।',
    },
    score: 'वित्तीय स्थिति का स्कोर',
    digital: 'डिजिटल सत्यापित · सामान्य AA',
    cash: 'नकद आधारित · खर्च सत्यापित',
  },

  kn: {
    Strong: {
      label: 'ಉತ್ತಮ ಆರ್ಥಿಕ ಸ್ಥಿತಿ',
      description:
        'ನಿಯಮಿತ ಆದಾಯ ಮತ್ತು ಪ್ರತಿ ತಿಂಗಳು ಸಾಕಷ್ಟು ಉಳಿತಾಯ.',
    },
    Moderate: {
      label: 'ಸ್ಥಿರ ಆರ್ಥಿಕ ಸ್ಥಿತಿ',
      description:
        'ನಿಯಮಿತ ಆದಾಯ ಮತ್ತು ಮಾಸಿಕ ಏರಿಳಿತಗಳನ್ನು ನಿಭಾಯಿಸುವ ಸಾಮರ್ಥ್ಯ.',
    },
    Watchlist: {
      label: 'ಹೆಚ್ಚಿನ ಗಮನ ಅಗತ್ಯ',
      description:
        'ಕಡಿಮೆ ಮಾಸಿಕ ಉಳಿತಾಯ ಅಥವಾ ಅನಿಯಮಿತ ಪಾವತಿಗಳಿಂದ ಆರಂಭದಲ್ಲಿ ಸಣ್ಣ ಸಾಲ ಸೂಕ್ತವಾಗಬಹುದು.',
    },
    score: 'ಆರ್ಥಿಕ ಸ್ಥಿತಿಯ ಅಂಕ',
    digital: 'ಡಿಜಿಟಲ್ ಪರಿಶೀಲನೆ · ಸಾಮಾನ್ಯ AA',
    cash: 'ನಗದು ಆಧಾರಿತ · ವೆಚ್ಚ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
  },
};

function getLanguage(language?: string): Language {
  const lang = (language || 'en').toLowerCase().split(/[-_]/)[0];
  if (lang === 'hi' || lang === 'kn') {
    return lang;
  }
  return 'en';
}

export function getPlainReadinessLabel(tier: ReadinessTier): string {
  const language = getLanguage(i18n.language);
  return translations[language][tier].label;
}

export function getReadinessDescriptor(tier: ReadinessTier): string {
  const language = getLanguage(i18n.language);
  return translations[language][tier].description;
}

export function StabilityGauge({
  score,
  tier,
  subtitle,
  label,
}: StabilityGaugeProps) {
  const { i18n: currentI18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const language = getLanguage(currentI18n.language);
  const text = translations[language];
  const style = TIER_STYLES[tier];

  const clamped = Number.isFinite(score)
    ? Math.max(300, Math.min(900, score))
    : 0;

  const [animatedScore, setAnimatedScore] = useState<number>(
    prefersReducedMotion ? clamped : 0
  );
  const previousRef = useRef<number>(prefersReducedMotion ? clamped : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      previousRef.current = clamped;
      setAnimatedScore(clamped);
      return;
    }

    const startVal = previousRef.current;
    const endVal = clamped;
    const duration = 560;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = startVal + (endVal - startVal) * eased;

      previousRef.current = nextVal;
      setAnimatedScore(nextVal);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clamped, prefersReducedMotion]);

  const radius = 58;
  const centerX = 78;
  const centerY = 78;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.max(0, Math.min(1, (animatedScore - 300) / 600)));

  // Synced live glowing node position at the tip of the arc
  const tipAngle = Math.PI * (1 - Math.max(0, Math.min(1, (animatedScore - 300) / 600)));
  const tipX = centerX + radius * Math.cos(tipAngle);
  const tipY = centerY - radius * Math.sin(tipAngle);

  const displayScore = Math.round(animatedScore);

  const translateSubtitle = () => {
    const value = subtitle || label;
    if (!value) return text[tier].label;
    if (value === 'Digital-Verified · Standard AA') return text.digital;
    if (value === 'Cash-Heavy · Outflow-Verified') return text.cash;
    return translateFinancial(value, language);
  };

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-2.5">
      <svg
        viewBox="0 0 156 92"
        className="block h-auto w-full max-w-[172px] shrink-0 overflow-visible"
        role="img"
        aria-label={`${text.score} ${clamped}/900, ${text[tier].label}`}
      >
        {/* Background track */}
        <path
          d="M 20 78 A 58 58 0 0 1 136 78"
          fill="none"
          stroke="rgba(31, 61, 43, 0.16)"
          strokeWidth="11"
          strokeLinecap="round"
        />

        {/* Animated glowing progress arc */}
        <path
          d="M 20 78 A 58 58 0 0 1 136 78"
          fill="none"
          stroke={style.stroke}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ filter: `drop-shadow(0 0 8px ${style.glow})` }}
        />

        {/* Live pulsing beacon at the arc tip */}
        {clamped > 0 && (
          <g>
            {!prefersReducedMotion && (
              <motion.circle
                cx={tipX}
                cy={tipY}
                r={7}
                fill={style.stroke}
                initial={{ opacity: 0.55, scale: 1 }}
                animate={{ opacity: [0.55, 0, 0.55], scale: [1, 1.9, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: `${tipX}px ${tipY}px` }}
              />
            )}
            <circle
              cx={tipX}
              cy={tipY}
              r={4.2}
              fill={style.dotCore}
              stroke={style.stroke}
              strokeWidth="2.2"
              style={{ filter: `drop-shadow(0 0 6px ${style.glow})` }}
            />
          </g>
        )}

        {/* Score readout */}
        <text
          x="78"
          y="74"
          textAnchor="middle"
          className="font-mono tabular-nums"
          fontSize="27"
          fontWeight="700"
          fill="#1F3D2B"
        >
          {displayScore}
          <tspan
            dx="3"
            fontSize="11"
            fontWeight="500"
            fill="rgba(31, 61, 43, 0.65)"
          >
            /900
          </tspan>
        </text>
      </svg>

      <span
        className={`w-full min-w-0 whitespace-normal px-3 text-center text-xs font-semibold leading-5 [overflow-wrap:anywhere] ${style.textClass}`}
      >
        {translateSubtitle()}
      </span>
    </div>
  );
}
