// Boondi ladoo — Hanuman ji's prasad — used as the unit of a streak: one ladoo per day.
import { useId } from "react";

export function Ladoo({ size = 40, className = "", style }: { size?: number; className?: string; style?: React.CSSProperties }) {
  const id = `ladoo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // Boondi pearls: a fixed scatter so every ladoo looks hand-rolled but renders identically on server and client.
  const pearls = [[14, 13], [21, 10], [28, 13], [11, 20], [18, 18], [25, 17], [31, 21], [14, 27], [21, 25], [28, 28], [19, 32], [26, 34], [12, 33], [33, 29], [23, 21]];
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={id} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffcf6b" />
          <stop offset="55%" stopColor="#f29a2e" />
          <stop offset="100%" stopColor="#c8661a" />
        </radialGradient>
      </defs>
      <ellipse cx="22" cy="40" rx="13" ry="2.6" fill="#000" opacity="0.12" />
      <circle cx="22" cy="22" r="17" fill={`url(#${id})`} />
      {pearls.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.1" fill="#ffd98a" opacity={0.55 + (i % 3) * 0.12} />
      ))}
      <circle cx="16" cy="13" r="4" fill="#fff4d6" opacity="0.55" />
      {/* a sliver of varq and a cashew-coloured chironji on top */}
      <path d="M20 6.5c1.5-.8 3.2-.8 4.6 0" stroke="#fff8e6" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="27" cy="9" rx="1.8" ry="1.1" fill="#8a5a2b" transform="rotate(-25 27 9)" />
    </svg>
  );
}

/** An empty spot on the thali for a ladoo not yet earned. */
export const LadooSlot = ({ size = 40, label }: { size?: number; label?: string }) => (
  <span className="grid place-items-center rounded-full border-2 border-dashed border-[#d6b46a] text-[10px] font-bold text-[#b08a3a]" style={{ width: size * 0.86, height: size * 0.86 }}>
    {label}
  </span>
);
