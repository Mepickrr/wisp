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
- **Path** (`/learn`) — Duolingo-style winding path of verse nodes by section. A verse unlocks once every
  line of the previous verse is recited clearly once (stage ≥2, ≥80%); mastery still needs two.
- **Verse learning** (`/learn/[id]`) — text, meanings, line/both-lines scope, 4 memory stages
  (Guided, Practice, Memory = some words hidden, Independent = all hidden), segment playback at 1/0.75/0.5×
  with line highlight, recorder (waveform, live interim/final transcript), word-level feedback, suggestions.
- **Recite** (`/recite`) — karaoke-style: A listen with highlighting, B recite along (headphones), C recall
  from memory with optional first-word cues. `?ids=` for revision sets, `?mode=recall`.
- **Profile** (`/profile`) — streak (diya), last-7-days strip, daily goal (Gentle 3 / Steady 5 / Devoted 10),
  milestones, stats, filterable verse list, revision list, difficult words, recent attempts.
- **Timings** (`/timings`) — tap along with the real recording to capture per-line timestamps.

## Rules
- Speech: browser Web Speech API (hi-IN) behind an `SttProvider` interface; typed input only as a clearly
  labelled manual test fallback. Live transcription is separate from evaluation.
- Evaluation is a **Recitation match** (token alignment with Awadhi/Hindi spelling folding), not pronunciation
  grading. Pronunciation scoring is a future capability.
- Mastery needs repetition: each line passed (≥80%) twice at stage ≥2, or one full independent recall.
- Suggestions are deterministic rules over attempt history (`src/lib/suggest.ts`); swappable for an LLM later.
- Audio: never fake reference audio or sync. Missing audio/timings show a clear message.
- Gamification (`src/lib/journey.ts`): personal consistency only — streak with one auto rest day per
  week, daily goal, milestones, celebrations. No leaderboards, lives/hearts, gems or points on prayers.
- Streak celebration: on opening the path, once a day, for 2+ day streaks — each day is a ladoo (Hanuman
  ji's prasad) on a brass thali; tiered copy (2, 3, 7, 11, 21, 40 "a Chalisa of days", 108), Mangalvar /
  Shanivar line, nearest next milestone. Logic in `journey.ts` (`streakCopy`), UI in `StreakCelebration.tsx`.
- Path visuals: each verse has an emblem from its own imagery (`emblem` in the content JSON →
  `src/components/Emblems.tsx`); scenery from the Hanuman story (`Scenery.tsx`). No cartoon of Hanuman
  himself. Rewards: result sheet with Hindi encouragement, combo, synthesised bell + vibration (toggle in
  Profile), marigold petal shower on milestones, section checkpoints (recite a section from memory).
- Design: warm ivory, muted saffron/terracotta, charcoal, subtle gold, Noto Sans Devanagari + Inter,
  mobile-first, calm; no loud religious decoration or competitive gamification.
- Progress in localStorage; no backend, no API keys.
