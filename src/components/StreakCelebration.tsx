"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_GOAL, demoStreak, journey, markStreakCelebrated, shouldCelebrateStreak, streakCopy, type Journey } from "@/lib/journey";
import { getAttempts, useProgress } from "@/lib/progress";
import { Ladoo, LadooSlot } from "./Ladoo";

const MAX_ON_THALI = 7;

/** Pyramid rows (bottom first): 4, then 3, then 1 — so the ladoos look piled on the plate. */
function rows<T>(items: T[]) {
  const caps = [4, 3, 1];
  const out: T[][] = [];
  let i = 0;
  for (const c of caps) {
    if (i >= items.length) break;
    out.push(items.slice(i, i + c));
    i += c;
  }
  return out;
}

/**
 * Daily streak celebration on the path: once a day, only for 2+ day streaks.
 * Each day of the streak is a ladoo on a brass thali.
 */
export function StreakCelebration({ continueHref }: { continueHref: string }) {
  const p = useProgress();
  const [j, setShown] = useState<Journey | null>(null);
  const open = !!j;
  const setOpen = (o: boolean) => !o && setShown(null);
  const dialog = useRef<HTMLDivElement>(null);

  // Decide once on mount, from saved progress (read directly: the first render
  // during hydration still has empty progress). Real streak first, else the demo.
  useEffect(() => {
    const real = journey(getAttempts(), p.goal ?? DEFAULT_GOAL);
    if (shouldCelebrateStreak(real)) {
      setShown(real);
      markStreakCelebrated();
    } else setShown(demoStreak(real));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    dialog.current?.focus(); // focus the dialog (not the button) so no outline flashes on open
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!j) return null;
  const c = streakCopy(j);
  const earned = Math.min(j.streak, MAX_ON_THALI);
  const items = [...Array.from({ length: earned }, (_, i) => ({ kind: "ladoo" as const, i })), ...(j.practisedToday ? [] : [{ kind: "slot" as const, i: earned }])];
  const extra = j.streak - earned;
  const rowCount = rows(items).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center" onClick={() => setOpen(false)}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="streak-title"
        onClick={(e) => e.stopPropagation()}
        className="slideup relative w-full max-w-md outline-none overflow-hidden rounded-t-[2rem] bg-card px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-7 text-center shadow-2xl sm:rounded-[2rem]"
      >
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#ffd98a] opacity-40 blur-3xl" />
        <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-3 text-2xl text-muted">×</button>

        <p className="deva relative text-lg font-bold text-saffron">{c.eyebrow}</p>
        <div className="relative mt-1 flex items-center justify-center gap-2">
          <span className="text-6xl font-extrabold tabular-nums text-terracotta">{j.streak}</span>
          <span className="text-left text-sm font-semibold leading-tight text-muted">day<br />streak</span>
        </div>
        <h2 id="streak-title" className="relative mt-2 text-xl font-bold">{c.title}</h2>
        <p className="relative mx-auto mt-1 max-w-xs text-sm text-muted">{c.body}</p>

        {/* The thali */}
        <div className="relative mx-auto mt-5 w-72" style={{ height: 30 + rowCount * 42 }}>
          <div className="absolute inset-x-0 bottom-0 h-14 rounded-[50%] bg-gradient-to-b from-[#e9c77a] to-[#b98c3c] shadow-[0_6px_0_#94702c]" />
          <div className="absolute inset-x-5 bottom-3 h-9 rounded-[50%] bg-gradient-to-b from-[#f6dc9a] to-[#d9b260]" />
          <div className="absolute inset-x-0 bottom-6 flex flex-col-reverse items-center">
            {rows(items).map((row, r) => (
              <div key={r} className="flex justify-center" style={{ marginBottom: r ? -14 : 0 }}>
                {row.map((it) =>
                  it.kind === "ladoo" ? (
                    <span key={it.i} className="ladoo-drop relative -mx-0.5" style={{ animationDelay: `${150 + it.i * 110}ms` }}>
                      <Ladoo size={46} />
                      {it.i === earned - 1 && j.practisedToday && <span className="sparkle absolute -right-1 -top-1 text-sm text-gold">✦</span>}
                    </span>
                  ) : (
                    <span key="slot" className="ladoo-drop pulse-ring -mx-0.5 grid h-[46px] w-[46px] place-items-center rounded-full" style={{ animationDelay: `${150 + it.i * 110}ms` }}>
                      <LadooSlot size={46} label="+1" />
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
          {extra > 0 && <span className="absolute -right-2 bottom-12 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-ivory">+{extra} more</span>}
        </div>

        <p className="mt-4 text-sm font-medium">{c.today}</p>
        {c.special && <p className="mt-1 text-xs text-saffron">{c.special}</p>}

        {c.next && (
          <div className="mx-auto mt-4 max-w-xs">
            <div className="h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gradient-to-r from-saffron to-gold" style={{ width: `${Math.round(c.nextProgress * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted">{c.next}</p>
          </div>
        )}

        <div className="mt-6 space-y-2">
          {j.practisedToday ? (
            <button onClick={() => setOpen(false)} className="w-full rounded-2xl bg-terracotta py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow-[0_4px_0_#8e3f2a] active:translate-y-1 active:shadow-none">
              Keep going
            </button>
          ) : (
            <Link href={continueHref} onClick={() => setOpen(false)} className="block w-full rounded-2xl bg-terracotta py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow-[0_4px_0_#8e3f2a] active:translate-y-1 active:shadow-none">
              Add today&apos;s ladoo
            </Link>
          )}
          {!j.practisedToday && <button onClick={() => setOpen(false)} className="w-full py-2 text-sm font-semibold text-muted">Maybe later</button>}
        </div>
      </div>
    </div>
  );
}
