"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Recorder, type Recording } from "@/components/Recorder";
import { Celebrations } from "@/components/Celebrations";
import { KaraokeLine } from "@/components/KaraokeLine";
import { PetalShower } from "@/components/PetalShower";
import { reward } from "@/lib/feedback";
import { WordFeedback } from "@/components/WordFeedback";
import { activeWord, getTimings, isSung, lineKey, verseLabel, verses, words, type Timing, type Verse } from "@/lib/content";
import { evaluate, transcriptIsDevanagari, type Evaluation } from "@/lib/evaluate";
import { celebrations, type Celebration } from "@/lib/journey";
import { addAttempts, getAttempts, pathStates, useProgress } from "@/lib/progress";
import { useAudio } from "@/lib/useAudio";

type Mode = "listen" | "guide" | "recall";
const MODES: Record<Mode, { name: string; hint: string }> = {
  listen: { name: "A · Listen & learn", hint: "Reference audio with the text highlighted line by line." },
  guide: { name: "B · Recite with guidance", hint: "The reference plays and you recite along. Use headphones, or the microphone will pick up the recording too." },
  recall: { name: "C · Recall independently", hint: "The text is hidden. Recite from memory, then see the text and your feedback." },
};
const credit = (s: string) => (s === "matched" || s === "variant" ? 1 : s === "close" ? 0.5 : 0);

