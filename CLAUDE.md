# CLAUDE.md — Wisp

Wisp is a personal side-project MVP: a voice-first mantra learning app (first text: Hanuman Chalisa; earlier drafts targeted the Gayatri Mantra). It is unrelated to Shiprocket / Engage 360 / dowl — do not reuse code, data, or services from those.

- Stack: Next.js 15 (App Router) + TypeScript + Tailwind, `src/` dir, `@/*` alias.
- Run locally: `npm run dev` → http://localhost:3100 (port 3100 avoids clashing with dowl on 3000).
- Full product brief: `docs/BRIEF.md`.
- No API keys for the MVP: browser SpeechRecognition + Web Audio API + localStorage.
- Never present simulated output as real AI/transcription. Label evaluation as "Recitation match", not pronunciation grading.
- Content: `src/content/hanuman-chalisa.json` (verses, source metadata). Audio + per-line timings: `src/content/hanuman-chalisa.audio.json`; capture timings at `/timings`, then run `python3 scripts/split-audio.py` to regenerate per-line/per-verse clips in `public/audio/hanuman-chalisa/` (original recording is never modified). Word-level karaoke timings come from `scripts/align-words.py` (offline forced alignment, MMS via torchaudio; setup in the script header) and are stored under `words` in the audio JSON. Never invent verse text or timings.
- Code map: `src/lib/` (content, evaluate, speech, progress, suggest, useAudio), `src/components/` (VerseLearning, Recorder, WordFeedback), routes `/`, `/learn`, `/learn/[id]`, `/recite`, `/progress`, `/timings`.
- Keep it simple (see the `ponytail` skills in `.claude/skills/`).
