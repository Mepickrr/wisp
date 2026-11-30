"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { activeWord, getClip, isSung, getTimings, getVerse, lineKey, verseLabel, verses, verseTiming, words, type Timing } from "@/lib/content";
import { evaluate, transcriptIsDevanagari, type Evaluation } from "@/lib/evaluate";
import { celebrations, type Celebration } from "@/lib/journey";
import { addAttempts, getAttempts, PASS, pathStates, setStage, STAGES, STATUS_LABEL, useProgress, verseState, type Stage } from "@/lib/progress";
import { suggestForVerse, type Action } from "@/lib/suggest";
import { reward } from "@/lib/feedback";
import { useAudio } from "@/lib/useAudio";
import { Celebrations } from "./Celebrations";
import { LockIcon } from "./Icons";
import { PetalShower } from "./PetalShower";
import { ResultSheet } from "./ResultSheet";
import { KaraokeLine } from "./KaraokeLine";
import { Recorder, type Recording } from "./Recorder";
import { WordFeedback } from "./WordFeedback";

type Result = { ev: Evaluation; transcript: string; source: Recording["source"]; wins: Celebration[]; combo: number; seed: number };

export function VerseLearning({ id }: { id: string }) {
  const verse = getVerse(id)!;
  const progress = useProgress();
  const audio = useAudio();
  const [timings, setTimings] = useState<Record<string, Timing>>({});
  const [lines, setLines] = useState<number[]>([0]);
  const [rate, setRate] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [sheet, setSheet] = useState(false);
  const [burst, setBurst] = useState(0);
  const stage: Stage = progress.stage[id] ?? 1;
  const st = verseState(verse, progress.attempts);
  const idx = verses.indexOf(verse);

  useEffect(() => setTimings(getTimings()), []);
  useEffect(() => setResult(null), [lines, stage]);
  useEffect(() => audio.pause(), [lines]); // eslint-disable-line react-hooks/exhaustive-deps

  const whole = lines.length === verse.lines.length;
  const segment: Timing | null = whole ? verseTiming(timings, verse) : timings[lineKey(id, lines[0])] ?? null;
  const clip = getClip(whole ? id : lineKey(id, lines[0]));
  const source = { clip, seg: segment };
  const canPlay = !!(clip || segment);
  // Clip time starts at 0; shift it back onto the full recording's timeline to highlight lines.
  const now = audio.time + (clip ? (segment?.start ?? 0) : 0);
  const playingLine = audio.playing
    ? verse.lines.findIndex((_, li) => isSung(lineKey(id, li), now, timings[lineKey(id, li)]))
    : -1;

  function submit(r: Recording) {
    const useDeva = transcriptIsDevanagari(r.transcript) || !r.transcript;
    const refPerLine = lines.map((li) => words(useDeva ? verse.lines[li].devanagari : verse.lines[li].roman));
    const ev = evaluate(refPerLine.flat(), words(r.transcript));
    // Split word results back into lines so each line gets its own score.
    let k = 0;
    const lineScores = refPerLine.map((ws) => {
      const slice = ev.words.slice(k, (k += ws.length));
      return Math.round((100 * slice.reduce((a, w) => a + (w.status === "close" ? 0.5 : w.status === "matched" || w.status === "variant" ? 1 : 0), 0)) / ws.length);
    });
    const before = getAttempts();
    addAttempts([
      {
        verseId: id,
        lines,
        lineScores,
        score: ev.score,
        stage,
        transcript: r.transcript,
        missed: ev.words.filter((w) => w.status === "missing" || w.status === "substituted").map((w) => w.ref),
        durationMs: r.durationMs,
        source: r.source,
      },
    ]);
    const after = getAttempts();
    const wins = celebrations(before, after, progress.goal);
    // Consecutive clear recitations of this verse, most recent first.
    const mine = after.filter((a) => a.verseId === id);
    let combo = 0;
    while (combo < mine.length && mine[mine.length - 1 - combo].score >= PASS) combo++;
    setResult({ ev, transcript: r.transcript, source: r.source, wins, combo, seed: after.length });
    setSheet(true);
    if (wins.length) {
      reward("big");
      setBurst(Date.now());
    } else reward(ev.score >= PASS ? "good" : "almost");
  }

  const suggestions = useMemo(
    () => (result ? suggestForVerse(verse, progress.attempts, lines) : []),
    [result, progress.attempts, verse, lines],
  );

  function act(a: Action) {
    if (a.type === "line") setLines([a.line]);
    if (a.type === "verse") setLines(verse.lines.map((_, i) => i));
    if (a.type === "slow") {
      setRate(0.75);
      audio.play(source, 0.75);
    }
    if (a.type === "stage") {
      setStage(id, a.stage);
      if (a.stage === 4) setLines(verse.lines.map((_, i) => i));
    }
    if (a.type === "open") location.assign(a.href);
  }

  const prevVerse = verses[idx - 1];
  if (!pathStates(progress.attempts)[idx].unlocked)
    return (
      <div className="card mx-auto mt-6 max-w-md space-y-4 p-8 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-line text-muted"><LockIcon className="h-7 w-7" /></span>
        <h1 className="text-lg font-semibold">{verseLabel(verse)} is locked</h1>
        <p className="deva text-xl text-muted">{words(verse.lines[0].devanagari).join(" ")} …</p>
        <p className="text-sm text-muted">
          Recite each line of {verseLabel(prevVerse)} clearly once (Practice stage or higher) to open this verse.
        </p>
        <div className="flex justify-center gap-2">
          <Link href={`/learn/${prevVerse.id}`} className="btn btn-primary">Go to {verseLabel(prevVerse)}</Link>
          <Link href="/learn" className="btn">Your path</Link>
        </div>
      </div>
    );

  const revealed = !!result;
  const hiddenWord = (li: number, wi: number) =>
    !revealed && lines.includes(li) && (stage === 4 || (stage === 3 && wi % 2 === 1));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm">
        <Link href="/learn" className="text-muted hover:text-ink">← All verses</Link>
        <span className="text-muted">{STATUS_LABEL[st.status]} · {st.attempts} attempts</span>
      </div>

      {/* A. Verse */}
      <section className="card space-y-4 overflow-hidden p-5 sm:p-7">
        {verse.image && (
          <Image
            src={verse.image.src}
            width={verse.image.width}
            height={verse.image.height}
            alt={verse.image.alt}
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="-mx-5 -mt-5 block aspect-[16/9] w-[calc(100%+2.5rem)] max-w-none object-cover sm:-mx-7 sm:-mt-7 sm:w-[calc(100%+3.5rem)]"
          />
        )}
        <div className="flex items-baseline justify-between">
          <h1 className="text-lg font-semibold">{verseLabel(verse)}</h1>
          <span className="text-xs text-muted">{whole ? "Both lines" : `Line ${lines[0] + 1} of ${verse.lines.length}`}</span>
        </div>
        {verse.lines.map((l, li) => {
          const active = lines.includes(li);
          const hideAll = !revealed && active && stage === 4;
          return (
            <div key={li} className={`rounded-2xl p-3 transition ${playingLine === li ? "bg-[#f8ecd8]" : active ? "bg-ivory" : "opacity-50"}`}>
              {hideAll ? (
                <p className="py-3 text-center text-muted">Recite line {li + 1} from memory</p>
              ) : (
                <KaraokeLine
                  line={l}
                  active={playingLine === li ? activeWord(lineKey(id, li), now) : -1}
                  hidden={(wi) => hiddenWord(li, wi)}
                />
              )}
            </div>
          );
        })}
        <details className="text-sm">
          <summary className="cursor-pointer text-muted">Meaning</summary>
          <p className="deva mt-2">{verse.meaning.hi}</p>
          <p className="mt-2">{verse.meaning.en}</p>
        </details>
      </section>

      {/* Scope + stage */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {verse.lines.map((_, li) => (
            <button key={li} className="chip" aria-pressed={!whole && lines[0] === li} onClick={() => setLines([li])}>
              Line {li + 1}{st.passes[li] ? ` ✓${st.passes[li] > 1 ? st.passes[li] : ""}` : ""}
            </button>
          ))}
          <button className="chip" aria-pressed={whole} onClick={() => setLines(verse.lines.map((_, i) => i))}>Both lines</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3, 4] as Stage[]).map((s) => (
            <button key={s} className="chip" aria-pressed={stage === s} onClick={() => setStage(id, s)} title={STAGES[s].hint}>
              {s} · {STAGES[s].name}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          {STAGES[stage].hint}.{stage === 1 && " Attempts here are for getting comfortable and don't count towards completion."}
        </p>
      </section>

      {/* B. Listen */}
      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-semibold">Listen</h2>
        {audio.missing ? (
          <p className="text-sm text-terracotta">Reference audio not configured. Add the recording to <code>public/audio/</code> and its path to <code>src/content/hanuman-chalisa.audio.json</code>.</p>
        ) : canPlay ? (
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn" onClick={() => (audio.playing ? audio.pause() : audio.play(source, rate))}>
              {audio.playing ? "❚❚ Pause" : `▶ Play ${whole ? "verse" : `line ${lines[0] + 1}`}`}
            </button>
            {[1, 0.75, 0.5].map((r) => (
              <button key={r} className="chip" aria-pressed={rate === r} onClick={() => setRate(r)}>{r}×</button>
            ))}
          </div>
        ) : (
          <div className="space-y-2 text-sm">
            <p className="text-muted">
              Line timings for this verse aren&apos;t set yet, so it can&apos;t be played on its own. You can listen to the full recording, or{" "}
              <Link href="/timings" className="text-terracotta underline">mark the timings</Link> once.
            </p>
            <button className="btn" onClick={() => (audio.playing ? audio.pause() : audio.play({}, rate))}>
              {audio.playing ? "❚❚ Pause" : "▶ Full recording"}
            </button>
          </div>
        )}
      </section>

      {/* C. Practise */}
      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-semibold">Recite {whole ? "both lines" : `line ${lines[0] + 1}`}</h2>
        <Recorder key={lines.join() + stage} onSubmit={submit} onStart={() => (audio.pause(), setResult(null))} />
      </section>

      {result && (
        <section className="card space-y-4 p-5">
          <Celebrations items={result.wins} />
          <WordFeedback ev={result.ev} transcript={result.transcript} source={result.source} />
          {suggestions.map((s, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3 rounded-2xl bg-ivory p-3 text-sm">
              <span className="text-gold">✦</span>
              <p className="min-w-0 flex-[1_1_14rem]">{s.text}</p>
              {s.action && <button className="btn" onClick={() => act(s.action!)}>{s.actionLabel}</button>}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => audio.play(source, rate)} disabled={!canPlay}>▶ Listen again</button>
            <button className="btn" onClick={() => setResult(null)}>↻ Retry</button>
          </div>
        </section>
      )}
      {result && sheet && (
        <ResultSheet
          score={result.ev.score}
          combo={result.combo}
          seed={result.seed}
          primary={
            result.ev.score >= PASS
              ? (() => {
                  const win = result.wins.find((w) => w.href);
                  if (win) return { label: win.cta ?? "Continue", onClick: () => location.assign(win.href!) };
                  const s = suggestions.find((x) => x.action);
                  return s ? { label: s.actionLabel ?? "Continue", onClick: () => (setSheet(false), act(s.action!)) } : { label: "Continue", onClick: () => setSheet(false) };
                })()
              : undefined
          }
          onRetry={() => (setSheet(false), setResult(null), scrollTo({ top: 0, behavior: "smooth" }))}
          onClose={() => setSheet(false)}
        />
      )}
      {result && sheet && <div className="h-28" aria-hidden />}
      <PetalShower burst={burst} />

      <nav className="flex justify-between text-sm">
        {idx > 0 ? <Link href={`/learn/${verses[idx - 1].id}`} className="text-muted hover:text-ink">← {verseLabel(verses[idx - 1])}</Link> : <span />}
        {idx < verses.length - 1 && <Link href={`/learn/${verses[idx + 1].id}`} className="text-muted hover:text-ink">{verseLabel(verses[idx + 1])} →</Link>}
      </nav>
    </div>
  );
}
