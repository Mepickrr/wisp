"use client";
import { useSyncExternalStore } from "react";
import { verses, type Verse } from "./content";

export const PASS = 80; // recitation-match score that counts as a successful line
export type Stage = 1 | 2 | 3 | 4;
export const STAGES: Record<Stage, { name: string; hint: string }> = {
  1: { name: "Guided", hint: "Read along while the reference plays" },
  2: { name: "Practice", hint: "Text visible, you recite on your own" },
  3: { name: "Memory", hint: "Some words hidden, recall them" },
  4: { name: "Independent", hint: "Whole verse hidden, recite from memory" },
};

export type Attempt = {
  id: string;
  at: number;
  verseId: string;
  lines: number[]; // line indexes covered by this attempt
  lineScores: number[]; // score per covered line
  score: number;
  stage: Stage;
  transcript: string;
  missed: string[]; // reference words not recognised (missing or substituted)
  durationMs: number;
  source: "speech" | "typed";
};
type State = { attempts: Attempt[]; stage: Record<string, Stage>; lastVerse?: string; goal?: number };

const KEY = "wisp.progress.v1";
const EMPTY: State = { attempts: [], stage: {} };
let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {}
}
function set(update: (s: State) => State) {
  load(); // a page may write before anything has read the store
  state = update(state);
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function useProgress(): State {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => (load(), state),
    () => EMPTY,
  );
}

export const addAttempts = (list: Omit<Attempt, "id" | "at">[]) =>
  set((state) => ({
    ...state,
    lastVerse: list[list.length - 1]?.verseId ?? state.lastVerse,
    attempts: [
      ...state.attempts,
      ...list.map((a) => ({ ...a, id: crypto.randomUUID(), at: Date.now() })),
    ],
  }));
export const setStage = (verseId: string, stage: Stage) =>
  set((state) => ({ ...state, stage: { ...state.stage, [verseId]: stage }, lastVerse: verseId }));
export const resetProgress = () => set(() => EMPTY);
/** Current attempts, read outside React (e.g. right after addAttempts). */
export const getAttempts = () => (load(), state.attempts);
export const setGoal = (goal: number) => set((state) => ({ ...state, goal }));

/* ---------- derived learning state ---------- */

export type Status = "not-started" | "learning" | "practising" | "completed" | "needs-revision";
export const STATUS_LABEL: Record<Status, string> = {
  "not-started": "Not started",
  learning: "Learning",
  practising: "Practising",
  completed: "Completed",
  "needs-revision": "Needs revision",
};

const WEEK = 7 * 24 * 3600 * 1000;

export function verseState(v: Verse, attempts: Attempt[]) {
  const mine = attempts.filter((a) => a.verseId === v.id);
  // A line "pass" = recognised ≥ PASS while practising without the reference (stage ≥ 2).
  const passes = v.lines.map(
    (_, li) =>
      mine.filter((a) => a.stage >= 2 && (a.lineScores[a.lines.indexOf(li)] ?? 0) >= PASS).length,
  );
  const independent = mine.some((a) => a.stage === 4 && a.lines.length === v.lines.length && a.score >= PASS);
  // Mastery needs repetition: every line passed twice, or one full independent recall.
  const mastered = independent || passes.every((p) => p >= 2);
  const last = mine[mine.length - 1];
  const progress = mastered ? 1 : passes.reduce((a, p) => a + Math.min(p, 2), 0) / (2 * v.lines.length);
  const scores = mine.map((a) => a.score);

  let status: Status = "not-started";
  if (mastered) status = last.score < 60 || Date.now() - last.at > WEEK ? "needs-revision" : "completed";
  else if (passes.some((p) => p > 0)) status = "practising";
  else if (mine.length) status = "learning";

  return {
    status,
    // Opens the next verse: every line recited well once (mastery still needs two).
    unlocksNext: mastered || passes.every((p) => p >= 1),
    progress,
    passes,
    independent,
    attempts: mine.length,
    best: scores.length ? Math.max(...scores) : 0,
    avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    last,
  };
}

export type VerseState = ReturnType<typeof verseState>;

/** Words missed in at least `min` attempts, most-missed first. */
export function difficultWords(attempts: Attempt[], min = 2) {
  const count = new Map<string, number>();
  attempts.forEach((a) => new Set(a.missed).forEach((w) => count.set(w, (count.get(w) ?? 0) + 1)));
  return [...count].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]);
}

/** Every verse with its learning state and whether it's unlocked on the path. */
export function pathStates(attempts: Attempt[]) {
  const states = verses.map((v) => ({ verse: v, ...verseState(v, attempts) }));
  return states.map((s, i) => ({ ...s, unlocked: i === 0 || states[i - 1].unlocksNext || s.attempts > 0 }));
}
export type PathState = ReturnType<typeof pathStates>[number];

export function overview(attempts: Attempt[]) {
  const states = pathStates(attempts);
  const done = (kind: Verse["kind"]) =>
    states.filter((s) => s.verse.kind === kind && (s.status === "completed" || s.status === "needs-revision")).length;
  const practisedLines = new Set(attempts.flatMap((a) => a.lines.map((l) => `${a.verseId}:${l}`)));
  const scores = attempts.map((a) => a.score);
  return {
    states,
    dohasDone: done("doha"),
    chaupaisDone: done("chaupai"),
    linesPractised: practisedLines.size,
    totalLines: verses.reduce((a, v) => a + v.lines.length, 0),
    overall: Math.round((100 * states.reduce((a, s) => a + s.progress, 0)) / states.length),
    best: scores.length ? Math.max(...scores) : 0,
    avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    practiceMs: attempts.reduce((a, x) => a + x.durationMs, 0),
    independentRecalls: states.filter((s) => s.independent).length,
  };
}
