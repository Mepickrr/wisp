"use client";
import { useEffect, useRef, useState } from "react";
import { browserStt, type SttSession } from "@/lib/speech";

export type Recording = { transcript: string; durationMs: number; source: "speech" | "typed" };

/**
 * Microphone + live waveform + live transcription. Calls onSubmit with the final
 * transcript; evaluation happens in the parent.
 */
export function Recorder({ onSubmit, onStart, disabled }: { onSubmit: (r: Recording) => void; onStart?: () => void; disabled?: boolean }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [recording, setRecording] = useState(false);
  const [finalText, setFinal] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [typed, setTyped] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const session = useRef<SttSession | null>(null);
  const cleanup = useRef<() => void>(() => {});
  const startedAt = useRef(0);
  const duration = useRef(0);

  useEffect(() => setSupported(browserStt.isSupported()), []);
  useEffect(() => () => stop(), []);

  async function start() {
    setError("");
    setFinal("");
    setInterim("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone permission was denied or no microphone is available. Allow microphone access in your browser's site settings and try again.");
      return;
    }
    // Waveform from the real mic signal.
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let raf = 0;
    const draw = () => {
      const c = canvas.current;
      if (c) {
        const g = c.getContext("2d")!;
        const w = (c.width = c.clientWidth * devicePixelRatio);
        const h = (c.height = c.clientHeight * devicePixelRatio);
        analyser.getByteTimeDomainData(data);
        g.clearRect(0, 0, w, h);
        g.lineWidth = 2 * devicePixelRatio;
        g.strokeStyle = "#b5543a";
        g.beginPath();
        for (let i = 0; i < data.length; i++) {
          const x = (i / (data.length - 1)) * w;
          const y = (data[i] / 255) * h;
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
      }
      setElapsed(Date.now() - startedAt.current);
      raf = requestAnimationFrame(draw);
    };
    startedAt.current = Date.now();
    raf = requestAnimationFrame(draw);
    cleanup.current = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
    };
    session.current = browserStt.start("hi-IN", {
      onUpdate: (f, i) => {
        setFinal(f);
        setInterim(i);
      },
      onError: (m) => {
        setError(m);
        stop();
      },
    });
    setRecording(true);
    onStart?.();
  }

  function stop() {
    session.current?.stop();
    session.current = null;
    cleanup.current();
    cleanup.current = () => {};
    if (startedAt.current) duration.current = Date.now() - startedAt.current;
    setRecording(false);
  }

  const transcript = [finalText, interim].filter(Boolean).join(" ").trim();
  const submit = () => {
    onSubmit({ transcript, durationMs: duration.current, source: "speech" });
    setFinal("");
    setInterim("");
    setElapsed(0);
  };

  if (supported === false)
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-[#f6e9e4] p-3 text-sm text-terracotta">
          Live speech recognition isn&apos;t available in this browser. Try Chrome or Edge on desktop or Android.
        </p>
        <label className="block text-xs text-muted">
          Manual test input — type what you would recite. This is <strong>not</strong> speech recognition and is marked as typed in your history.
        </label>
        <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={2} className="deva w-full rounded-xl border border-line bg-card p-3" placeholder="जय हनुमान ज्ञान गुन सागर" />
        <button className="btn" disabled={!typed.trim()} onClick={() => (onSubmit({ transcript: typed, durationMs: 0, source: "typed" }), setTyped(""))}>
          Submit typed text
        </button>
      </div>
    );

  const hasResult = !recording && !!transcript;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {!recording ? (
          <button className="btn btn-primary" onClick={start} disabled={disabled || supported === null}>
            ● {hasResult ? "Record again" : "Start reciting"}
          </button>
        ) : (
          <button className="btn btn-primary" onClick={stop}>■ Stop</button>
        )}
        {hasResult && <button className="btn" onClick={submit}>Submit attempt</button>}
        <span className="ml-auto font-mono text-xs text-muted tabular-nums">
          {recording && <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-terracotta" />}
          {(elapsed / 1000).toFixed(1)}s
        </span>
      </div>
      <canvas ref={canvas} className={`h-14 w-full rounded-xl bg-ivory ${recording ? "" : "opacity-40"}`} />
      <div className="min-h-[3.5rem] rounded-xl border border-dashed border-line p-3">
        <p className="mb-1 text-[11px] uppercase tracking-wider text-muted">Live transcription · hi-IN · experimental</p>
        {transcript ? (
          <p className="deva text-lg">
            {finalText} <span className="text-muted">{interim}</span>
          </p>
        ) : (
          <p className="text-sm text-muted">{recording ? "Listening…" : "Your words will appear here as the browser recognises them."}</p>
        )}
      </div>
      {error && <p className="rounded-xl bg-[#f6e9e4] p-3 text-sm text-terracotta">{error}</p>}
    </div>
  );
}
