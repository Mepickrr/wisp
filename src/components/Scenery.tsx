// Decorative illustrations for the path (Duolingo-style scenery beside the nodes).
// Motifs from the Hanuman story; purely decorative, hidden from screen readers.

type P = { className?: string };

/** Dronagiri with the glowing Sanjeevani herb (Lakhan's revival). */
export const Sanjeevani = ({ className }: P) => (
  <svg viewBox="0 0 120 100" className={className} aria-hidden>
    <ellipse cx="60" cy="92" rx="52" ry="6" fill="#ece4d6" />
    <path d="M8 90 44 30l14 18 14-28 40 70Z" fill="#8a9a6b" />
    <path d="M72 20 58 48l-6-8-8 10 14-4 10 8 6-14 12 12Z" fill="#a8b788" />
    <path d="M44 30l-6 10 6-3 4 5Z" fill="#f4efe4" />
    <path d="M72 20l-5 9 5-2 4 4Z" fill="#f4efe4" />
    {[[50, 66], [64, 58], [78, 70], [60, 76]].map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r="7" fill="#f6d57a" opacity="0.35" className="glow" style={{ animationDelay: `${i * 0.4}s` }} />
        <path d={`M${x} ${y + 4}v-6m0 0c-3-1-4-3-4-5 2 0 4 2 4 5Zm0 0c3-1 4-3 4-5-2 0-4 2-4 5Z`} stroke="#4f7a3a" strokeWidth="1.6" fill="#7fae5c" />
      </g>
    ))}
    <path d="M72 20V6" stroke="#8e3f2a" strokeWidth="1.6" />
    <path d="M72 6c4-1 6 1 10 0-1 2-1 4 0 6-4 1-6-1-10 0Z" fill="#d9822b" />
  </svg>
);

/** Temple bell on a chain. */
export const TempleBell = ({ className }: P) => (
  <svg viewBox="0 0 60 100" className={className} aria-hidden>
    <path d="M30 0v30" stroke="#b8954a" strokeWidth="2" strokeDasharray="4 3" />
    <g className="swing" style={{ transformOrigin: "30px 30px" }}>
      <circle cx="30" cy="33" r="4" fill="none" stroke="#b8954a" strokeWidth="2.5" />
      <path d="M30 36c-11 0-15 10-15 22 0 6-3 9-6 11h42c-3-2-6-5-6-11 0-12-4-22-15-22Z" fill="#c9a24f" />
      <path d="M17 58c2-12 6-18 13-19" stroke="#e8cd85" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M9 69h42" stroke="#9c7a35" strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="75" r="4" fill="#9c7a35" />
    </g>
  </svg>
);

/** Lotus on still water. */
export const Lotus = ({ className }: P) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden>
    <ellipse cx="60" cy="68" rx="50" ry="8" fill="#e6ece4" />
    <path d="M22 66c10-3 20-3 30 0M70 66c10-3 20-3 30 0" stroke="#b9c9b4" strokeWidth="2" fill="none" strokeLinecap="round" />
    <ellipse cx="34" cy="64" rx="14" ry="4" fill="#8fae7f" />
    <path d="M60 62c-6-8-6-20 0-30 6 10 6 22 0 30Z" fill="#f2a7b4" />
    <path d="M60 62c-12-2-20-12-22-24 12 2 20 12 22 24Z" fill="#ec8fa0" />
    <path d="M60 62c12-2 20-12 22-24-12 2-20 12-22 24Z" fill="#ec8fa0" />
    <path d="M60 63c-16 2-26-4-32-12 12-2 24 2 32 12ZM60 63c16 2 26-4 32-12-12-2-24 2-32 12Z" fill="#f6c2cb" />
    <circle cx="60" cy="56" r="3" fill="#f6d57a" />
  </svg>
);

/** Banner art: a lit diya on a lotus (opening invocation). */
export const InvocationArt = ({ className }: P) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden>
    <circle cx="60" cy="34" r="30" fill="#f6d57a" opacity="0.18" />
    <path d="M60 8c6 9 8 14 8 18a8 8 0 0 1-16 0c0-4 2-9 8-18Z" fill="#f2b04a" className="flicker" style={{ transformOrigin: "60px 34px" }} />
    <path d="M60 18c2.5 4 3.5 6.5 3.5 8a3.5 3.5 0 0 1-7 0c0-1.5 1-4 3.5-8Z" fill="#fde7b0" />
    <path d="M34 38h52c-3 12-13 18-26 18s-23-6-26-18Z" fill="#d06a45" />
    <path d="M32 38h56" stroke="#a24a2e" strokeWidth="3" strokeLinecap="round" />
    <path d="M60 72c-10 0-24-4-30-12 10-2 22 0 30 8 8-8 20-10 30-8-6 8-20 12-30 12Z" fill="#ec8fa0" />
  </svg>
);

/** Banner art: temple shikhara with flag and rising sun (the Chaupais). */
export const TempleArt = ({ className }: P) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden>
    <circle cx="88" cy="40" r="20" fill="#f6d57a" opacity="0.5" />
    <path d="M60 4v10" stroke="#fde7b0" strokeWidth="2" />
    <path d="M60 4c6-1 8 2 14 0-1 3-1 5 0 8-6 2-8-1-14 0Z" fill="#f2b04a" />
    <path d="M60 14 44 44h32Z" fill="#e7b46a" />
    <path d="M52 30h16M49 37h22" stroke="#c48a3e" strokeWidth="2" />
    <path d="M38 44h44v32H38Z" fill="#d99b54" />
    <path d="M54 76V60a6 6 0 0 1 12 0v16Z" fill="#7a3b26" />
    <path d="M30 76h60" stroke="#c48a3e" strokeWidth="3" strokeLinecap="round" />
    <path d="M22 52 30 40l8 12Z M82 52l8-12 8 12Z" fill="#e7b46a" opacity="0.8" />
  </svg>
);
