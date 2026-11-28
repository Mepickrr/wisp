# CLAUDE.md — Wisp

Wisp is a personal side-project MVP: a voice-first mantra learning app (first mantra: Gayatri Mantra). It is unrelated to Shiprocket / Engage 360 / dowl — do not reuse code, data, or services from those.

- Stack: Next.js 15 (App Router) + TypeScript + Tailwind, `src/` dir, `@/*` alias.
- Run locally: `npm run dev` → http://localhost:3100 (port 3100 avoids clashing with dowl on 3000).
- Full product brief: `docs/BRIEF.md`.
- No API keys for the MVP: browser SpeechRecognition + Web Audio API + localStorage.
- Never present simulated output as real AI/transcription. Label evaluation as "Recitation match", not pronunciation grading.
- Keep it simple (see the `ponytail` skills in `.claude/skills/`).
