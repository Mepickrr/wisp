import chalisa from "@/content/hanuman-chalisa.json";
import audio from "@/content/hanuman-chalisa.audio.json";

export type Line = { devanagari: string; roman: string };
export type Verse = {
  id: string;
  kind: "doha" | "chaupai";
  number: number;
  group: "opening" | "chaupai" | "closing";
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
