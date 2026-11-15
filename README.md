# SpeakUp

An AI-native language learning platform built around adaptive mastery rather than a fixed skill tree — games, live AI conversation practice, and sound-by-sound pronunciation feedback.

Where most apps bolt AI conversation onto a decade-old gamification core, SpeakUp treats the adaptive-mastery model as the product's centre: the path is generated per learner and resequenced after every session.

## Features

**Adaptive mastery engine.** Every skill carries a live mastery probability from a Bayesian knowledge-tracing model, updated after each attempt rather than as a right/wrong tally. That feeds an FSRS-style spaced-repetition scheduler which decides item by item what to show next, so two learners on "day 40" see entirely different exercises. A CEFR estimate (A1–C2) is recalculated continuously instead of coming from a one-time placement test.

**Four game modes**, all drawing from the same scheduler:

- *Word match* — pair terms with meanings; tapping the target language plays it aloud
- *Sentence builder* — assemble sentences from tiles seeded with plausible distractors
- *Listening drill* — audio only; spelling stays hidden until you commit
- *Speed round* — 45 seconds with a combo multiplier

**AI conversation.** Live calls with multiple personas per language, each with a distinct regional accent, pace, and temperament. Live captions, optional translation, and a post-call debrief whose corrections feed straight back into the review queue.

**Pronunciation lab.** Per-phoneme scoring with a colour-coded track and specific articulation guidance (tongue position, stress placement) rather than a single "try again".

**Confidence-aware pacing.** Difficulty adapts to frustration signals — response latency, retries, streaks of misses. Behavioural signals only: no camera, no biometrics. That restraint is deliberate.

**Village story mode.** One village per CEFR stage: A1 Arrival Village, A2 Market Town, B1 Harbour City, B2 University Quarter, C1 The Capital, C2 The Summit. Walk into the bakery, station, diner or hotel and handle daily life in the target language: a match-the-columns warm-up, then a conversation where replies alternate between picking and building the sentence from word tiles (or speaking / typing). Three daily errands pay gems. Leaving a village needs every conversation in it plus that stage's band exam.

**The cast.** Original characters with jobs: Ping (guide), Bruno (bakery, food), Kiki (speed games), Professor Tortle (exams), Nova (pronunciation lab) and Rook (league rival). Animated SVG on one rig with idle, talk, cheer, sad and think moods.

**Game layer.** Streaks with local-time days and freezes, daily XP goal ring, week strip, hearts (lost on lesson mistakes, regenerate, refill with gems or by practising), combo banners, floating XP and gem rewards, streak and goal celebrations, a daily treasure chest, a weekly league, and Word Duel: an HP battle against Rook where fast correct answers strike and critical hits come every third in a row. Synthesized sound effects (on by default, switch off in Settings).

**Strict exams.** Six band exams (A1 to C2), each with equal reading, listening, writing (typed, no options) and speaking sections. Pass marks rise from 80% to 95% overall, and every section must also clear its own bar (70% at A1 rising to 85% at C2). Three failed attempts lock the exam until the lessons are done.

## Tech stack

React 19 · TypeScript · Vite 7 · Tailwind CSS · Framer Motion · Zustand · React Router

## Architecture

```
src/
├── engine/
│   ├── mastery.ts       Bayesian knowledge tracing + FSRS scheduler + CEFR estimation
│   ├── conversation.ts  Scenario dialogue graph and correction detection
│   └── content.ts       Languages, skills, vocabulary, sentences, personas
├── design/
│   └── motion.ts        Shared motion tokens — one rhythm across the whole app
├── components/ui/       Design-system primitives
├── games/               The four game modes
└── screens/             Route-level screens
```

`engine/mastery.ts` is pure TypeScript with no React or DOM dependencies, so the learning model can be reasoned about and tested in isolation. `engine/conversation.ts` exposes a deliberately narrow async `respond()` interface so a real LLM call can replace its body without touching the call screen.

Styling runs entirely on semantic design tokens (`--surface`, `--fg-muted`, `--mastery`…) defined once in `index.css`. Components never reference raw hex, which is why light and dark are peer themes rather than one being an inversion of the other. Both are verified at WCAG AA contrast.

## Running locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

```bash
npm run build                            # production build
npx tsc --noEmit -p tsconfig.app.json    # typecheck
```

## What's real, and what isn't

Worth being straight about, since this is a prototype:

- **Real:** speech recognition, text-to-speech, and the microphone waveform all run live through the Web Speech API and an `AnalyserNode`. These need **Chrome or Edge** — Safari and Firefox lack `SpeechRecognition`, and the app degrades with an explicit notice rather than failing silently.
- **Heuristic:** per-phoneme pronunciation scores. Browser speech APIs only expose a transcript, so scores are derived from transcript similarity weighted by which sounds are known to be hard for learners. A production build would swap in a forced aligner (wav2vec2/MFA) over the raw audio — `scorePronunciation()` is the single function that changes.
- **Scripted:** AI conversation, Ping's tutor chat and the village run on scenario dialogue graphs, not a language model. Every village from A1 to C2 is fully scripted in German, English and Spanish (19 scenes each); French and Japanese have the café scene. No API key is required.
- **Simulated:** league rivals, including Rook, are generated locally until online accounts exist. Your own XP is real.

Progress persists to `localStorage`; there is no backend.
