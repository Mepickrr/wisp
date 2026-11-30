type P = { className?: string };

export const LockIcon = ({ className = "h-5 w-5" }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className={className} aria-hidden>
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 1 1 8 0v3" />
  </svg>
);

export const CheckIcon = ({ className = "h-5 w-5" }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** A clay lamp; lit = practised today. */
export const DiyaIcon = ({ className = "h-6 w-6", lit = true }: P & { lit?: boolean }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    {lit && (
      <g className="flicker">
        <path d="M16 3c3 4.5 4.2 7.2 4.2 9.3A4.2 4.2 0 0 1 16 16.5a4.2 4.2 0 0 1-4.2-4.2C11.8 10.2 13 7.5 16 3Z" fill="#e8a33d" />
        <path d="M16 8.5c1.3 2 1.9 3.3 1.9 4.2a1.9 1.9 0 0 1-3.8 0c0-.9.6-2.2 1.9-4.2Z" fill="#fbe3a6" />
      </g>
    )}
    <path d="M4 18h24c-1.2 5.6-6 9-12 9S5.2 23.6 4 18Z" fill={lit ? "#b5543a" : "#d9cfc0"} />
    <path d="M3 18h26" stroke={lit ? "#8e3f2a" : "#c8bcaa"} strokeWidth={2} strokeLinecap="round" />
  </svg>
);