export default function Recite() {
  const audio = useAudio();
  const progress = useProgress();
  const [wins, setWins] = useState<Celebration[]>([]);
  const [burst, setBurst] = useState(0);
  const [mode, setMode] = useState<Mode>("listen");
  const [picked, setSet] = useState<Verse[]>(verses);
  // Only verses already open on the path can be recited here.
  const open = new Set(pathStates(progress.attempts).filter((s) => s.unlocked).map((s) => s.verse.id));
  const set = picked.filter((v) => open.has(v.id));
  const [timings, setTimings] = useState<Record<string, Timing>>({});
  const [cues, setCues] = useState(true);
  const [results, setResults] = useState<{ verse: Verse; ev: Evaluation }[] | null>(null);
  const [transcript, setTranscript] = useState<{ text: string; source: Recording["source"] }>({ text: "", source: "speech" });
  const queue = useRef<number | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const ids = q.get("ids")?.split(",");
    if (ids) setSet(verses.filter((v) => ids.includes(v.id)));
    if (q.get("mode") === "recall") setMode("recall");
    setTimings(getTimings());
  }, []);

  const lines = set.flatMap((v) => v.lines.map((l, li) => ({ v, li, l, t: timings[lineKey(v.id, li)] })));
  const timed = lines.every((x) => x.t);
  const current = audio.playing ? lines.findIndex((x) => isSung(lineKey(x.v.id, x.li), audio.time, x.t)) : -1;

  // Play lines one after another (the set may skip around the recording).
  const playFrom = (i: number) => {
    queue.current = i;
    audio.play({ seg: lines[i].t });
  };
  useEffect(() => {
    if (audio.playing || queue.current == null) return;
    const next = queue.current + 1;
    if (next < lines.length && audio.time >= lines[queue.current].t!.end - 0.05) playFrom(next);
    else queue.current = null;
  }, [audio.playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const stopAll = () => ((queue.current = null), audio.pause());

  function submit(r: Recording) {
    stopAll();
    const deva = transcriptIsDevanagari(r.transcript) || !r.transcript;
    const per = set.map((v) => v.lines.map((l) => words(deva ? l.devanagari : l.roman)));
    const ev = evaluate(per.flat(2), words(r.transcript));
    let k = 0;
    const out = set.map((v, vi) => {
      const lineScores = per[vi].map((ws) => {
        const s = ev.words.slice(k, (k += ws.length));
        return Math.round((100 * s.reduce((a, w) => a + credit(w.status), 0)) / ws.length);
      });
      const n = per[vi].flat().length;
      const slice = ev.words.slice(k - n, k);
      const score = Math.round((100 * slice.reduce((a, w) => a + credit(w.status), 0)) / n);
      return { verse: v, lineScores, ev: { ...ev, words: slice, extras: [] as Evaluation["extras"], score, completed: credit(slice[n - 1]?.status) > 0, skippedPhrase: slice.some((w, i) => w.status === "missing" && slice[i + 1]?.status === "missing") } };
    });
    const before = getAttempts();
    addAttempts(
      out.map((o) => ({
        verseId: o.verse.id,
        lines: o.verse.lines.map((_, i) => i),
        lineScores: o.lineScores,
        score: o.ev.score,
        stage: mode === "recall" ? 4 : 1,
        transcript: r.transcript,
        missed: o.ev.words.filter((w) => w.status === "missing" || w.status === "substituted").map((w) => w.ref),
        durationMs: Math.round(r.durationMs / set.length),
        source: r.source,
      })),
    );
    setTranscript({ text: r.transcript, source: r.source });
    const w = celebrations(before, getAttempts(), progress.goal);
    setWins(w);
    if (w.length) {
      reward("big");
      setBurst(Date.now());
    } else reward(ev.score >= 80 ? "good" : "almost");
    out[out.length - 1].ev.extras = ev.extras; // extra words are shown once, at the end
    setResults(out.map(({ verse, ev }) => ({ verse, ev })));
  }

  const hidden = mode === "recall" && !results;
  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold">{picked.length === verses.length ? (set.length === verses.length ? "Recite all verses" : "Recite all unlocked verses") : "Revision session"}</h1>
        <span className="text-xs text-muted">{set.map(verseLabel).join(" · ")}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button key={m} className="chip" aria-pressed={mode === m} onClick={() => (setMode(m), setResults(null), stopAll())}>{MODES[m].name}</button>
        ))}
      </div>
      <p className="text-sm text-muted">{MODES[mode].hint}</p>

      <section className="card space-y-1 p-5 sm:p-7">
        {lines.map((x, i) => (
          <div key={i} className={`rounded-xl px-3 py-2 transition ${current === i ? "bg-[#f8ecd8]" : current >= 0 ? "opacity-50" : ""}`}>
            {x.li === 0 && <p className="mb-1 text-[11px] uppercase tracking-wider text-gold">{verseLabel(x.v)}</p>}
            {hidden ? (
              <p className="deva text-xl text-muted">{cues ? words(x.l.devanagari)[0] + " …" : "· · ·"}</p>
            ) : (
              <KaraokeLine
                line={x.l}
                active={current === i ? activeWord(lineKey(x.v.id, x.li), audio.time) : -1}
                size={`${current === i ? "text-3xl" : "text-xl"} transition-all`}
              />
            )}
          </div>
        ))}
        {hidden && (
          <button className="chip mt-2" aria-pressed={cues} onClick={() => setCues(!cues)}>First-word cues</button>
        )}
      </section>

      {mode !== "recall" && (
        <section className="card space-y-2 p-5">
          {audio.missing ? (
            <p className="text-sm text-terracotta">Reference audio not configured.</p>
          ) : timed ? (
            <div className="flex gap-2">
              {mode === "listen" && <button className="btn btn-primary" onClick={() => (audio.playing ? stopAll() : playFrom(0))}>{audio.playing ? "■ Stop" : "▶ Play with highlighting"}</button>}
              {mode === "guide" && <span className="text-sm text-muted">The reference starts when you start reciting.</span>}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Line highlighting needs timings for every line here. <Link href="/timings" className="text-terracotta underline">Mark them once</Link> to enable synced playback.
            </p>
          )}
        </section>
      )}

      {mode !== "listen" && (
        <section className="card space-y-3 p-5">
          <h2 className="text-sm font-semibold">{mode === "guide" ? "Recite along" : "Recite from memory"}</h2>
          <Recorder key={mode} onSubmit={submit} onStart={() => (setResults(null), mode === "guide" && timed && !audio.missing ? playFrom(0) : stopAll())} />
        </section>
      )}

      {results && (
        <section className="space-y-3">
          <Celebrations items={wins} />
          <PetalShower burst={burst} />
          {results.map(({ verse, ev }) => (
            <div key={verse.id} className="card p-5">
              <p className="mb-2 text-sm font-semibold">
                <Link href={`/learn/${verse.id}`} className="hover:text-terracotta">{verseLabel(verse)} →</Link>
              </p>
              <WordFeedback ev={ev} transcript={transcript.text} source={transcript.source} />
            </div>
          ))}
          <p className="text-sm text-muted">
            {mode === "guide"
              ? "Recite-along attempts are saved as guided practice. Use mode C to recite from memory — a strong recall marks a verse as learnt."
              : "Saved to your progress. Verses you recalled well are now marked as recited from memory."}
          </p>
        </section>
      )}
    </div>
  );
}
