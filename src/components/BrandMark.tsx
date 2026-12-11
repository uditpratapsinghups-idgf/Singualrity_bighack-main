interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
}

export function BrandMark({ size = 'md', tone = 'dark' }: BrandMarkProps) {
  const boxSize =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex ${boxSize} shrink-0 items-center justify-center rounded-xl ${
          tone === 'light'
            ? 'bg-white/15 text-white ring-1 ring-white/25'
            : 'bg-[#1B4D3E] text-[#FAF8F4]'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 16.5C7.2 12.8 10 10.6 13.5 9.8C15.5 9.3 17.5 8.2 19 6.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M15.2 6.5H19V10.3"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="6.5" cy="17" r="2" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-semibold tracking-tight ${textSize} ${
            tone === 'light' ? 'text-white' : 'text-[#14221B]'
          }`}
        >
          FinSight <span className="font-normal opacity-80">AI</span>
        </span>
      </span>
    </span>
  );
}
