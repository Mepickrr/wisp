"use client";
import Link from "next/link";
import { useState } from "react";
import { text, verseLabel, words } from "@/lib/content";
import { overview, STATUS_LABEL, useProgress, type Status } from "@/lib/progress";
import { nextStep } from "@/lib/suggest";

const FILTERS: { key: string; label: string; match: (s: Status) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "new", label: "Not started", match: (s) => s === "not-started" },
  { key: "progress", label: "In progress", match: (s) => s === "learning" || s === "practising" },
  { key: "done", label: "Completed", match: (s) => s === "completed" },
  { key: "revise", label: "Needs revision", match: (s) => s === "needs-revision" },
];
const STATUS_DOT: Record<Status, string> = {
  "not-started": "bg-line",
  learning: "bg-saffron/60",
  practising: "bg-saffron",
  completed: "bg-sage",
  "needs-revision": "bg-terracotta",
};

export default function Dashboard() {
  const { attempts } = useProgress();
  const o = overview(attempts);
  const next = nextStep(attempts);
  const [filter, setFilter] = useState("all");
  const f = FILTERS.find((x) => x.key === filter)!;
  const groups = [
    { title: "Opening Dohas", items: o.states.filter((s) => s.verse.group === "opening") },
    { title: `Chaupais 1–${o.states.filter((s) => s.verse.kind === "chaupai").length}`, items: o.states.filter((s) => s.verse.group === "chaupai") },
  ];

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-muted">Recommended next</p>
          <p className="mt-1">{next.text}</p>
        </div>
        {next.action?.type === "open" && <Link className="btn btn-primary" href={next.action.href}>{next.actionLabel}</Link>}
      </div>

      <div>
        <div className="mb-1 flex justify-between text-sm"><span>Overall progress</span><span className="text-muted">{o.overall}%</span></div>
        <div className="h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-saffron" style={{ width: `${o.overall}%` }} /></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <button key={x.key} className="chip" aria-pressed={filter === x.key} onClick={() => setFilter(x.key)}>{x.label}</button>
        ))}
      </div>

      {groups.map((g) => {
        const items = g.items.filter((s) => f.match(s.status));
        if (!items.length) return null;
        return (
          <section key={g.title} className="space-y-3">
            <h2 className="text-sm font-semibold text-muted">{g.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((s) => (
                <Link key={s.verse.id} href={`/learn/${s.verse.id}`} className="card block p-4 transition hover:border-gold">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-medium text-ink">{verseLabel(s.verse)}</span>
                    <span className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${STATUS_DOT[s.status]}`} />{STATUS_LABEL[s.status]}</span>
                  </div>
                  <p className="deva mt-2 truncate text-lg">{words(s.verse.lines[0].devanagari).join(" ")}</p>
                  <div className="mt-3 h-1 rounded-full bg-line"><div className="h-full rounded-full bg-saffron" style={{ width: `${s.progress * 100}%` }} /></div>
                  <p className="mt-2 text-xs text-muted">
                    {s.attempts} attempts{s.attempts ? ` · best ${s.best}%` : ""}{s.independent ? " · recited from memory" : ""}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
        Added so far: {text.meta.coverage}. Chaupais {o.states.filter((s) => s.verse.kind === "chaupai").length + 1}–{text.meta.totalChaupais} and the closing Doha will be added to the content file next.
      </p>
    </div>
  );
}
