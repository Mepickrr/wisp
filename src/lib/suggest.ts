// Deterministic practice suggestions from real attempt history. Kept as plain
// rules so an LLM tutor could replace `suggest` later with the same inputs/outputs.
import { verses, verseLabel, type Verse } from "./content";
import { PASS, verseState, type Attempt, type Stage } from "./progress";

export type Action =
  | { type: "line"; line: number }
  | { type: "verse" }
  | { type: "slow" }
  | { type: "stage"; stage: Stage }
  | { type: "open"; href: string };
export type Suggestion = { text: string; action?: Action; actionLabel?: string };

/** Suggestions for the verse the learner is working on, given the scope they just practised. */
export function suggestForVerse(v: Verse, attempts: Attempt[], lines: number[]): Suggestion[] {
  const mine = attempts.filter((a) => a.verseId === v.id);
  const scope = mine.filter((a) => a.lines.join() === lines.join());
  const last = scope[scope.length - 1];
  if (!last) return [];
  const prev = scope[scope.length - 2];
  const st = verseState(v, attempts);
  const out: Suggestion[] = [];
  const whole = lines.length === v.lines.length;

  if (st.status === "completed" && last.score >= PASS) {
    out.push(
      st.independent
        ? { text: "Wonderful! You've completed this verse, including reciting it from memory." }
        : {
            text: "Wonderful! You've completed this verse. Try reciting both lines together without looking.",
            action: { type: "stage", stage: 4 },
            actionLabel: "Recite from memory",
          },
    );
    const next = verses[verses.indexOf(v) + 1];
    if (next) out.push({ text: `Ready for ${verseLabel(next)}?`, action: { type: "open", href: `/learn/${next.id}` }, actionLabel: "Next verse" });
    return out;
  }

  if (last.stage === 1 && last.score >= PASS && st.status !== "completed")
    out.push({ text: "Nice — you can follow along. Move to the Practice stage to recite on your own; those attempts count towards learning the verse.", action: { type: "stage", stage: 2 }, actionLabel: "Go to Practice" });

  const repeated = prev ? last.missed.filter((w) => prev.missed.includes(w)) : [];
  if (repeated.length)
    out.push({
      text: `You've missed "${repeated.slice(0, 3).join(", ")}" in your last two attempts. Listen to the line again, paying attention to ${repeated.length > 1 ? "those words" : "that word"}, then try once more.`,
      action: { type: "slow" },
      actionLabel: "Listen slowly",
    });

  if (!whole && last.score >= PASS) {
    const nextLine = v.lines.findIndex((_, li) => st.passes[li] === 0);
    if (nextLine >= 0 && nextLine !== lines[0])
      out.push({ text: `Great progress! You've got line ${lines[0] + 1}. Let's move to line ${nextLine + 1}.`, action: { type: "line", line: nextLine }, actionLabel: `Practise line ${nextLine + 1}` });
    else if (nextLine < 0)
      out.push({ text: "Both lines recognised. Now put them together.", action: { type: "verse" }, actionLabel: "Practise both lines" });
    else out.push({ text: "Well recited. Repeat it once more to make it stick — mastery needs two good attempts." });
  }

  const lowWhole = scope.filter((a) => a.score < 60).length >= 2;
  if (whole && lowWhole)
    out.push({ text: "Let's break this verse into smaller parts. Practise each line separately before combining them.", action: { type: "line", line: 0 }, actionLabel: "Practise line 1" });

  const recent = scope.slice(-3);
  if (recent.length === 3 && recent.every((a) => a.score < 60) && !repeated.length)
    out.push({ text: "This section seems to need more practice. Try listening once at a slower speed.", action: { type: "slow" }, actionLabel: "Listen slowly" });

  if (!out.length && last.score < PASS)
    out.push({ text: last.score >= 50 ? "Almost there! Listen once more and focus on the highlighted words." : "Take your time. Listen to the line, then recite it along with the text." });
  return out;
}

/** The single best next step across the whole Chalisa (dashboard / welcome). */
export function nextStep(attempts: Attempt[]): Suggestion {
  const states = verses.map((v) => ({ v, s: verseState(v, attempts) }));
  const done = states.filter((x) => x.s.status === "completed" || x.s.status === "needs-revision");
  const revise = states.filter((x) => x.s.status === "needs-revision");
  if (done.length === verses.length)
    return revise.length
      ? { text: "You've learnt every verse added so far. A few need a quick revision.", action: { type: "open", href: `/recite?ids=${revise.map((x) => x.v.id).join(",")}` }, actionLabel: "Revise" }
      : { text: "You've practised every verse added so far. Now challenge yourself to recite them all independently.", action: { type: "open", href: "/recite?mode=recall" }, actionLabel: "Recite from memory" };
  if (revise.length)
    return { text: `${verseLabel(revise[0].v)} needs revision. A quick recitation will bring it back.`, action: { type: "open", href: `/learn/${revise[0].v.id}` }, actionLabel: "Revise" };
  if (done.length >= 3 && done.length % 3 === 0 && !attempts.some((a) => a.lines.length > 1 && Date.now() - a.at < 3600_000 && done.some((d) => d.v.id === a.verseId)))
    return { text: "You've made great progress. Let's revise the earlier sections before moving ahead.", action: { type: "open", href: `/recite?ids=${done.map((x) => x.v.id).join(",")}` }, actionLabel: "Revise together" };
  const current = states.find((x) => x.s.status !== "completed" && x.s.status !== "not-started") ?? states.find((x) => x.s.status === "not-started")!;
  return {
    text: current.s.attempts ? `Continue with ${verseLabel(current.v)}.` : `Start with ${verseLabel(current.v)}.`,
    action: { type: "open", href: `/learn/${current.v.id}` },
    actionLabel: current.s.attempts ? "Continue" : "Start",
  };
}
