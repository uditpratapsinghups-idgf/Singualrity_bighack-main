import { useTranslation } from 'react-i18next';
import { EasyLendLogo } from './EasyLendLogo';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
  showTagline?: boolean;
  showLiveBadge?: boolean;
}

export function BrandMark({
  size = 'md',
  tone = 'light',
  showTagline = false,
  showLiveBadge = false,
}: BrandMarkProps) {
  const { i18n } = useTranslation();
  const tagline = { hi: 'उधार लेने का बेहतर तरीका', kn: 'ಸಾಲ ಪಡೆಯುವ ಉತ್ತಮ ದಾರಿ' }[i18n.language?.slice(0, 2)] ?? 'A BETTER WAY TO BORROW';
  const boxSize =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-10 w-10';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`relative flex ${boxSize} shrink-0 items-center justify-center rounded-xl bg-[#E8DCC4] text-[#1F3D2B] shadow-[0_6px_18px_-6px_rgba(139,92,246,0.45)]`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          {/* Rupee glyph */}
          <path
            d="M10 8H22M10 12.5H22M14 8C16.8 8 18.5 9.5 18.5 11.8C18.5 14.3 16.5 16 13.5 16H11L18.5 23.5"
            stroke="#1F3D2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Electric purple swoosh */}
          <path
            d="M11 21.5C15 25.5 21.5 24 25.5 17.5"
            stroke="#8B5CF6"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-2">
          <EasyLendLogo className={`tracking-tight ${textSize}`} />

          {showLiveBadge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/20 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#E8DCC4]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6] el-live-dot" />
              LIVE
            </span>
          )}
        </span>

        {showTagline && (
          <span
            className={`mt-1 font-mono text-[9px] font-medium uppercase tracking-[0.18em] ${tone === 'dark' ? 'text-[#1F3D2B]/70' : 'text-[#E8DCC4]/70'
              }`}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
