# Wisp — Voice-First AI Mantra Learning App (Gayatri Mantra MVP)

Product promise: "From hearing a prayer to confidently reciting it yourself."
Core loop: **Listen → Understand → Recite → Get Feedback → Improve → Remember.**

## Journey
1. **Welcome** — "Rediscover the wisdom within you." / "Learn the Gayatri Mantra, one line at a time. Listen, practise and find your rhythm." Title, intro, est. time, line count, "Start Learning".
2. **Overview** — 4 lines (Devanagari, transliteration, meaning, play button, status: Not started / Practising / Completed). Listen to full mantra. Content in a structured data file (extensible to more mantras).
   1. ॐ भूर्भुवः स्वः — Om Bhur Bhuvah Svah
   2. तत्सवितुर्वरेण्यं — Tat Savitur Varenyam
   3. भर्गो देवस्य धीमहि — Bhargo Devasya Dheemahi
   4. धियो यो नः प्रचोदयात् — Dhiyo Yo Nah Prachodayat
3. **Line learning** (most important) — "Line N of 4", large Sanskrit, transliteration, meaning, progress. Play / replay / slow playback, highlight while playing if timings exist. Mic button, recording status, live waveform, live transcription (interim vs final visible). Start / stop / retry / submit.

## Transcription
Browser SpeechRecognition first (hi-IN / sa), pluggable provider interface for Google STT later. Interim + final. Graceful mic-permission / unsupported-browser handling. Be transparent that Sanskrit recognition is experimental.

## Evaluation ("Recitation match", not pronunciation grading)
Word-level compare: recognised, missing, substituted, repeated, order; completeness; what to practise. E.g. "Almost there! You got 3 out of 4 words. Let's practise the final word once more." Actions: Retry / Listen again / Continue. Modular for future phoneme-level scoring.

## Proactive suggestions (deterministic rules from real attempt history)
Repeated missed word; line completed; struggling after multiple attempts; all four lines done → full recitation; repeated mistake → repeat the word 3 times. LLM optional/separate.

## Progress (localStorage, survives refresh)
Lines completed, attempts per line, best match score, repeatedly missed words, practice time, overall progress. Completion screen: lines practised, attempts, overall match, strongest line, weakest line, next action. CTAs: Practise complete mantra / Revise difficult lines.

## Design
Premium, calm, minimal, modern, not a religious website. Ivory bg, muted saffron/terracotta, charcoal text, subtle gold, spacious, rounded cards, soft shadows, elegant waveform. Mobile-first. Noto Sans Devanagari + clean modern sans. Avoid heavy religious imagery, loud saffron, icon clutter, generic dashboards, over-gamification.

## Tech
Next.js + TS + Tailwind; Web Speech API; Web Audio API; localStorage. No API keys. Audio asset config: reference recordings can be dropped into `public/audio/`; if missing, show a clear placeholder (never fake playback).
Components: WelcomeScreen, MantraOverview, LearningProgress, LineLearningScreen, AudioPlayer, RecordingController, LiveTranscription, RecitationFeedback, AIPracticeSuggestion, CompletionScreen.
Services: speechRecognitionService, audioPlaybackService, recitationEvaluationService, learningProgressService, practiceSuggestionService.

## Definition of done
Open app → start → view 4 lines → select line → listen (if asset) → recite with mic → live transcription → stop & submit → see recognised/missed words → contextual suggestions → retry & see progress change → all 4 lines → full mantra attempt → overall progress. No decorative/non-functional buttons; works on desktop and mobile.
