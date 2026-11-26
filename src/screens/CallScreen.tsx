import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import {
  CallIcon,
  CheckIcon,
  CloseIcon,
  KeyboardIcon,
  LettersIcon,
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
import { primeSpeech, speak, speechRecognitionSupported, stopSpeaking, useMicAnalyser, useSpeechRecognition } from '../lib/speech';
import { useStore } from '../store';
import { announceSessionEnd } from '../lib/session';
import { notify } from '../lib/notify';

type Phase = 'setup' | 'ringing' | 'live' | 'debrief';

/** Warm glow over a solid base, so nothing behind the call shows through. */
const CALL_BG = {
  background:
    'radial-gradient(120% 80% at 50% 30%, rgb(var(--primary) / 0.32), transparent 62%), rgb(var(--overlay))',
} as const;

/** Silence after you stop talking before your reply is sent, like a real call. */
const SILENCE_MS = 1500;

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
  /** Mic muted by the learner: no listening, and no automatic re-opening. */
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const ringTimer = useRef<number | undefined>(undefined);
  // Stable, so the camera tile doesn't re-request the camera on every render.
  const cameraFailed = useCallback(() => {
    setCameraOn(false);
    notify.warning('Camera not available', { description: 'Allow it in the browser’s address bar, or keep talking without video.' });
  }, []);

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
      window.clearTimeout(ringTimer.current);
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

    setMuted(false);
    setTranscriptOpen(false);
    // Unlock speech on phones while we are still inside the tap.
    primeSpeech();
    setPhase('ringing');
    const opening = openingLine(script, persona);
    window.clearTimeout(ringTimer.current);
    // A short ring, then Ping picks up and says hello.
    ringTimer.current = window.setTimeout(() => {
      setPhase('live');
      window.setTimeout(() => personaSay(opening.text, opening.translation), reduced ? 50 : 500);
    }, reduced ? 300 : 2200);
  };

  const endCall = () => {
    window.clearTimeout(ringTimer.current);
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

  /** The mic button is a mute switch, as on a real call. */
  const toggleMute = () => {
    if (muted) {
      setMuted(false);
      if (!personaSpeaking && !personaThinking && !finished) {
        recognition.start();
        setMicOn(true);
      }
    } else {
      setMuted(true);
      recognition.stop();
      recognition.setTranscript('');
      setMicOn(false);
    }
  };

  const liveText = (recognition.transcript || recognition.interim).trim();

  // Hands-free: when Ping finishes a line, start listening by itself.
  useEffect(() => {
    if (phase !== 'live' || finished || micOn || muted || typing || !supported) return;
    if (personaSpeaking || personaThinking) return;
    if (turns[turns.length - 1]?.speaker !== 'persona') return;
    const t = window.setTimeout(() => {
      recognition.start();
      setMicOn(true);
    }, 350);
    return () => window.clearTimeout(t);
    // recognition is a fresh object each render; start is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, finished, micOn, muted, typing, supported, personaSpeaking, personaThinking, turns]);

  // Send your reply once you pause, instead of needing a second tap.
  // The latest submit lives in a ref: the call clock re-renders every second,
  // and a changing dependency would keep restarting the silence timer.
  const submitRef = useRef(submitUtterance);
  submitRef.current = submitUtterance;
  useEffect(() => {
    if (phase !== 'live' || !micOn || !liveText) return;
    const t = window.setTimeout(() => void submitRef.current(), SILENCE_MS);
    return () => window.clearTimeout(t);
  }, [phase, micOn, liveText]);

  // A call takes the whole screen: stop the page behind it from scrolling.
  useEffect(() => {
    if (phase !== 'live' && phase !== 'ringing') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  // Mic blocked or missing: fall back to typing and say why.
  const micBlocked = recognition.error === 'not-allowed' || recognition.error === 'service-not-allowed' || recognition.error === 'audio-capture';
  useEffect(() => {
    if (micBlocked) {
      setMicOn(false);
      setTyping(true);
    }
  }, [micBlocked]);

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

  if (phase === 'ringing') {
    return createPortal(<Ringing scenarioLabel={scenario.label} onCancel={endCall} reduced={!!reduced} />, document.body);
  }

  const script = getScript(scenario.id, targetLang);
  const hint = script ? hintFor(script, beat) : undefined;
  const suggestions = suggestionsFor(script, beat, learnerName);
  const pingAction: BuddyAction = reaction?.good
    ? 'celebrate'
    : personaSpeaking
      ? 'talk'
      : personaThinking
        ? 'thinking'
        : micOn
          ? 'listen'
          : finished
            ? 'celebrate'
            : 'idle';
  const status = finished
    ? 'Call complete'
    : personaSpeaking
      ? 'Speaking…'
      : personaThinking
        ? 'Thinking…'
        : micOn
          ? 'Listening to you'
          : muted
            ? 'You are muted'
            : 'Connected';
  const lastPersona = [...turns].reverse().find((t) => t.speaker === 'persona');
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const repeatSlower = () => {
    if (!lastPersona) return;
    const rate = 0.75;
    const done = showPersonaSpeaking(lastPersona.text, rate);
    recognition.stop();
    setMicOn(false);
    void speak(lastPersona.text, { locale: persona.voiceLocale, rate, onEnd: done });
  };

  // Rendered at <body> level: the page sits inside an animated (transformed)
  // container, which would otherwise trap a fixed layer under the app chrome.
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex flex-col overflow-hidden text-white"
      style={CALL_BG}
      role="dialog"
      aria-label={`Video call with Ping: ${scenario.label}`}
    >
      {/* Top bar: who you are talking to, status, timer */}
      <div className="relative z-20 flex items-start justify-between gap-3 px-4 pb-2 pt-[max(16px,env(safe-area-inset-top))] sm:px-6">
        <div className="min-w-0">
          <p className="font-display text-title font-bold leading-tight">Ping</p>
          <p className="mt-0.5 flex items-center gap-2 text-label text-white/75" aria-live="polite">
            <span className={cn('h-2 w-2 rounded-full', micOn ? 'bg-mastery' : personaSpeaking ? 'bg-primary' : 'bg-white/50')} />
            {status}
            <span className="tnum text-white/55">· {clock}</span>
          </p>
          <p className="mt-1 text-micro text-white/55">
            {scenario.label} · {lang.name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTranscriptOpen((v) => !v)}
          aria-pressed={transcriptOpen}
          className="cursor-pointer rounded-pill bg-white/10 px-3.5 py-2 text-label font-medium backdrop-blur-md transition-colors hover:bg-white/20"
        >
          Transcript
        </button>
      </div>

      {/* Ping's "video": big, centred, glowing while he talks */}
      <div className="relative flex flex-1 items-center justify-center">
        {personaSpeaking && !reduced && (
          <>
            {[0, 1].map((i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute h-[min(62vw,320px)] w-[min(62vw,320px)] rounded-full border-2 border-primary/50"
                initial={{ scale: 0.85, opacity: 0.6 }}
                animate={{ scale: 1.25, opacity: 0 }}
                transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
              />
            ))}
          </>
        )}
        <motion.div
          className="relative"
          animate={
            reduced
              ? undefined
              : reaction
                ? reaction.good
                  ? { y: [0, -18, 0, -6, 0] }
                  : { x: [0, -8, 8, -5, 0] }
                : { y: [0, -4, 0] }
          }
          transition={reaction ? { duration: 0.7 } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <PingCharacterArt
            action={pingAction}
            size={Math.round(Math.min(300, typeof window !== 'undefined' ? window.innerWidth * 0.58 : 300))}
            reduced={!!reduced}
            speaking={personaSpeaking}
          />
          <AnimatePresence>
            {reaction && (
              <motion.span
                key={reaction.id}
                className={cn(
                  'absolute -top-2 right-0 rounded-pill px-3 py-1 text-label font-bold shadow-e2',
                  reaction.good ? 'bg-mastery text-white' : 'bg-warn text-white',
                )}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {reaction.good ? 'Nice!' : 'Try again'}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Your own tile, top-right like any video call */}
        <SelfTile
          name={learnerName || 'You'}
          cameraOn={cameraOn}
          onCameraError={cameraFailed}
          analyser={analyser}
          listening={micOn}
          muted={muted}
        />
      </div>

      {/* Subtitles, help and typing, just above the controls */}
      <div className="relative z-20 mx-auto w-full max-w-2xl px-4">
        <AnimatePresence initial={false}>
          {helpOpen && !finished && suggestions.length > 0 && (
            <motion.div
              key={`help-${beat}`}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-3 flex flex-wrap justify-center gap-2"
            >
              {suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    void speak(sug, { locale: persona.voiceLocale, rate: 0.85 });
                    if (typing) setTyped(sug);
                  }}
                  className="flex cursor-pointer items-center gap-1.5 rounded-pill bg-white/12 px-3 py-1.5 text-label backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  <SpeakerIcon size={13} className="shrink-0 text-primary" />
                  {sug}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="min-h-[76px] text-center" aria-live="polite">
          {micOn ? (
            <p className="inline-block rounded-xl bg-black/45 px-4 py-2 text-lead text-white backdrop-blur-sm">
              <span className="mr-2 text-micro font-semibold uppercase tracking-widest text-mastery">You</span>
              {liveText || 'Listening… just talk'}
            </p>
          ) : showCaptions && lastPersona ? (
            <div className="inline-block rounded-xl bg-black/45 px-4 py-2 backdrop-blur-sm" style={{ opacity: Math.max(0.35, fog.captions) }}>
              <p className="font-display text-lead">{lastPersona.text}</p>
              {showTranslation && lastPersona.translation && (
                <p className="mt-0.5 text-label text-white/70">{lastPersona.translation}</p>
              )}
            </div>
          ) : !lastPersona ? (
            <p className="text-label text-white/60">Connecting…</p>
          ) : null}
          {finished && (
            <p className="mt-2 text-label font-medium text-mastery">Scene complete. End the call to see your debrief.</p>
          )}
          {!micOn && !finished && hint && !helpOpen && lastPersona && !personaSpeaking && (
            <p className="mt-2 text-micro text-white/55">{hint}</p>
          )}
        </div>

        {micBlocked && (
          <p className="mx-auto mb-2 max-w-md rounded-xl bg-warn/25 px-3.5 py-2 text-center text-label text-white">
            Your microphone is blocked. Allow it in the browser’s address bar to talk, or type your replies below.
          </p>
        )}
        {!supported && (
          <p className="mx-auto mb-2 max-w-md rounded-xl bg-warn/25 px-3.5 py-2 text-center text-label text-white">
            This browser can’t hear you. Open SpeakUp in Chrome or Edge to talk, or type your replies below.
          </p>
        )}

        {(typing || !supported) && !finished && (
          <form
            className="mb-3 flex gap-2"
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
              autoFocus
              className="min-w-0 flex-1 rounded-pill border border-white/20 bg-black/40 px-4 py-2.5 text-body text-white outline-none placeholder:text-white/45 focus:border-primary"
            />
            <Button type="submit" disabled={!typed.trim() || personaThinking}>
              Send
            </Button>
          </form>
        )}
        {misses >= 2 && !finished && (
          <div className="mb-2 text-center">
            <button type="button" onClick={skipLine} className="cursor-pointer rounded-pill px-3 py-1 text-micro font-semibold text-warn hover:bg-white/10">
              Skip this line
            </button>
          </div>
        )}
      </div>

      {/* Call controls */}
      <div className="relative z-20 flex items-start justify-center gap-1.5 px-2 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 min-[420px]:gap-3 sm:gap-5">
        {supported && (
          <CallButton label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} active={!muted} disabled={micBlocked}>
            {muted ? <MicOffIcon size={22} /> : <MicIcon size={22} />}
          </CallButton>
        )}
        <CallButton label={cameraOn ? 'Camera off' : 'Camera'} onClick={() => setCameraOn((v) => !v)} active={cameraOn}>
          <CallIcon size={22} />
        </CallButton>
        <CallButton label="Captions" onClick={() => setShowCaptions((v) => !v)} active={showCaptions}>
          <LettersIcon size={22} />
        </CallButton>
        <CallButton label="Slower" onClick={repeatSlower} disabled={!lastPersona || personaSpeaking}>
          <SpeakerIcon size={22} />
        </CallButton>
        <CallButton label="Help" onClick={() => setHelpOpen((v) => !v)} active={helpOpen} disabled={finished}>
          <SparkIcon size={22} />
        </CallButton>
        {supported && (
          <CallButton
            label="Type"
            onClick={() => {
              setTyping((v) => !v);
              recognition.stop();
              setMicOn(false);
            }}
            active={typing}
            disabled={finished}
          >
            <KeyboardIcon size={22} />
          </CallButton>
        )}
        <CallButton label="End" onClick={endCall} danger>
          <CloseIcon size={24} />
        </CallButton>
      </div>

      {/* Transcript drawer */}
      <AnimatePresence>
        {transcriptOpen && (
          <motion.aside
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="absolute inset-y-0 right-0 z-30 flex w-[min(92vw,380px)] flex-col bg-surface text-fg shadow-2xl"
            aria-label="Transcript"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 pb-3 pt-[max(16px,env(safe-area-inset-top))]">
              <p className="text-lead font-semibold">Transcript</p>
              <div className="flex items-center gap-1.5">
                <Toggle label="Translate" on={showTranslation} onToggle={() => setShowTranslation((v) => !v)} />
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(false)}
                  aria-label="Close transcript"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-elevated hover:text-fg"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            </div>
            <div ref={transcriptRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3">
              {turns.length === 0 && <p className="text-label text-fg-muted">Nothing said yet.</p>}
              {turns.map((turn) => (
                <TurnRow key={turn.id} turn={turn} showTranslation={showTranslation} />
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

/** One round call button with a label underneath, as in any video-call app. */
function CallButton({
  label,
  onClick,
  children,
  active = false,
  danger = false,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="flex w-11 flex-col items-center gap-1.5 min-[420px]:w-14 sm:w-16">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={danger ? undefined : active}
        className={cn(
          'grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 min-[420px]:h-14 min-[420px]:w-14',
          danger
            ? 'bg-danger text-white hover:brightness-110'
            : active
              ? 'bg-white text-overlay hover:bg-white/90'
              : 'bg-white/15 text-white backdrop-blur-md hover:bg-white/25',
        )}
      >
        {children}
      </button>
      <span className="whitespace-nowrap text-center text-[10px] leading-tight text-white/75 min-[420px]:text-micro">{label}</span>
    </div>
  );
}

/** The ring screen before Ping picks up. */
function Ringing({ scenarioLabel, onCancel, reduced }: { scenarioLabel: string; onCancel: () => void; reduced: boolean }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-between px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(48px,env(safe-area-inset-top))] text-white"
      style={CALL_BG}
      role="dialog"
      aria-label="Calling Ping"
    >
      <div className="text-center">
        <p className="text-label text-white/70">{scenarioLabel}</p>
        <p className="mt-1 font-display text-headline font-bold">Ping</p>
        <p className="mt-1 text-label text-white/70" aria-live="polite">Calling…</p>
      </div>
      <div className="relative grid place-items-center">
        {!reduced &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute h-56 w-56 rounded-full border border-white/30"
              initial={{ scale: 0.7, opacity: 0.7 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 2.1, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}
            />
          ))}
        <div className="grid h-48 w-48 place-items-center overflow-hidden rounded-full bg-white/10">
          <PingCharacterArt action="wave" size={190} reduced={reduced} />
        </div>
      </div>
      <CallButton label="Cancel" onClick={onCancel} danger>
        <CloseIcon size={24} />
      </CallButton>
    </div>
  );
}

/** Your own little tile: your camera if you turn it on, otherwise your initial and a voice meter. */
function SelfTile({
  name,
  cameraOn,
  onCameraError,
  analyser,
  listening,
  muted,
}: {
  name: string;
  cameraOn: boolean;
  onCameraError: () => void;
  analyser: AnalyserNode | null;
  listening: boolean;
  muted: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!cameraOn) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(onCameraError);
    // The picture never leaves this device: no recording, no upload.
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraOn, onCameraError]);

  return (
    <div className="absolute right-4 top-2 z-20 h-40 w-28 overflow-hidden rounded-2xl border border-white/20 bg-black/40 shadow-e3 backdrop-blur-md sm:right-6 sm:h-48 sm:w-36">
      {cameraOn ? (
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" aria-label="Your camera" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 px-2">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-primary font-display text-title font-bold text-on-primary">
            {name.charAt(0).toUpperCase()}
          </span>
          <div className="w-full">
            <LiveWaveform analyser={analyser} active={listening} height={22} />
          </div>
        </div>
      )}
      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-pill bg-black/55 px-2 py-0.5 text-micro text-white">
        {muted && <MicOffIcon size={11} />}
        You
      </span>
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
