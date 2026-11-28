"use client";
import { useEffect, useState } from "react";
import { getTimings, lineKey, saveLocalTimings, verseLabel, verses, type Timing } from "@/lib/content";
import { useAudio } from "@/lib/useAudio";

// One-time tool: play the real recording and tap at the start of each line.
// Timings are saved in this browser and can be copied into hanuman-chalisa.audio.json.
const all = verses.flatMap((v) => v.lines.map((l, li) => ({ key: lineKey(v.id, li), label: `${verseLabel(v)} · line ${li + 1}`, text: l.devanagari })));
const fmt = (t?: number) => (t == null ? "—" : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`);

export default function Timings() {
  const audio = useAudio();
  const [t, setT] = useState<Record<string, Timing>>({});
  const [cursor, setCursor] = useState(0);
  useEffect(() => setT(getTimings()), []);

  const save = (next: Record<string, Timing>) => (setT(next), saveLocalTimings(next));
  const now = () => Math.round(audio.time * 100) / 100;

  function markStart() {
    const next = { ...t };
    const k = all[cursor].key;
    next[k] = { start: now(), end: next[k]?.end ?? now() };
    if (cursor > 0) next[all[cursor - 1].key] = { ...next[all[cursor - 1].key], end: now() };
    save(next);
    setCursor(Math.min(cursor + 1, all.length - 1));
  }
  function markEnd() {
    const k = all[cursor - 1]?.key ?? all[cursor].key;
    save({ ...t, [k]: { ...t[k], end: now() } });
  }
  const nudge = (k: string, field: "start" | "end", d: number) =>
    save({ ...t, [k]: { ...t[k], [field]: Math.max(0, Math.round((t[k][field] + d) * 100) / 100) } });

  const json = JSON.stringify(Object.fromEntries(all.filter((x) => t[x.key]).map((x) => [x.key, t[x.key]])), null, 2);

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-semibold">Mark line timings</h1>
      <p className="text-sm text-muted">
        Play the reference recording and press <strong>Mark start</strong> the moment each line begins. Each mark also ends the previous line.
        After the last line, press <strong>Mark end</strong>. Timings are used straight away in this browser; copy the JSON into{" "}
        <code>src/content/hanuman-chalisa.audio.json</code> to keep them for everyone.
      </p>

      <div className="card sticky top-2 z-10 space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => (audio.playing ? audio.pause() : audio.play({}))}>{audio.playing ? "❚❚ Pause" : "▶ Play"}</button>
          <button className="btn" onClick={() => audio.seek(Math.max(0, audio.time - 5))}>−5s</button>
          <button className="btn" onClick={() => audio.seek(audio.time + 5)}>+5s</button>
          <span className="font-mono text-sm tabular-nums">{fmt(audio.time)} / {fmt(audio.duration)}</span>
        </div>
        <input type="range" min={0} max={audio.duration || 0} step={0.1} value={audio.time} onChange={(e) => audio.seek(+e.target.value)} className="w-full accent-[#b5543a]" />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" onClick={markStart}>Mark start: {all[cursor].label}</button>
          <button className="btn" onClick={markEnd} disabled={cursor === 0 && !t[all[0].key]}>Mark end of previous line</button>
        </div>
        <p className="deva text-lg">{all[cursor].text}</p>
      </div>

      <ul className="card divide-y divide-line text-sm">
        {all.map((x, i) => (
          <li key={x.key} className={`flex flex-wrap items-center gap-2 p-3 ${i === cursor ? "bg-ivory" : ""}`}>
            <button className="w-40 text-left font-medium hover:text-terracotta" onClick={() => setCursor(i)}>{x.label}</button>
            {t[x.key] ? (
              <>
                <span className="font-mono tabular-nums">{fmt(t[x.key].start)} → {fmt(t[x.key].end)}</span>
                {(["start", "end"] as const).map((f) => (
                  <span key={f} className="text-xs text-muted">
                    {f} <button className="chip" onClick={() => nudge(x.key, f, -0.25)}>−</button> <button className="chip" onClick={() => nudge(x.key, f, 0.25)}>+</button>
                  </span>
                ))}
                <button className="chip ml-auto" onClick={() => audio.play({ seg: t[x.key] })}>▶ Check</button>
              </>
            ) : (
              <span className="text-muted">not set</span>
            )}
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <div className="flex gap-2">
          <button className="btn" onClick={() => navigator.clipboard.writeText(json)}>Copy JSON</button>
          <button className="btn" onClick={() => confirm("Clear the timings saved in this browser?") && (saveLocalTimings({}), setT(getTimings()), setCursor(0))}>Clear local timings</button>
        </div>
        <pre className="max-h-64 overflow-auto rounded-xl bg-card p-3 text-xs">{json}</pre>
      </div>
    </div>
  );
}
