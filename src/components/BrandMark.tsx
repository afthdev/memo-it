interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Minimalist geometric 2x2 cognitive tile mark (inspired by NYT Games / Brilliant editorial marks).
 * Four tactile shapes represent memory, logic, speed, and language interlocking cleanly.
 */
export function BrandMark({ size = 34, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="14.5" height="14.5" rx="4" fill="#3F51B5" />
      <circle cx="9.25" cy="9.25" r="3.4" fill="#FFFFFF" />

      <rect x="19.5" y="2" width="14.5" height="14.5" rx="7.25" fill="#D97706" />
      <path d="M26.75 5.6V12.9M23.1 9.25H30.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />

      <rect x="2" y="19.5" width="14.5" height="14.5" rx="4" fill="#15803D" />
      <path d="M9.25 23.2L13 29.8H5.5L9.25 23.2Z" fill="#FFFFFF" />

      <rect x="19.5" y="19.5" width="14.5" height="14.5" rx="4" fill="#181715" className="brand-mark-ink" />
      <rect x="23.6" y="23.6" width="6.3" height="6.3" rx="1.6" transform="rotate(45 26.75 26.75)" fill="#F7F5F0" className="brand-mark-ink-inner" />
    </svg>
  );
}
