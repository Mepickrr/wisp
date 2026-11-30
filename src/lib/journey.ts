// Habit features (streak, daily goal, milestones, celebrations), all derived from the
// attempt history. Deliberately non-competitive: no leaderboards, no lives, no points.
import { verseLabel, verses } from "./content";
import { PASS, pathStates, type Attempt } from "./progress";

export const GOALS = [
  { n: 3, name: "Gentle" },
  { n: 5, name: "Steady" },
  { n: 10, name: "Devoted" },
];
export const DEFAULT_GOAL = 5;

const DAY = 24 * 3600 * 1000;
export const dayKey = (t: number | Date) => new Date(t).toLocaleDateString("en-CA"); // YYYY-MM-DD, local
const prevDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12);
const weekKey = (d: Date) => dayKey(new Date(d.getTime() - ((d.getDay() + 6) % 7) * DAY)); // Monday of d's week

/**
 * Consecutive practice days ending at `end`. One missed day per calendar week is
 * forgiven automatically (a "rest day"), as long as you practised the day before it.
 * Today doesn't break the streak until it's over.
 */
function streakAt(days: Set<string>, end: Date) {
  let d = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 12);
  if (!days.has(dayKey(d))) d = prevDay(d);
  let count = 0;
  const restWeeks = new Set<string>();
  const restDays: string[] = [];
  for (;;) {
    if (days.has(dayKey(d))) count++;
    else if (!restWeeks.has(weekKey(d)) && days.has(dayKey(prevDay(d)))) {
      restWeeks.add(weekKey(d));
      restDays.push(dayKey(d));
    } else break;
    d = prevDay(d);
  }
  return { count, restDays };
}

export function journey(attempts: Attempt[], goal = DEFAULT_GOAL, now = new Date()) {
  const days = new Set(attempts.map((a) => dayKey(a.at)));
  const today = dayKey(now);
  const { count: streak, restDays } = streakAt(days, now);
  const longest = Math.max(0, ...[...days].map((k) => streakAt(days, new Date(k + "T12:00:00")).count));
  const todayCount = attempts.filter((a) => dayKey(a.at) === today).length;

  // The last 7 days, ending today, so the strip always agrees with the streak.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i, 12);
    const k = dayKey(d);
    return {
      key: k,
      label: d.toLocaleDateString("en", { weekday: "narrow" }),
      state: days.has(k) ? "done" : restDays.includes(k) ? "rest" : k === today ? "today" : "missed",
    } as const;
  });

  return { streak, longest, practisedToday: days.has(today), todayCount, goal, goalMet: todayCount >= goal, week };
}
export type Journey = ReturnType<typeof journey>;

/* ---------- milestones ---------- */

type Milestone = { id: string; title: string; detail: string; earned: (a: Attempt[], j: Journey) => boolean };
const learnt = (a: Attempt[]) => pathStates(a).filter((s) => s.status === "completed" || s.status === "needs-revision");

export const MILESTONES: Milestone[] = [
  { id: "first", title: "First recitation", detail: "Recite any line", earned: (a) => a.length > 0 },
  { id: "line", title: "First clear line", detail: `Recite a line at ${PASS}% or more`, earned: (a) => a.some((x) => x.stage >= 2 && x.lineScores.some((s) => s >= PASS)) },
  { id: "dohas", title: "Opening Dohas", detail: "Learn both opening Dohas", earned: (a) => learnt(a).filter((s) => s.verse.kind === "doha").length >= 2 },
  { id: "chaupai", title: "First Chaupai", detail: "Learn a Chaupai", earned: (a) => learnt(a).some((s) => s.verse.kind === "chaupai") },
  { id: "memory", title: "From the heart", detail: "Recite a verse from memory", earned: (a) => pathStates(a).some((s) => s.independent) },
  { id: "perfect", title: "Every word", detail: "100% on both lines of a verse", earned: (a) => a.some((x) => x.score === 100 && x.lines.length > 1) },
  { id: "streak3", title: "3-day streak", detail: "Practise three days running", earned: (_, j) => j.longest >= 3 },
  { id: "streak7", title: "7-day streak", detail: "A full week of practice", earned: (_, j) => j.longest >= 7 },
  { id: "streak21", title: "21-day streak", detail: "A habit is forming", earned: (_, j) => j.longest >= 21 },
  { id: "dawn", title: "Brahma muhurta", detail: "Practise between 4 and 6 am", earned: (a) => a.some((x) => [4, 5].includes(new Date(x.at).getHours())) },
  { id: "all", title: "All verses so far", detail: `Learn all ${verses.length} verses added`, earned: (a) => learnt(a).length === verses.length },
];

export const earnedMilestones = (a: Attempt[], j: Journey) => MILESTONES.filter((m) => m.earned(a, j));

/* ---------- celebrations: what an attempt just achieved ---------- */

export type Celebration = { title: string; detail?: string; href?: string; cta?: string };

