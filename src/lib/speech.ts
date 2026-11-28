// Speech-to-text behind a tiny interface so another provider (Google STT, Whisper…)
// can be swapped in later. Live transcription only; evaluation lives in evaluate.ts.

export type SttHandlers = {
  onUpdate: (finalText: string, interimText: string) => void;
  onError: (message: string) => void;
};
export type SttSession = { stop: () => void };
export type SttProvider = {
  name: string;
  isSupported: () => boolean;
  start: (lang: string, h: SttHandlers) => SttSession;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const Recognition = () =>
  typeof window === "undefined"
    ? undefined
    : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone permission was denied. Allow it in your browser's site settings and try again.",
  "service-not-allowed": "Speech recognition is blocked in this browser.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition needs an internet connection in this browser.",
};

export const browserStt: SttProvider = {
  name: "Browser speech recognition (Web Speech API)",
  isSupported: () => !!Recognition(),
  start(lang, h) {
    const R = Recognition();
    let finalText = "";
    let stopped = false;
    let rec: any;
    const begin = () => {
      rec = new R();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e: any) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText += " " + t;
          else interim += t;
        }
        h.onUpdate(finalText.trim(), interim.trim());
      };
      rec.onerror = (e: any) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        stopped = true;
        h.onError(ERRORS[e.error] ?? `Speech recognition error: ${e.error}`);
      };
      // Chrome ends a session after a pause; keep listening until the user stops.
      rec.onend = () => !stopped && begin();
      rec.start();
    };
    begin();
    return {
      stop() {
        stopped = true;
        rec?.stop();
      },
    };
  },
};
