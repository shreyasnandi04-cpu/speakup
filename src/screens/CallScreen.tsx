import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import {
  CallIcon,
  CheckIcon,
  CloseIcon,
  MicIcon,
  MicOffIcon,
  SparkIcon,
  SpeakerIcon,
} from '../components/ui/Icons';
import { LiveWaveform } from '../components/ui/Waveform';
import { PingCharacterArt, type BuddyAction } from '../components/PingCharacterArt';
import { popIn, riseIn, staggerParent, staticVariants } from '../design/motion';
import {
  LANGUAGES,
  SCENARIOS,
  languageByCode,
  personasForLang,
  type Persona,
  type Scenario,
} from '../engine/content';
import {
  getScript,
  hintFor,
  openingLine,
  respond,
  scenariosAvailable,
  suggestionsFor,
  type Correction,
  type Turn,
} from '../engine/conversation';
import { fogAt } from '../engine/fog';
import { computeTower } from '../engine/tower';
import { cn } from '../lib/cn';
import { speak, speechRecognitionSupported, stopSpeaking, useMicAnalyser, useSpeechRecognition } from '../lib/speech';
import { useStore } from '../store';
import { announceSessionEnd } from '../lib/session';

type Phase = 'setup' | 'live' | 'debrief';

function estimatePersonaSpeechMs(text: string, rate: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length || 1;
  const wordsPerMinute = 145 * Math.max(0.7, rate);
  return Math.min(7200, Math.max(1300, (words / wordsPerMinute) * 60000 + 450));
}

/** Monotonic ids so two turns in the same millisecond never share a React key. */
let turnSeq = 0;
const nextTurnId = (prefix: string) => `${prefix}-${Date.now()}-${++turnSeq}`;

/** Languages that currently have at least one scripted call, for the empty state. */
const SCRIPTED_LANGS = LANGUAGES.filter((l) => scenariosAvailable(l.code, SCENARIOS).length > 0);