export function celebrations(before: Attempt[], after: Attempt[], goal = DEFAULT_GOAL): Celebration[] {
  const out: Celebration[] = [];
  const b = pathStates(before), a = pathStates(after);
  const jb = journey(before, goal), ja = journey(after, goal);
  a.forEach((s, i) => {
    const was = b[i];
    const done = (x: typeof s) => x.status === "completed" || x.status === "needs-revision";
    if (done(s) && !done(was)) out.push({ title: `${verseLabel(s.verse)} learnt`, detail: "You can recite it clearly, again and again." });
    if (s.unlocked && !was.unlocked) out.push({ title: `${verseLabel(s.verse)} unlocked`, detail: "The next verse on your path is open.", href: `/learn/${s.verse.id}`, cta: "Continue" });
  });
  if (!jb.practisedToday && ja.practisedToday)
    out.push({ title: ja.streak > 1 ? `${ja.streak}-day streak` : "Your diya is lit for today", detail: ja.streak > 1 ? "Practice every day keeps it glowing." : "Come back tomorrow to start a streak." });
  if (!jb.goalMet && ja.goalMet) out.push({ title: "Daily goal reached", detail: `${ja.goal} recitations today.` });
  const earnedBefore = new Set(earnedMilestones(before, jb).map((m) => m.id));
  earnedMilestones(after, ja)
    .filter((m) => !earnedBefore.has(m.id) && !["first"].includes(m.id))
    .forEach((m) => out.push({ title: `Milestone: ${m.title}`, detail: m.detail }));
  return out;
}

/* ---------- streak celebration (shown once a day on the path) ---------- */

const STREAK_MARKS = [
  { n: 3, name: "a three-day run" },
  { n: 7, name: "a full week" },
  { n: 11, name: "eleven days" },
  { n: 21, name: "21 days" },
  { n: 40, name: "a Chalisa of days" },
  { n: 108, name: "a full mala of 108" },
];

const SEEN_KEY = "wisp.streakCelebrated";

/** Celebrate once per day, only when there is a real streak (2+ days) to celebrate. */
export function shouldCelebrateStreak(j: Journey, now = new Date()) {
  if (j.streak < 2) return false;
  try {
    return localStorage.getItem(SEEN_KEY) !== dayKey(now);
  } catch {
    return false;
  }
}
export const markStreakCelebrated = (now = new Date()) => {
  try {
    localStorage.setItem(SEEN_KEY, dayKey(now));
  } catch {}
};

/**
 * DEMO MODE — every new browser session (tab/window) that opens the path sees a
 * "Day 2" ladoo celebration once, even without real practice history.
 * Real streaks take precedence. Set to null to switch the demo off.
 */
export const DEMO_STREAK: number | null = 2;
const DEMO_KEY = "wisp.demoStreakShown";

export function demoStreak(j: Journey): Journey | null {
  if (!DEMO_STREAK || j.streak >= 2) return null;
  try {
    if (sessionStorage.getItem(DEMO_KEY)) return null;
    sessionStorage.setItem(DEMO_KEY, "1");
  } catch {
    return null;
  }
  return { ...j, streak: DEMO_STREAK, practisedToday: false };
}

export function streakCopy(j: Journey, now = new Date()) {
  const s = j.streak;
  const day = now.getDay(); // 2 = Tuesday (Mangalvar), 6 = Saturday (Shanivar): Hanuman ji's days
  const [title, body] =
    s >= 108 ? [`${s} days — a full mala`, "One hundred and eight days of practice. Like beads on a mala, every day has counted."]
    : s >= 40 ? [s === 40 ? "A Chalisa of days" : `${s} days and counting`, "Forty days of practice — one for every Chaupai. This is something truly special."]
    : s >= 21 ? [`${s} days. It's a habit now.`, "Three weeks of showing up. The verses are becoming a part of your day."]
    : s >= 11 ? [`${s}-day streak`, "Steady, patient practice — exactly how the Chalisa settles into memory."]
    : s >= 7 ? [s === 7 ? "A full week!" : `${s} days strong`, "Seven days of showing up. The words are starting to live in you."]
    : s >= 3 ? [`${s} days in a row`, "Your practice is finding its rhythm. Keep the ladoos coming."]
    : ["Two days in a row!", "Coming back is the hardest part — and you did it. Your thali has its second ladoo."];
  const special = day === 2 ? "It's Mangalvar, Hanuman ji's day — a beautiful day to recite." : day === 6 ? "It's Shanivar — a lovely day to sit with the Chalisa." : null;
  // The nearest milestone still ahead of the current streak.
  const next = STREAK_MARKS.find((m) => m.n > s) ?? null;
  const toNext = next ? next.n - s : 0;
  return {
    eyebrow: s >= 7 ? "अद्भुत!" : "शाबाश!",
    title,
    body,
    special,
    today: j.practisedToday
      ? "Today's ladoo is already on your thali."
      : next && toNext === 1
        ? `Recite one line today to make it ${next.name}.`
        : "Recite one line today to add a fresh ladoo.",
    next: next && !(toNext === 1 && !j.practisedToday) ? `${toNext} more ${toNext === 1 ? "ladoo" : "ladoos"} to ${next.name}` : null,
    nextProgress: next ? s / next.n : 1,
  };
}
