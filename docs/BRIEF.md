# Wisp — Voice-First Hanuman Chalisa Learning App

Promise: "Don't just listen to your traditions. Learn them, understand them and carry them forward."
Core loop: **Listen → Understand → Recite → Get Feedback → Improve → Remember.**

## Content
Opening Dohas (2) → 40 Chaupais (2 lines each) → closing Doha. Devanagari, Roman transliteration, simple
Hindi + English meanings, source/version metadata, all in `src/content/hanuman-chalisa.json`.
Never invent or paraphrase verses. Review against a published edition before production.
**Currently added:** Dohas 1–2 and Chaupais 1–6.

## Screens
- **Welcome** (`/`) — headline, intro, verse counts, overall progress, Start / Resume.
- **Dashboard** (`/learn`) — grouped verse cards: status (Not started / Learning / Practising / Completed /
  Needs revision), progress, attempts; filters; recommended next step.
- **Verse learning** (`/learn/[id]`) — text, meanings, line/both-lines scope, 4 memory stages
  (Guided, Practice, Memory = some words hidden, Independent = all hidden), segment playback at 1/0.75/0.5×
  with line highlight, recorder (waveform, live interim/final transcript), word-level feedback, suggestions.
- **Recite** (`/recite`) — karaoke-style: A listen with highlighting, B recite along (headphones), C recall
  from memory with optional first-word cues. `?ids=` for revision sets, `?mode=recall`.
- **Progress & revision** (`/progress`) — stats, per-verse status, revision list from real attempts,
  difficult words, recent attempts, completion card.
- **Timings** (`/timings`) — tap along with the real recording to capture per-line timestamps.

## Rules
- Speech: browser Web Speech API (hi-IN) behind an `SttProvider` interface; typed input only as a clearly
  labelled manual test fallback. Live transcription is separate from evaluation.
- Evaluation is a **Recitation match** (token alignment with Awadhi/Hindi spelling folding), not pronunciation
  grading. Pronunciation scoring is a future capability.
- Mastery needs repetition: each line passed (≥80%) twice at stage ≥2, or one full independent recall.
- Suggestions are deterministic rules over attempt history (`src/lib/suggest.ts`); swappable for an LLM later.
- Audio: never fake reference audio or sync. Missing audio/timings show a clear message.
- Design: warm ivory, muted saffron/terracotta, charcoal, subtle gold, Noto Sans Devanagari + Inter,
  mobile-first, calm; no loud religious decoration or competitive gamification.
- Progress in localStorage; no backend, no API keys.
