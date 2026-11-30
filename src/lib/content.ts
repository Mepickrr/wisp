import chalisa from "@/content/hanuman-chalisa.json";
import audio from "@/content/hanuman-chalisa.audio.json";

export type Line = { devanagari: string; roman: string };
export type Verse = {
  id: string;
  kind: "doha" | "chaupai";
  number: number;
  group: "opening" | "chaupai" | "closing";
  image?: { src: string; width: number; height: number; alt: string };
  emblem?: string;
  lines: Line[];
  meaning: { en: string; hi: string };
};
export type Timing = { start: number; end: number };

export const text = chalisa;
export const verses = chalisa.verses as Verse[];
export const getVerse = (id: string) => verses.find((v) => v.id === id);

export const verseLabel = (v: Verse) =>
  `${v.kind === "doha" ? "Doha" : "Chaupai"} ${v.number}`;

export const lineKey = (verseId: string, line: number) => `${verseId}:${line}`;

// Words as the evaluator and the UI see them: punctuation dropped, hyphens split.
export const words = (s: string) =>
  s
    .replace(/[।॥,.!?;:"'()]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter(Boolean);

export const AUDIO_SRC = audio.full;
/** Pre-cut clip for a line ("verseId:lineIndex") or whole verse ("verseId"), if generated. */
export const getClip = (key: string): string | undefined => (audio.clips as Record<string, string>)[key];
const TIMINGS_KEY = "wisp.timings";

/** Timings from the config file, overridden by ones captured locally at /timings. */
export function getTimings(): Record<string, Timing> {
  let local: Record<string, Timing> = {};
  try {
    local = JSON.parse(localStorage.getItem(TIMINGS_KEY) || "{}");
  } catch {}
  return { ...(audio.lines as Record<string, Timing>), ...local };
}

export function saveLocalTimings(t: Record<string, Timing>) {
  localStorage.setItem(TIMINGS_KEY, JSON.stringify(t));
}

export function verseTiming(t: Record<string, Timing>, v: Verse): Timing | null {
  const first = t[lineKey(v.id, 0)];
  const last = t[lineKey(v.id, v.lines.length - 1)];
  return first && last ? { start: first.start, end: last.end } : null;
}

type WordSpan = [start: number, end: number];
/** Per-word [start, end] for a line on the full recording's timeline (from forced alignment). */
const WORDS = audio.words as unknown as Record<string, WordSpan[]>;
export const wordTimings = (key: string): WordSpan[] | undefined => WORDS[key];

// When each line is actually being sung, from the word timings: from its first word until
// the next line starts (held notes run on), but at most 1.5 s past its last word.
const sungSpans: Record<string, Timing> = (() => {
  const entries = Object.entries(WORDS)
    .filter(([, ws]) => ws.length)
    .sort((a, b) => a[1][0][0] - b[1][0][0]);
  return Object.fromEntries(
    entries.map(([key, ws], i) => {
      const next = entries[i + 1]?.[1][0][0] ?? Infinity;
      return [key, { start: ws[0][0], end: Math.min(ws[ws.length - 1][1] + 1.5, next) }];
    }),
  );
})();

/** Is line `key` being sung at time t? Uses word timings, else the line's own timing. */
export const isSung = (key: string, t: number, fallback?: Timing) => {
  const span = sungSpans[key] ?? fallback;
  return !!span && t >= span.start && t < span.end;
};

/**
 * The word being sung at time t: the last word that has started, so the highlight
 * stays on a word through held vowels and short pauses. -1 before the line starts.
 */
export function activeWord(key: string, t: number): number {
  const ws = wordTimings(key);
  const LEAD = 0.05; // repaint lands slightly after the sound; lead a touch to feel in sync
  if (!ws?.length || t + LEAD < ws[0][0]) return -1;
  let i = 0;
  while (i + 1 < ws.length && ws[i + 1][0] <= t + LEAD) i++;
  return i;
}
