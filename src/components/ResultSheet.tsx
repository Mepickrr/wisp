"use client";
import { PASS } from "@/lib/progress";

const TONES = {
  good: { bg: "#e4eedf", fg: "#3f6a3a", btn: "#5f8f55", shadow: "#46703e", words: [["शाबाश!", "Excellent"], ["बहुत बढ़िया!", "Beautifully recited"], ["अद्भुत!", "Wonderful"]] },
  almost: { bg: "#fbf0dc", fg: "#8a5a17", btn: "#d9822b", shadow: "#a8611c", words: [["लगभग!", "Almost there"], ["बढ़िया प्रयास!", "Good effort"]] },
  low: { bg: "#f6e6e0", fg: "#9b4630", btn: "#b5543a", shadow: "#8e3f2a", words: [["कोई बात नहीं", "Keep going — listen once more"], ["धीरे-धीरे", "Step by step"]] },
};

/** Duolingo-style result sheet: slides up after each attempt with one clear next action. */
export function ResultSheet({ score, combo, seed, primary, onRetry, onClose }: {
  score: number;
  combo: number;
  seed: number;
  primary?: { label: string; onClick: () => void };
  onRetry: () => void;
  onClose: () => void;
}) {
  const tone = score >= PASS ? TONES.good : score >= 50 ? TONES.almost : TONES.low;
  const [hi, en] = tone.words[seed % tone.words.length];
  return (
    <div className="slideup fixed inset-x-0 bottom-0 z-40 border-t-2 border-black/5 pb-[env(safe-area-inset-bottom)]" style={{ background: tone.bg }}>
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start justify-between gap-3" style={{ color: tone.fg }}>
          <div>
            <p className="deva text-2xl font-bold leading-tight">{hi}</p>
            <p className="text-sm font-semibold">{en} · {score}% match</p>
            {combo >= 2 && <p className="mt-1 inline-block rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-bold">✦ {combo} clear in a row</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="px-1 text-2xl leading-none sm:hidden">×</button>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          {score >= PASS && <button className="btn" onClick={onRetry}>Again</button>}
          <button
            onClick={primary?.onClick ?? onRetry}
            className="flex-1 rounded-2xl px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition active:translate-y-1"
            style={{ background: tone.btn, boxShadow: `0 4px 0 ${tone.shadow}` }}
          >
            {primary?.label ?? "Try again"}
          </button>
          <button onClick={onClose} aria-label="Close" className="hidden px-2 text-xl sm:block" style={{ color: tone.fg }}>×</button>
        </div>
      </div>
    </div>
  );
}
