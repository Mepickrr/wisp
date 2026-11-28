"use client";
import Link from "next/link";
import { getVerse, text, verseLabel, verses } from "@/lib/content";
import { overview, useProgress } from "@/lib/progress";

export default function Welcome() {
  const p = useProgress();
  const o = overview(p.attempts);
  const last = p.lastVerse && getVerse(p.lastVerse);
  const dohas = verses.filter((v) => v.kind === "doha").length;
  const chaupais = verses.length - dohas;

  return (
    <div className="space-y-10 pt-6 sm:pt-12">
      <section className="space-y-4 text-center">
        <p className="deva text-gold">{text.titleDevanagari}</p>
        <h1 className="mx-auto max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">Bring the Hanuman Chalisa closer to your heart.</h1>
        <p className="mx-auto max-w-md text-muted">Learn every Chaupai, one line at a time. Listen, understand, practise and recite with confidence.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/learn" className="btn btn-primary">{o.linesPractised ? "Open learning path" : "Start learning"}</Link>
          {last && <Link href={`/learn/${last.id}`} className="btn">Resume {verseLabel(last)}</Link>}
        </div>
      </section>

      <section className="card grid gap-6 p-6 sm:grid-cols-3">
        <div className="sm:col-span-2 space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-semibold">{text.title}</h2>
          <p className="text-muted">
            Composed by {text.author} in {text.language}, the Chalisa has an opening of two Dohas, {text.meta.totalChaupais} Chaupais
            (&ldquo;chalisa&rdquo; means forty) and a closing Doha. Each Chaupai has two lines; you&apos;ll learn them one at a time, then
            together, then from memory.
          </p>
          <p className="text-muted">Available now: {dohas} Dohas and {chaupais} Chaupais. About 10–15 minutes of practice per verse.</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-muted">Your progress</p>
          <p className="text-3xl font-semibold">{o.overall}%</p>
          <p className="text-sm text-muted">{o.dohasDone + o.chaupaisDone} of {verses.length} verses learnt</p>
          <div className="h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-saffron" style={{ width: `${o.overall}%` }} /></div>
        </div>
      </section>

      <ol className="grid gap-3 text-sm sm:grid-cols-3">
        {[["Listen", "Hear each line from the reference recording, slowed down if you like."], ["Recite", "Speak into your microphone and watch your words appear."], ["Remember", "Words fade away stage by stage until you recite from memory."]].map(([t, d], i) => (
          <li key={t} className="rounded-2xl p-4"><span className="text-gold">{i + 1}</span> <strong>{t}</strong><p className="mt-1 text-muted">{d}</p></li>
        ))}
      </ol>
    </div>
  );
}
