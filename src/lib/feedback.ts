"use client";
// Small sensory rewards: a synthesised temple-bell chime and a light vibration.
// Generated with the Web Audio API (no audio files); can be turned off in Profile.

const KEY = "wisp.sound";
export const soundOn = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};
export const setSound = (on: boolean) => localStorage.setItem(KEY, on ? "on" : "off");

let ctx: AudioContext | null = null;

/** A bell: a few inharmonic partials with exponential decay (how real bells ring). */
function bell(freq: number, when: number, gain = 0.18) {
  ctx ??= new AudioContext();
  const t = ctx.currentTime + when;
  for (const [ratio, amp, decay] of [[1, 1, 2.2], [2.01, 0.5, 1.4], [2.76, 0.35, 1.0], [5.4, 0.12, 0.5]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

export function reward(kind: "good" | "almost" | "big") {
  if (typeof window === "undefined") return;
  navigator.vibrate?.(kind === "big" ? [20, 60, 30] : 15);
  if (!soundOn()) return;
  try {
    if (kind === "almost") bell(659, 0, 0.1);
    if (kind === "good") {
      bell(784, 0);
      bell(1175, 0.12, 0.12);
    }
    if (kind === "big") {
      bell(659, 0);
      bell(988, 0.14);
      bell(1319, 0.28, 0.14);
    }
  } catch {}
}