export function CallScreen() {
  const targetLang = useStore((s) => s.profile.targetLang);
  const learnerName = useStore((s) => s.profile.name);
  const answer = useStore((s) => s.answer);
  const skills = useStore((s) => s.skills);
  const passedTests = useStore((s) => s.passedTests);
  const lang = languageByCode(targetLang);

  // Calls inherit the altitude you have actually climbed to.
  const fog = useMemo(() => {
    const t = computeTower(targetLang, skills, passedTests);
    return fogAt(t.built + 1, t.height);
  }, [targetLang, skills, passedTests]);
  const reduced = useReducedMotion();

  const personas = personasForLang(targetLang);
  const scenarios = scenariosAvailable(targetLang, SCENARIOS);

  const [phase, setPhase] = useState<Phase>('setup');
  const [persona, setPersona] = useState<Persona | null>(personas[0] ?? null);
  const [scenario, setScenario] = useState<Scenario | null>(scenarios[0] ?? null);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [beat, setBeat] = useState(0);
  const [personaSpeaking, setPersonaSpeaking] = useState(false);
  const [personaThinking, setPersonaThinking] = useState(false);
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [micOn, setMicOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  /** Misses on the current beat: drives rotating reprompts, auto-help and skip. */
  const [misses, setMisses] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  /** Short-lived reaction shown over the stage after each reply. */
  const [reaction, setReaction] = useState<{ id: number; good: boolean } | null>(null);
  const [stars, setStars] = useState(3);

  const { analyser } = useMicAnalyser(micOn && phase === 'live');
  const recognition = useSpeechRecognition(persona?.voiceLocale ?? lang.locale);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const personaVisualTimer = useRef<number | undefined>(undefined);
  const supported = speechRecognitionSupported();

  // Reset persona/scenario when the learner switches language.
  useEffect(() => {
    setPersona(personas[0] ?? null);
    setScenario(scenarios[0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetLang]);

  useEffect(() => {
    if (phase !== 'live') return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  // Scroll only the transcript box. scrollIntoView moved the whole page on
  // every turn, which on a phone yanked the mic button off screen.
  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [turns, reduced]);

  useEffect(() => {
    if (!reaction) return;
    const t = window.setTimeout(() => setReaction(null), 1400);
    return () => window.clearTimeout(t);
  }, [reaction]);

  useEffect(
    () => () => {
      stopSpeaking();
      window.clearTimeout(personaVisualTimer.current);
    },
    [],
  );

  const showPersonaSpeaking = useCallback((text: string, rate: number) => {
    const started = performance.now();
    const visualMs = estimatePersonaSpeechMs(text, rate);

    setPersonaThinking(false);
    setPersonaSpeaking(true);
    window.clearTimeout(personaVisualTimer.current);
    // Fallback for when the browser never fires onEnd (e.g. no voice installed
    // for this language). It used to be at least 8s, which locked the mic
    // button long after a short line had finished.
    personaVisualTimer.current = window.setTimeout(() => setPersonaSpeaking(false), visualMs + 1500);

    return () => {
      const remaining = Math.max(280, visualMs - (performance.now() - started));
      window.clearTimeout(personaVisualTimer.current);
      personaVisualTimer.current = window.setTimeout(() => setPersonaSpeaking(false), remaining);
    };
  }, []);

  const personaSay = useCallback(
    (text: string, translation?: string) => {
      setTurns((prev) => [
        ...prev,
        { id: nextTurnId('p'), speaker: 'persona', text, translation, at: Date.now() },
      ]);
      const base = persona?.pace === 'slow' ? 0.82 : persona?.pace === 'fast' ? 1.12 : 0.96;
      const rate = base * (0.9 + fog.rate * 0.2);
      const finishSpeaking = showPersonaSpeaking(text, rate);
      void speak(text, {
        locale: persona?.voiceLocale ?? lang.locale,
        // The Fog: the persona's pace is their own, then altitude speeds it up.
        rate,
        onEnd: finishSpeaking,
      });
    },
    [persona, lang.locale, fog.rate, showPersonaSpeaking],
  );

  const startCall = () => {
    if (!persona || !scenario) return;
    const script = getScript(scenario.id, targetLang);
    if (!script) return;

    setPhase('live');
    setTurns([]);
    setBeat(0);
    setCorrections([]);
    setElapsed(0);
    setFinished(false);
    setMisses(0);
    setHelpOpen(false);
    setTyped('');
    setStars(3);
    setPersonaThinking(false);
    setPersonaSpeaking(false);
    window.clearTimeout(personaVisualTimer.current);

    const opening = openingLine(script, persona);
    // Brief delay so the call UI is mounted before audio starts.
    window.setTimeout(() => personaSay(opening.text, opening.translation), 450);
  };

  const endCall = () => {
    recognition.stop();
    stopSpeaking();
    setMicOn(false);
    setPersonaSpeaking(false);
    setPersonaThinking(false);
    window.clearTimeout(personaVisualTimer.current);
    setPhase('debrief');
  };

  /** Sends one learner turn (spoken or typed) through the scripted engine. */
  const sendReply = useCallback(
    async (text: string, kind: 'speech' | 'typed') => {
      if (!text || !persona || !scenario) return;
      const script = getScript(scenario.id, targetLang);
      if (!script) return;

      setTurns((prev) => [...prev, { id: nextTurnId('l'), speaker: 'learner', text, at: Date.now() }]);
      setPersonaThinking(true);
      const res = await respond(script, persona, beat, text, misses);

      // Spoken turns are speaking evidence (and the only XP source); typed
      // turns still train the skill but earn no XP, same rule as everywhere.
      if (res.skillId) {
        answer(res.skillId, res.advanced, 6000 * (1 - res.match) + 2500, kind);
      }
      if (res.corrections.length) {
        setCorrections((prev) => [...prev, ...res.corrections]);
      }
      setReaction({ id: Date.now(), good: res.advanced });
      if (res.advanced) {
        setMisses(0);
        setHelpOpen(false);
      } else {
        setMisses((m) => m + 1);
        setStars((st) => Math.max(1, st - (misses >= 1 ? 1 : 0)));
        // After a miss, show the model replies automatically.
        setHelpOpen(true);
      }
      setBeat(res.nextBeat);
      if (res.finished) setFinished(true);

      window.setTimeout(() => personaSay(res.reply, res.translation), reduced ? 100 : 500);
    },
    [persona, scenario, targetLang, beat, misses, answer, personaSay, reduced],
  );

  /** Sends whatever the recognizer has captured as the learner's turn. */
  const submitUtterance = useCallback(async () => {
    const text = (recognition.transcript || recognition.interim).trim();
    recognition.stop();
    setMicOn(false);
    recognition.setTranscript('');
    await sendReply(text, 'speech');
  }, [recognition, sendReply]);

  const submitTyped = () => {
    const text = typed.trim();
    if (!text || personaThinking) return;
    setTyped('');
    void sendReply(text, 'typed');
  };

  /** After repeated misses the learner can move on; the beat counts as a miss. */
  const skipLine = () => {
    if (!scenario || !persona) return;
    const script = getScript(scenario.id, targetLang);
    if (!script) return;
    const current = script.beats[beat];
    if (current) answer(current.skillId, false, 9000, 'typed');
    const nextBeat = beat + 1;
    const next = script.beats[nextBeat];
    setMisses(0);
    setHelpOpen(false);
    setStars((st) => Math.max(1, st - 1));
    setBeat(nextBeat);
    if (next) {
      personaSay(next.say[persona.id] ?? Object.values(next.say)[0], next.translation);
    } else {
      setFinished(true);
      personaSay(script.closing[persona.id] ?? Object.values(script.closing)[0]);
    }
  };

  const toggleMic = () => {
    if (micOn) {
      void submitUtterance();
    } else {
      recognition.start();
      setMicOn(true);
    }
  };

  if (!persona || !scenario) {
    return (
      <Card>
        <div className="py-16 text-center">
          <p className="text-body font-medium">No conversation scenarios for {lang.name} yet</p>
          <p className="mx-auto mt-2 max-w-sm text-label text-fg-muted">
            Scripted calls are available in {SCRIPTED_LANGS.map((l) => l.name).join(', ')}. Switch
            language to try one.
          </p>
        </div>
      </Card>
    );
  }

  if (phase === 'setup') {
    return (
      <Setup
        scenarios={scenarios}
        scenario={scenario}
        onScenario={setScenario}
        onStart={startCall}
        supported={supported}
      />
    );
  }

  if (phase === 'debrief') {
    return (
      <Debrief
        turns={turns}
        corrections={corrections}
        scenario={scenario}
        elapsed={elapsed}
        stars={finished ? stars : 0}
        onAgain={startCall}
        onDone={() => setPhase('setup')}
      />
    );
  }

  const script = getScript(scenario.id, targetLang);
  const hint = script ? hintFor(script, beat) : undefined;
  const suggestions = suggestionsFor(script, beat, learnerName);
  const live = (recognition.transcript || recognition.interim).trim();
  const pingAction: BuddyAction = personaSpeaking
    ? 'talk'
    : personaThinking
      ? 'thinking'
      : micOn
        ? 'listen'
        : finished
          ? 'celebrate'
          : 'wave';
  const callStatus = personaSpeaking ? 'Ping speaking' : personaThinking ? 'Ping thinking' : micOn ? 'Listening to you' : finished ? 'Complete' : 'Connected';
  const lastTurn = turns[turns.length - 1];
  const petBubble = micOn
    ? live || 'I am listening...'
    : personaThinking
      ? 'Let me think through that.'
      : lastTurn?.speaker === 'persona'
        ? lastTurn.text
        : 'Pick up when you are ready.';
  const petCanRoam = !micOn && !personaSpeaking && !personaThinking && !finished;

  return (
    <div className="flex flex-col gap-4">
      <Card padded={false} className="overflow-hidden">
        {/* Ping companion-call stage */}
        <div className="relative overflow-hidden bg-bg px-4 py-4 sm:px-5">
          <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
            <Badge tone="danger">
              <span className="mr-0.5 inline-block h-1.5 w-1.5 rounded-full bg-danger" />
              Live
            </Badge>
            <Badge>Ping companion call</Badge>
            <Badge>
              <span className="tnum">
                {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
                {String(elapsed % 60).padStart(2, '0')}
              </span>
            </Badge>
          </div>

          <button
            onClick={endCall}
            aria-label="End call"
            className="absolute right-4 top-4 z-20 grid h-11 w-11 place-items-center rounded-pill bg-danger/15 text-danger transition-colors hover:bg-danger/25 cursor-pointer"
          >
            <CloseIcon size={18} />
          </button>

          <div className="relative mt-12 min-h-[430px] overflow-hidden rounded-card border border-line bg-gradient-to-b from-elevated via-bg to-surface">
            <div className="pointer-events-none absolute inset-0 opacity-75">
              <span className="absolute left-[8%] top-20 h-10 w-16 bg-surface/65" />
              <span className="absolute left-[18%] top-16 h-6 w-20 bg-surface/55" />
              <span className="absolute right-[12%] top-24 h-8 w-24 bg-surface/60" />
              <span className="absolute bottom-[86px] left-[7%] h-10 w-7 bg-line/35" />
              <span className="absolute bottom-[122px] left-[5%] h-9 w-20 bg-mastery/25" />
              <span className="absolute bottom-[86px] right-[9%] h-12 w-8 bg-line/35" />
              <span className="absolute bottom-[132px] right-[6%] h-10 w-24 bg-mastery/25" />
            </div>

            <div className="absolute left-4 top-4 z-20 max-w-[260px] rounded-card border border-line bg-bg/80 px-3.5 py-2.5 backdrop-blur-md">
              <p className="font-display text-lead font-semibold text-fg">Ping</p>
              <p className="text-micro text-fg-subtle">
                {callStatus} · {lang.name}
              </p>
            </div>

            <div className="absolute right-4 top-4 z-20 hidden max-w-[260px] rounded-card border border-line bg-bg/80 px-3.5 py-2.5 backdrop-blur-md sm:block">
              <p className="text-micro font-semibold uppercase tracking-[0.08em] text-primary">Scene</p>
              <p className="mt-1 text-label font-medium text-fg">{scenario.label}</p>
              <p className="mt-0.5 text-micro text-fg-muted">{hint && !finished ? hint : scenario.goal}</p>
            </div>

            <motion.div
              style={{ x: '-50%' }}
              className="absolute bottom-[18px] z-30 grid h-[272px] w-[min(86vw,430px)] place-items-end"
              animate={
                reduced
                  ? { left: '50%' }
                  : petCanRoam
                    ? { left: ['38%', '64%', '46%', '70%', '35%'] }
                    : { left: micOn ? '42%' : personaSpeaking ? '58%' : '50%' }
              }
              transition={
                reduced
                  ? { duration: 0 }
                  : petCanRoam
                    ? { duration: 12, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.55, ease: 'easeInOut' }
              }
            >
              <motion.div
                className="mb-3 w-full max-w-[390px]"
                key={petBubble}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.24, ease: 'easeOut' }}
              >
                <div className="rounded-2xl rounded-br-sm border border-line bg-bg/90 px-4 py-3 text-center shadow-e2 backdrop-blur-md">
                  <p className={cn('text-label font-medium', micOn ? 'text-primary' : 'text-fg')}>
                    {petBubble}
                  </p>
                  {showTranslation && !micOn && lastTurn?.translation && (
                    <p className="mt-1 text-micro text-fg-muted">{lastTurn.translation}</p>
                  )}
                </div>
              </motion.div>

              <motion.div
                className="relative grid h-[148px] w-[136px] place-items-center"
                animate={reduced ? undefined : personaSpeaking ? { y: [0, -3, 0], scale: [1, 1.02, 1] } : { y: [0, -2, 0] }}
                transition={reduced ? undefined : { duration: personaSpeaking ? 0.75 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span className="absolute bottom-2 h-4 w-24 rounded-[4px] bg-overlay/22" />
                <AnimatePresence>
                  {reaction && (
                    <motion.span
                      key={reaction.id}
                      className={cn(
                        'absolute -right-10 top-0 z-10 rounded-pill px-3 py-1 text-micro font-bold shadow-e2',
                        reaction.good ? 'bg-mastery text-white' : 'bg-warn text-white',
                      )}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.3, rotate: -15, y: 10 }}
                      animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: [-15, 8, 0], y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                    >
                      {reaction.good ? 'Nice!' : 'Try again'}
                    </motion.span>
                  )}
                </AnimatePresence>
                <motion.div
                  key={reaction?.id ?? 'still'}
                  animate={
                    reduced || !reaction
                      ? undefined
                      : reaction.good
                        ? { y: [0, -26, 0, -10, 0], rotate: [0, -6, 6, 0] }
                        : { x: [0, -8, 8, -5, 0] }
                  }
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                >
                <PingCharacterArt
                  action={reaction?.good ? 'celebrate' : pingAction}
                  reduced={!!reduced}
                  size={132}
                  boosted
                  facing={micOn ? 'left' : 'right'}
                  speaking={personaSpeaking}
                />
                </motion.div>
              </motion.div>
            </motion.div>

            <div className="absolute bottom-[72px] right-4 z-20 grid h-20 w-24 place-items-center rounded-card border border-line bg-bg/80 backdrop-blur-md">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/12 text-primary">
                <MicIcon size={18} />
              </div>
              <p className="text-micro text-fg-subtle">You</p>
            </div>

            <div className="absolute bottom-[84px] left-4 z-20 block max-w-[240px] rounded-card border border-line bg-bg/80 px-3 py-2 text-micro text-fg-muted backdrop-blur-md sm:hidden">
              {hint && !finished ? hint : scenario.goal}
            </div>

          </div>
        </div>

        {/* Caption bar — legibility itself is the difficulty curve (the Fog). */}
        <div className="min-h-[92px] border-t border-line bg-surface px-5 py-4">
          <AnimatePresence mode="wait">
            {showCaptions && (
              <motion.div
                key={turns[turns.length - 1]?.id ?? 'empty'}
                variants={reduced ? staticVariants : riseIn}
                initial="hidden"
                animate="show"
                exit="exit"
                aria-live="polite"
                style={{ opacity: Math.max(0.25, fog.captions) }}
              >
                {turns.length === 0 ? (
                  <p className="text-label text-fg-subtle">Calling Ping…</p>
                ) : (
                  <>
                    <p className="font-display text-lead">{turns[turns.length - 1].text}</p>
                    {showTranslation && turns[turns.length - 1].translation && (
                      <p className="mt-1 text-label text-fg-muted">
                        {turns[turns.length - 1].translation}
                      </p>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mic + controls */}
        <div className="border-t border-line px-5 py-4">
          <LiveWaveform analyser={analyser} active={micOn} height={56} />

          <div className="mt-3 min-h-[24px]">
            {micOn && (
              <p className="text-label text-fg-muted" aria-live="polite">
                {live || 'Listening…'}
              </p>
            )}
            {!micOn && hint && !finished && !helpOpen && (
              <p className="text-label text-fg-subtle">{hint}</p>
            )}
            {finished && (
              <p className="text-label text-mastery">
                Scenario complete — end the call to see your debrief.
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              size="lg"
              variant={micOn ? 'danger' : 'primary'}
              onClick={toggleMic}
              disabled={!supported || personaSpeaking}
              icon={micOn ? <MicOffIcon size={19} /> : <MicIcon size={19} />}
            >
              {micOn ? 'Send reply' : 'Start speaking'}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                const last = [...turns].reverse().find((t) => t.speaker === 'persona');
                if (last) {
                  const rate = 0.75;
                  const finishSpeaking = showPersonaSpeaking(last.text, rate);
                  void speak(last.text, {
                    locale: persona.voiceLocale,
                    rate,
                    onEnd: finishSpeaking,
                  });
                }
              }}
              icon={<SpeakerIcon size={18} />}
            >
              Repeat slower
            </Button>
            <Button size="lg" variant="danger" onClick={endCall} icon={<CallIcon size={18} />}>
              End
            </Button>
          </div>

          {!finished && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setHelpOpen((v) => !v)}
                className="cursor-pointer rounded-pill px-3 py-1.5 text-micro font-semibold text-primary transition-colors hover:bg-primary/10"
              >
                {helpOpen ? 'Hide suggestions' : 'Need help? Show suggestions'}
              </button>
              {supported && (
                <button
                  type="button"
                  onClick={() => setTyping((v) => !v)}
                  className="cursor-pointer rounded-pill px-3 py-1.5 text-micro font-semibold text-fg-muted transition-colors hover:bg-elevated"
                >
                  {typing ? 'Use the mic' : 'Type instead'}
                </button>
              )}
              {misses >= 2 && (
                <button
                  type="button"
                  onClick={skipLine}
                  className="cursor-pointer rounded-pill px-3 py-1.5 text-micro font-semibold text-warn transition-colors hover:bg-warn/10"
                >
                  Skip this line
                </button>
              )}
            </div>
          )}

          <AnimatePresence initial={false}>
            {helpOpen && !finished && suggestions.length > 0 && (
              <motion.div
                key={`help-${beat}`}
                initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, height: 'auto', y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <p className="mt-3 text-center text-micro text-fg-subtle">
                  Tap to hear it, then say it in your own words
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {suggestions.map((sug, i) => (
                    <motion.button
                      key={sug}
                      type="button"
                      initial={reduced ? false : { opacity: 0, scale: 0.8, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 22, delay: reduced ? 0 : i * 0.07 }}
                      whileHover={reduced ? undefined : { y: -2 }}
                      whileTap={reduced ? undefined : { scale: 0.95 }}
                      onClick={() => {
                        void speak(sug, { locale: persona.voiceLocale, rate: 0.85 });
                        if (typing || !supported) setTyped(sug);
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-pill border border-primary/30 bg-primary/8 px-3.5 py-2 text-left text-label text-fg transition-colors hover:bg-primary/15"
                    >
                      <SpeakerIcon size={14} className="shrink-0 text-primary" />
                      {sug}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {(typing || !supported) && !finished && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submitTyped();
              }}
            >
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={`Reply in ${lang.name}…`}
                aria-label={`Type your reply in ${lang.name}`}
                lang={lang.locale}
                className="min-w-0 flex-1 rounded-pill border border-line bg-bg px-4 py-2.5 text-body outline-none transition-colors focus:border-primary"
              />
              <Button type="submit" disabled={!typed.trim() || personaThinking}>
                Send
              </Button>
            </form>
          )}

          {!supported && (
            <p className="mt-3 rounded-card border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-label text-warn">
              Speech recognition is not available in this browser (Safari and Firefox lack it).
              You can type your replies instead, or open SpeakUp in Chrome or Edge to speak.
            </p>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Transcript"
          action={
            <div className="flex gap-2">
              <Toggle label="Captions" on={showCaptions} onToggle={() => setShowCaptions((v) => !v)} />
              <Toggle
                label="Translate"
                on={showTranslation}
                onToggle={() => setShowTranslation((v) => !v)}
              />
            </div>
          }
        />
        <div ref={transcriptRef} className="flex max-h-72 flex-col gap-2.5 overflow-y-auto">
          {turns.map((turn) => (
            <TurnRow key={turn.id} turn={turn} showTranslation={showTranslation} />
          ))}
        </div>
      </Card>
    </div>
  );
}

function Toggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={on}
      className={cn(
        'min-h-[44px] cursor-pointer rounded-pill px-3 text-label transition-colors',
        on ? 'bg-primary/15 text-primary hairline border-primary/30' : 'bg-elevated text-fg-muted hairline',
      )}
    >
      {label}
    </button>
  );
}

function TurnRow({
  turn,
  showTranslation,
}: {
  turn: Turn;
  showTranslation: boolean;
}) {
  const isLearner = turn.speaker === 'learner';
  return (
    <div className={cn('flex flex-col gap-0.5', isLearner && 'items-end')}>
      <span className="text-micro text-fg-subtle">{isLearner ? 'You' : 'Ping'}</span>
      <div
        className={cn(
          'max-w-[85%] rounded-card px-3.5 py-2.5',
          isLearner ? 'bg-primary/12 hairline border-primary/25' : 'bg-elevated hairline',
        )}
      >
        <p className="text-body">{turn.text}</p>
        {showTranslation && turn.translation && (
          <p className="mt-1 text-micro text-fg-subtle">{turn.translation}</p>
        )}
      </div>
    </div>
  );
}

function Setup({
  scenarios,
  scenario,
  onScenario,
  onStart,
  supported,
}: {
  scenarios: Scenario[];
  scenario: Scenario;
  onScenario: (s: Scenario) => void;
  onStart: () => void;
  supported: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div variants={staggerParent(3)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <h2 className="text-headline font-bold tracking-tight">Call Ping</h2>
        <p className="mt-1 max-w-xl text-body text-fg-muted">
          Pick a real-life moment. Ping plays the other person, you answer out loud, and you get a
          debrief at the end. Spoken answers earn XP.
        </p>
      </motion.div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <p className="mb-2.5 px-1 text-micro font-semibold uppercase tracking-widest text-fg-subtle">Choose a scene</p>
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Call scene">
            {scenarios.map((s, i) => {
              const active = s.id === scenario.id;
              return (
                <button
                  key={s.id}
                  role="radio"
                  aria-checked={active}
                  onClick={() => onScenario(s)}
                  className={cn(
                    'flex min-h-[76px] cursor-pointer items-start gap-3 rounded-card p-3.5 text-left transition-colors duration-200',
                    active ? 'border border-primary/50 bg-primary/10' : 'bg-surface/80 hairline hover:border-line-strong',
                  )}
                >
                  <span
                    className={cn(
                      'tnum grid h-8 w-8 shrink-0 place-items-center rounded-full text-micro font-bold',
                      active ? 'bg-primary text-on-primary' : 'bg-elevated text-fg-subtle hairline',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-body font-semibold leading-snug">{s.label}</span>
                    <span className="mt-0.5 block text-micro text-fg-muted">{s.goal}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div variants={reduced ? staticVariants : riseIn} className="lg:sticky lg:top-6">
          <Card padded={false} className="overflow-hidden">
            <div className="relative h-[200px] overflow-hidden bg-gradient-to-b from-elevated to-surface">
              <div className="absolute left-4 right-4 top-4 rounded-2xl rounded-bl-sm bg-surface px-3.5 py-2.5 text-label font-medium text-fg shadow-e1 hairline">
                {scenario.label}? I’ll start, you answer.
              </div>
              <motion.div
                style={{ x: '-50%' }}
                className="absolute bottom-2 grid place-items-center"
                animate={reduced ? { left: '50%' } : { left: ['46%', '56%', '44%', '50%'], y: [0, -2, 0] }}
                transition={reduced ? undefined : { duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              >
                <PingCharacterArt action="wave" size={112} boosted reduced={!!reduced} />
              </motion.div>
            </div>
            <div className="p-5">
              <p className="text-micro font-semibold uppercase tracking-widest text-primary">Your goal</p>
              <p className="mt-1 text-body font-medium">{scenario.goal}</p>
              <ul className="mt-4 flex flex-col gap-1.5 text-micro text-fg-muted">
                <li>• Captions stay on while you talk</li>
                <li>• Corrections and new words in the debrief</li>
              </ul>
              {!supported && (
                <p className="mt-4 rounded-card border border-warn/30 bg-warn/10 px-3 py-2.5 text-micro text-warn">
                  This browser can’t hear you. Open SpeakUp in Chrome or Edge to talk to Ping.
                </p>
              )}
              <Button block size="lg" className="mt-5" onClick={onStart} icon={<CallIcon size={19} />}>
                Start call
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

function Debrief({
  turns,
  corrections,
  scenario,
  elapsed,
  stars,
  onAgain,
  onDone,
}: {
  turns: Turn[];
  corrections: Correction[];
  scenario: Scenario;
  elapsed: number;
  /** 1-3 for a completed call, 0 when the call was ended early. */
  stars: number;
  onAgain: () => void;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const learnerTurns = turns.filter((t) => t.speaker === 'learner');
  useEffect(() => {
    announceSessionEnd();
  }, []);

  return (
    <motion.div
      variants={reduced ? staticVariants : popIn}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      <Card>
        <CardHeader
          title="Call debrief"
          subtitle={`${scenario.label} with Ping`}
        />
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <div className="flex items-end gap-2" aria-label={stars ? `${stars} of 3 stars` : 'Call not completed'}>
            {[1, 2, 3].map((n) => {
              const on = n <= stars;
              return (
                <motion.svg
                  key={n}
                  viewBox="0 0 24 24"
                  className={cn(n === 2 ? 'h-14 w-14' : 'h-10 w-10', on ? 'text-warn' : 'text-line-strong')}
                  initial={reduced ? false : { scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 11, delay: reduced ? 0 : 0.25 + n * 0.18 }}
                  aria-hidden
                >
                  <path
                    d="M12 2.8l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.15 6.38 20.1l1.07-6.27L2.9 9.4l6.3-.9L12 2.8z"
                    fill="currentColor"
                  />
                </motion.svg>
              );
            })}
          </div>
          <p className="text-label font-medium">
            {stars === 3
              ? 'Flawless call. You kept it flowing without help.'
              : stars === 2
                ? 'Great call. One or two stumbles, and you recovered.'
                : stars === 1
                  ? 'Call complete. Run it again to earn more stars.'
                  : 'Call ended early. Finish the scene to earn stars.'}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Duration" value={`${Math.floor(elapsed / 60)}m ${elapsed % 60}s`} />
          <Stat label="Your turns" value={`${learnerTurns.length}`} />
          <Stat label="Corrections" value={`${corrections.length}`} />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="What to fix"
          subtitle={
            corrections.length
              ? 'These have been added to your review queue.'
              : 'Nothing flagged this time.'
          }
        />
        {corrections.length === 0 ? (
          <div className="flex items-center gap-3 rounded-card border border-mastery/30 bg-mastery/10 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mastery/20 text-mastery">
              <CheckIcon size={18} />
            </span>
            <p className="text-label text-fg-muted">
              No high-confidence errors detected. That does not mean it was perfect — it means
              nothing tripped a rule we are sure about.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {corrections.map((c, i) => (
              <li key={i} className="rounded-card bg-elevated p-3.5 hairline">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-danger/15 px-2 py-0.5 font-display text-label text-danger line-through">
                    {c.learnerSaid}
                  </span>
                  <span className="text-fg-subtle">→</span>
                  <span className="rounded-md bg-mastery/15 px-2 py-0.5 font-display text-label text-mastery">
                    {c.shouldBe}
                  </span>
                </div>
                <p className="mt-2 text-label text-fg-muted">{c.note}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Full transcript" />
        <div className="flex flex-col gap-2.5">
          {turns.map((t) => (
            <TurnRow key={t.id} turn={t} showTranslation />
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2.5">
        <Button onClick={onAgain} icon={<SparkIcon size={18} />}>
          Run it again
        </Button>
        <Button variant="secondary" onClick={onDone}>
          Pick another scenario
        </Button>
      </div>
    </motion.div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-elevated p-3.5 hairline">
      <p className="text-micro text-fg-subtle">{label}</p>
      <p className="tnum mt-0.5 text-title font-semibold">{value}</p>
    </div>
  );
}
