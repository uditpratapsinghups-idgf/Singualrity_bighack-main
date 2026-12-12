export const EASYLEND_BRAND_COLORS = {
  easy: '#B19CD9',
  lend: '#C5D8A4',
} as const;

interface EasyLendLogoProps {
  className?: string;
  weight?: 'bold' | 'semibold';
}

/** Renders the two-tone easylend wordmark with Early Bird Purple and Pistachio Green tokens. */
export function EasyLendLogo({ className = '', weight = 'bold' }: EasyLendLogoProps) {
  const weightClass = weight === 'semibold' ? 'font-semibold' : 'font-bold';
  return (
    <span className={`${weightClass}${className ? ` ${className}` : ''}`}>
      <span className="text-brand-easy">easy</span>
      <span className="text-brand-lend">lend</span>
    </span>
  );
}
