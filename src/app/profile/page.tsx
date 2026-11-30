"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ring } from "@/components/GoalRing";
import { CheckIcon, DiyaIcon, LockIcon } from "@/components/Icons";
import { Ladoo } from "@/components/Ladoo";
import { reward, setSound, soundOn } from "@/lib/feedback";
import { DEFAULT_GOAL, earnedMilestones, GOALS, journey, MILESTONES } from "@/lib/journey";
import { getVerse, verseLabel, verses } from "@/lib/content";
import { difficultWords, overview, PASS, resetProgress, setGoal, STATUS_LABEL, useProgress, type Status } from "@/lib/progress";
import { nextStep } from "@/lib/suggest";

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="card p-4">
    <p className="text-xs text-muted">{label}</p>
    <p className="mt-1 text-xl font-semibold">{value}</p>
  </div>
);

const FILTERS: { key: string; label: string; match: (s: Status) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "new", label: "Not started", match: (s) => s === "not-started" },
  { key: "progress", label: "In progress", match: (s) => s === "learning" || s === "practising" },
  { key: "done", label: "Completed", match: (s) => s === "completed" },
  { key: "revise", label: "Needs revision", match: (s) => s === "needs-revision" },
];

const WEEK_STYLE = {
  done: "bg-[#fbf0dc]",
  rest: "bg-[#eef2ec]",
  today: "border-2 border-dashed border-saffron",
  missed: "bg-ivory",
  future: "bg-ivory opacity-50",
} as const;

function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(soundOn()), []);
  return (
    <label className="card flex cursor-pointer items-center justify-between p-4 text-sm">
      <span><span className="font-semibold">Bell chime &amp; vibration</span><br /><span className="text-xs text-muted">A soft temple-bell sound when you recite well</span></span>
      <input type="checkbox" className="h-5 w-5 accent-[#b5543a]" checked={on} onChange={(e) => { setSound(e.target.checked); setOn(e.target.checked); if (e.target.checked) reward("good"); }} />
    </label>
  );
}

