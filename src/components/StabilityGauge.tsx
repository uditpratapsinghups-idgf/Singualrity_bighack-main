import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { ReadinessTier } from '../types/credit';

interface StabilityGaugeProps {
  score: number;
  tier: ReadinessTier;
  subtitle?: string;
}

const TIER_STYLES: Record<
  ReadinessTier,
  { stroke: string; textClass: string; descriptor: string; plainLabel: string }
> = {
  Strong: {
    stroke: '#1B4D3E',
    textClass: 'text-[#1B4D3E]',
    plainLabel: 'Strong Financial Health',
    descriptor: 'Steady incoming money and a comfortable monthly cushion.',
  },
  Moderate: {
    stroke: '#3A7D68',
    textClass: 'text-[#256350]',
    plainLabel: 'Steady Financial Health',
    descriptor: 'Reliable income rhythm with manageable month-to-month swings.',
  },
  Watchlist: {
    stroke: '#B96B2B',
    textClass: 'text-[#B96B2B]',
    plainLabel: 'Needs Care',
    descriptor: 'Tighter monthly cushion or payment dips — a smaller starter loan is safer.',
  },
};

export function StabilityGauge({ score, tier, subtitle }: StabilityGaugeProps) {
  const { t } = useTranslation();
  const clamped = Math.max(0, Math.min(100, score));
  const [displayScore, setDisplayScore] = useState<number>(0);
  const previousRef = useRef<number>(0);

  useEffect(() => {
    const startVal = previousRef.current;
    const endVal = clamped;
    const duration = 520;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayScore(nextVal);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        previousRef.current = endVal;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      previousRef.current = clamped;
    };
  }, [clamped]);

  const radius = 58;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);
  const style = TIER_STYLES[tier];

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[98px] w-[164px]">
        <svg
          viewBox="0 0 156 94"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={t('charts.scoreAria', {
            score: clamped,
            tier: getPlainReadinessLabel(tier),
          })}
        >
          <path
            d="M 20 78 A 58 58 0 0 1 136 78"
            fill="none"
            stroke="#E6DFD1"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <motion.path
            d="M 20 78 A 58 58 0 0 1 136 78"
            fill="none"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference, stroke: style.stroke }}
            animate={{ strokeDashoffset, stroke: style.stroke }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
          <div className="flex items-baseline gap-0.5">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#14221B] tabular-nums">
              {displayScore}
            </span>
            <span className="font-mono text-xs font-medium text-[#6B7C72] tabular-nums">
              /100
            </span>
          </div>
          <span className={`text-xs font-semibold ${style.textClass}`}>
            {subtitle ?? getPlainReadinessLabel(tier)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function getReadinessDescriptor(tier: ReadinessTier): string {
  return TIER_STYLES[tier].descriptor;
}

export function getPlainReadinessLabel(tier: ReadinessTier): string {
  if (tier === 'Strong') return i18n.t('charts.strongHealth');
  if (tier === 'Moderate') return i18n.t('charts.steadyHealth');
  return i18n.t('charts.needsCare');
}
