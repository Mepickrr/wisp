"use client";
import { useEffect, useState } from "react";

const COLORS = ["#f2a33a", "#f6c445", "#e8772e", "#f9d86b"];

/** A brief shower of marigold petals (pushp varsha). Re-runs whenever `burst` changes. */
export function PetalShower({ burst }: { burst: number }) {
  const [petals, setPetals] = useState<{ id: number; left: number; delay: number; dur: number; drift: number; spin: number; color: string; size: number }[]>([]);
  useEffect(() => {
    if (!burst) return;
    setPetals(
      Array.from({ length: 36 }, (_, i) => ({
        id: burst * 100 + i,
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.6,
        drift: (Math.random() - 0.5) * 120,
        spin: (Math.random() - 0.5) * 900,
        color: COLORS[i % COLORS.length],
        size: 8 + Math.random() * 8,
      })),
    );
    const t = setTimeout(() => setPetals([]), 4500);
    return () => clearTimeout(t);
  }, [burst]);
  if (!petals.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {petals.map((p) => (
        <svg key={p.id} viewBox="0 0 10 14" className="petal" width={p.size} height={p.size * 1.4}
          style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ["--drift" as string]: `${p.drift}px`, ["--spin" as string]: `${p.spin}deg` }}>
          <path d="M5 0C9 4 9 10 5 14 1 10 1 4 5 0Z" fill={p.color} />
        </svg>
      ))}
    </div>
  );
}
