"use client";
import Link from "next/link";
import { getVerse, verseLabel, verses } from "@/lib/content";
import { difficultWords, overview, PASS, resetProgress, STATUS_LABEL, useProgress } from "@/lib/progress";
import { nextStep } from "@/lib/suggest";

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="card p-4">
    <p className="text-xs text-muted">{label}</p>
    <p className="mt-1 text-xl font-semibold">{value}</p>
  </div>
);

export default function ProgressPage() {
  const { attempts } = useProgress();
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
        <div className="card divide-y divide-line">
          {o.states.map((s) => (
            <Link key={s.verse.id} href={`/learn/${s.verse.id}`} className="flex items-center gap-3 p-3 text-sm hover:bg-ivory">
              <span className="w-24 font-medium">{verseLabel(s.verse)}</span>
              <div className="h-1 flex-1 rounded-full bg-line"><div className="h-full rounded-full bg-saffron" style={{ width: `${s.progress * 100}%` }} /></div>
              <span className="w-28 text-right text-xs text-muted">{STATUS_LABEL[s.status]}</span>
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
