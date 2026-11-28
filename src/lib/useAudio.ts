"use client";
import { useEffect, useRef, useState } from "react";
import { AUDIO_SRC, type Timing } from "./content";

/**
 * Plays reference audio: either a separate clip file, or a [start, end] segment of
 * the full recording (used for karaoke, where the timeline matters).
 */
export function useAudio() {
  const ref = useRef<HTMLAudioElement | null>(null);
  const endAt = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const a = new Audio(AUDIO_SRC);
    a.preload = "metadata";
    ref.current = a;
    const off = new AbortController();
    const on = (ev: string, fn: () => void) => a.addEventListener(ev, fn, { signal: off.signal });
    const onTime = () => {
      setTime(a.currentTime);
      if (endAt.current != null && a.currentTime >= endAt.current) {
        a.pause();
        endAt.current = null;
      }
    };
    // timeupdate only fires ~4×/s; poll per frame so segments stop on time.
    let raf = 0;
    const tick = () => {
      onTime();
      if (!a.paused) raf = requestAnimationFrame(tick);
    };
    on("seeked", onTime);
    on("play", () => {
      setPlaying(true);
      raf = requestAnimationFrame(tick);
    });
    on("pause", () => (cancelAnimationFrame(raf), setPlaying(false)));
    on("ended", () => setPlaying(false));
    on("loadedmetadata", () => setDuration(a.duration));
    // Only a real load failure means the file is missing.
    on("error", () => a.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED && setMissing(true));
    return () => {
      off.abort(); // detach listeners first: clearing src fires an "error" event
      cancelAnimationFrame(raf);
      a.pause();
      a.removeAttribute("src");
      a.load();
    };
  }, []);

  const load = (src: string) => {
    const a = ref.current!;
    if (!a.src.endsWith(src)) {
      a.src = src;
      setMissing(false);
    }
  };

  /** Play a clip file from the start, or a segment of the full recording. */
  const play = (what: { clip?: string; seg?: Timing | null }, rate = 1) => {
    const a = ref.current;
    if (!a) return;
    load(what.clip ?? AUDIO_SRC);
    a.playbackRate = rate;
    a.currentTime = what.clip ? 0 : (what.seg?.start ?? 0);
    endAt.current = what.clip ? null : (what.seg?.end ?? null);
    a.play().catch((e: DOMException) => e.name === "NotSupportedError" && setMissing(true));
  };
  const pause = () => ref.current?.pause();
  const seek = (t: number) => {
    const a = ref.current;
    if (!a) return;
    load(AUDIO_SRC);
    a.currentTime = t;
  };

  return { play, pause, seek, playing, time, duration, missing };
}