function JourneyPanel() {
  const { attempts, goal = DEFAULT_GOAL } = useProgress();
  const j = journey(attempts, goal);
  const earned = new Set(earnedMilestones(attempts, j).map((m) => m.id));
  return (
    <>
      <section className="card grid gap-5 p-5 sm:grid-cols-2">
        <div className="flex items-center gap-4">
          <DiyaIcon className="h-16 w-16" lit={j.practisedToday} />
          <div>
            <p className="text-3xl font-semibold">{j.streak} <span className="text-base font-normal text-muted">day streak</span></p>
            <p className="text-sm text-muted">
              {j.practisedToday ? "Your diya is lit for today." : j.streak ? "Recite once today to keep it glowing." : "Recite once today to light your diya."}
              {j.longest > j.streak && ` Longest: ${j.longest} days.`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 self-center">
          {j.week.map((d) => (
            <div key={d.key} className="flex flex-col items-center gap-1" title={`${d.key}: ${d.state === "rest" ? "rest day (streak kept)" : d.state}`}>
              <span className={`grid h-9 w-9 place-items-center rounded-full ${WEEK_STYLE[d.state]}`}>
                {d.state === "done" ? <Ladoo size={34} /> : d.state === "rest" ? <span className="text-xs text-sage">rest</span> : null}
              </span>
              <span className="text-[11px] text-muted">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted sm:col-span-2">One missed day a week is forgiven automatically as a rest day, so a busy day doesn&apos;t erase your streak.</p>
      </section>

      <section className="card flex flex-wrap items-center gap-5 p-5">
        <Ring value={j.todayCount / j.goal} size={72} stroke={7} color={j.goalMet ? "var(--sage)" : "var(--saffron)"}>
          {j.goalMet ? <CheckIcon className="h-7 w-7 text-sage" /> : <span className="text-lg font-semibold">{j.todayCount}</span>}
        </Ring>
        <div className="min-w-[12rem] flex-1">
          <p className="font-semibold">Today&apos;s goal</p>
          <p className="text-sm text-muted">{j.goalMet ? `Done — ${j.todayCount} recitations today.` : `${j.todayCount} of ${j.goal} recitations`}</p>
        </div>
        <div className="flex gap-2">
          {GOALS.map((g) => (
            <button key={g.n} className="chip" aria-pressed={goal === g.n} onClick={() => setGoal(g.n)}>{g.name} · {g.n}</button>
          ))}
        </div>
      </section>

      <SoundToggle />

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">Milestones</h2>
          <span className="text-xs text-muted">{earned.size} of {MILESTONES.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MILESTONES.map((m) => {
            const got = earned.has(m.id);
            return (
              <div key={m.id} className={`rounded-2xl border p-3 text-center ${got ? "border-gold/50 bg-[#fbf0dc]" : "border-line bg-card opacity-60"}`}>
                <span className={`mx-auto grid h-10 w-10 place-items-center rounded-full ${got ? "bg-gold text-white" : "bg-line text-muted"}`}>
                  {got ? <span className="text-lg">✦</span> : <LockIcon className="h-4 w-4" />}
                </span>
                <p className="mt-2 text-sm font-medium">{m.title}</p>
                <p className="text-[11px] text-muted">{m.detail}</p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

export default function ProfilePage() {
  const { attempts } = useProgress();
  const [filter, setFilter] = useState("all");
  const o = overview(attempts);
  const next = nextStep(attempts);
  const tried = o.states.filter((s) => s.attempts);
  const ranked = [...tried].sort((a, b) => b.avg - a.avg);
  const allDone = o.states.every((s) => s.status === "completed" || s.status === "needs-revision");

  // Revision: weakest lines / verses based on real attempt history.
  const revision = o.states.flatMap((s) => {
    const out: { text: string; href: string }[] = [];
    if (s.status === "needs-revision") out.push({ text: `Revise ${verseLabel(s.verse)} — it's been a while or the last attempt was low.`, href: `/learn/${s.verse.id}` });
    s.verse.lines.forEach((_, li) => {
      const lineAttempts = attempts.filter((a) => a.verseId === s.verse.id && a.lines.includes(li));
      const lows = lineAttempts.slice(-3).filter((a) => (a.lineScores[a.lines.indexOf(li)] ?? 0) < PASS).length;
      if (lows >= 2) out.push({ text: `${verseLabel(s.verse)}, line ${li + 1} has been missed in recent attempts.`, href: `/learn/${s.verse.id}` });
    });
    if (s.status === "completed" && !s.independent) out.push({ text: `Practise ${verseLabel(s.verse)} independently, from memory.`, href: `/recite?mode=recall&ids=${s.verse.id}` });
    return out;
  });
  const weakIds = o.states.filter((s) => s.attempts && (s.status === "needs-revision" || s.avg < PASS)).map((s) => s.verse.id);
  const doneIds = o.states.filter((s) => s.status === "completed" || s.status === "needs-revision").map((s) => s.verse.id);

  return (
    <div className="space-y-6">
      {allDone && (
        <section className="card space-y-2 border-gold p-6 text-center">
          <p className="text-gold">✦</p>
          <h1 className="text-xl font-semibold">You&apos;ve learnt every verse added so far</h1>
          <p className="text-sm text-muted">
            {o.linesPractised} lines practised · {attempts.length} attempts · average match {o.avg}%
            {ranked.length > 1 && <> · strongest {verseLabel(ranked[0].verse)} · needs most care {verseLabel(ranked[ranked.length - 1].verse)}</>}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link href="/recite?mode=recall" className="btn btn-primary">Recite them all from memory</Link>
          </div>
        </section>
      )}

      <JourneyPanel />

      <div className="card flex flex-wrap items-center gap-4 p-5">
        <p className="flex-1"><span className="text-xs uppercase tracking-wider text-muted">Recommended next</span><br />{next.text}</p>
        {next.action?.type === "open" && <Link href={next.action.href} className="btn btn-primary">{next.actionLabel}</Link>}
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Overall" value={`${o.overall}%`} />
        <Stat label="Dohas learnt" value={`${o.dohasDone} / ${verses.filter((v) => v.kind === "doha").length}`} />
        <Stat label="Chaupais learnt" value={`${o.chaupaisDone} / ${verses.filter((v) => v.kind === "chaupai").length}`} />
        <Stat label="Lines practised" value={`${o.linesPractised} / ${o.totalLines}`} />
        <Stat label="Attempts" value={attempts.length} />
        <Stat label="Best / average match" value={attempts.length ? `${o.best}% / ${o.avg}%` : "—"} />
        <Stat label="Practice time" value={`${Math.round(o.practiceMs / 60000)} min`} />
        <Stat label="Recited from memory" value={o.independentRecalls} />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">All verses</h2>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((x) => (
            <button key={x.key} className="chip" aria-pressed={filter === x.key} onClick={() => setFilter(x.key)}>{x.label}</button>
          ))}
        </div>
        <div className="card divide-y divide-line">
          {o.states.filter((s) => FILTERS.find((x) => x.key === filter)!.match(s.status)).map((s) => (
            <Link key={s.verse.id} href={`/learn/${s.verse.id}`} className="flex items-center gap-3 p-3 text-sm hover:bg-ivory">
              <span className="w-24 font-medium">{verseLabel(s.verse)}</span>
              <div className="h-1 flex-1 rounded-full bg-line"><div className="h-full rounded-full bg-saffron" style={{ width: `${s.progress * 100}%` }} /></div>
              <span className="w-28 text-right text-xs text-muted">{s.unlocked ? STATUS_LABEL[s.status] : "Locked"}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Revision</h2>
          <div className="flex gap-2">
            {weakIds.length > 0 && <Link href={`/recite?ids=${weakIds.join(",")}`} className="btn">Practise difficult sections</Link>}
            {doneIds.length > 1 && <Link href={`/recite?ids=${doneIds.join(",")}`} className="btn">Combine learnt verses</Link>}
          </div>
        </div>
        {revision.length ? (
          <ul className="space-y-2">
            {revision.map((r, i) => (
              <li key={i}><Link href={r.href} className="card block p-3 text-sm hover:border-gold">{r.text}</Link></li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nothing to revise yet — recommendations appear here from your attempts.</p>
        )}
      </section>

      {difficultWords(attempts).length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Words that need attention</h2>
          <div className="flex flex-wrap gap-2">
            {difficultWords(attempts).slice(0, 12).map(([w, c]) => (
              <span key={w} className="deva rounded-lg bg-[#f6e3dd] px-2 py-0.5 text-terracotta">{w} <span className="text-xs">×{c}</span></span>
            ))}
          </div>
        </section>
      )}

      {attempts.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Recent attempts</h2>
          <ul className="card divide-y divide-line text-sm">
            {attempts.slice(-8).reverse().map((a) => (
              <li key={a.id} className="flex justify-between gap-3 p-3">
                <span>{verseLabel(getVerse(a.verseId)!)} · {a.lines.length > 1 ? "both lines" : `line ${a.lines[0] + 1}`} · stage {a.stage}{a.source === "typed" ? " · typed" : ""}</span>
                <span className="text-muted">{a.score}% · {new Date(a.at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
          <button className="text-xs text-muted underline" onClick={() => confirm("Delete all practice history on this device?") && resetProgress()}>Reset progress</button>
        </section>
      )}
    </div>
  );
}
