interface TrustCareLogoProps {
  wordmark?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export default function TrustCareLogo({
  wordmark = 'TrustCare',
  size = 'md',
  showWordmark = true,
  className = '',
}: TrustCareLogoProps) {
  const iconClass =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7';
  const textClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap ${className}`}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconClass} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M18 3.2L6.8 7.6v9.8c0 7.1 4.7 13.2 11.2 15.4 6.5-2.2 11.2-8.3 11.2-15.4V7.6L18 3.2z"
          fill="var(--theme-accent, #134E4A)"
        />
        <path
          d="M18 9.2v17.6M9.2 18h17.6"
          stroke="var(--theme-accent-fg, #FFFFFF)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M18 3.2L6.8 7.6v9.8c0 7.1 4.7 13.2 11.2 15.4"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />
      </svg>
      {showWordmark && (
        <span className={`font-serif font-medium tracking-tight text-[#1C2423] ${textClass}`}>
          {wordmark}
        </span>
      )}
    </span>
  );
}
