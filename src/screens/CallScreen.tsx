import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PersonaAvatar } from '../components/PersonaAvatar';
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
import { VocalSonar } from '../components/VocalSonar';
import { popIn, riseIn, staggerParent, staticVariants } from '../design/motion';
import {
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
  type Correction,
  type Turn,
} from '../engine/conversation';
import { fogAt } from '../engine/fog';
import { computeTower } from '../engine/tower';
import { cn } from '../lib/cn';
import { speak, speechRecognitionSupported, stopSpeaking, useMicAnalyser, useSpeechRecognition } from '../lib/speech';
import { useStore } from '../store';

type Phase = 'setup' | 'live' | 'debrief';

export function CallScreen() {
  const targetLang = useStore((s) => s.profile.targetLang);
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
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [micOn, setMicOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);

  const { analyser } = useMicAnalyser(micOn && phase === 'live');
  const recognition = useSpeechRecognition(persona?.voiceLocale ?? lang.locale);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [turns, reduced]);

  useEffect(() => () => stopSpeaking(), []);

  const personaSay = useCallback(
    (text: string, translation?: string) => {
      setTurns((prev) => [
        ...prev,
        { id: `p-${Date.now()}`, speaker: 'persona', text, translation, at: Date.now() },
      ]);
      setPersonaSpeaking(true);
      const base = persona?.pace === 'slow' ? 0.82 : persona?.pace === 'fast' ? 1.12 : 0.96;
      void speak(text, {
        locale: persona?.voiceLocale ?? lang.locale,
        // The Fog: the persona's pace is their own, then altitude speeds it up.
        rate: base * (0.9 + fog.rate * 0.2),
        onEnd: () => setPersonaSpeaking(false),
      });
    },
    [persona, lang.locale, fog.rate],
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

    const opening = openingLine(script, persona);
    // Brief delay so the call UI is mounted before audio starts.
    window.setTimeout(() => personaSay(opening.text, opening.translation), 450);
  };

  const endCall = () => {
    recognition.stop();
    stopSpeaking();
    setMicOn(false);
    setPersonaSpeaking(false);
    setPhase('debrief');
  };

  /** Sends whatever the recognizer has captured as the learner's turn. */
  const submitUtterance = useCallback(async () => {
    const text = (recognition.transcript || recognition.interim).trim();
    if (!text || !persona || !scenario) return;

    const script = getScript(scenario.id, targetLang);
    if (!script) return;

    recognition.stop();
    setMicOn(false);
    recognition.setTranscript('');

    setTurns((prev) => [
      ...prev,
      { id: `l-${Date.now()}`, speaker: 'learner', text, at: Date.now() },
    ]);

    const res = await respond(script, persona, beat, text);

    // A turn that moved the conversation forward counts as a speaking attempt.
    if (res.skillId) {
      answer(res.skillId, res.advanced, 6000 * (1 - res.match) + 2500, 'speech');
    }
    if (res.corrections.length) {
      setCorrections((prev) => [...prev, ...res.corrections]);
    }
    setBeat(res.nextBeat);
    if (res.finished) setFinished(true);

    window.setTimeout(() => personaSay(res.reply, res.translation), reduced ? 100 : 500);
  }, [recognition, persona, scenario, targetLang, beat, answer, personaSay, reduced]);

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
            Scenario scripts exist for Spanish, French, and Japanese. Switch languages to try a call.
          </p>
        </div>
      </Card>
    );
  }

  if (phase === 'setup') {
    return (
      <Setup
        personas={personas}
        scenarios={scenarios}
        persona={persona}
        scenario={scenario}
        onPersona={setPersona}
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
        persona={persona}
        scenario={scenario}
        elapsed={elapsed}
        onAgain={startCall}
        onDone={() => setPhase('setup')}
      />
    );
  }

  const script = getScript(scenario.id, targetLang);
  const hint = script ? hintFor(script, beat) : undefined;
  const live = (recognition.transcript || recognition.interim).trim();

  return (
    <div className="flex flex-col gap-4">
      <Card padded={false} className="overflow-hidden">
        {/* Call stage */}
        <div className="relative grid min-h-[340px] place-items-center bg-gradient-to-b from-elevated to-surface px-5 py-8">
          <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
            <Badge tone="danger">
              <span className="mr-0.5 inline-block h-1.5 w-1.5 rounded-full bg-danger" />
              Live
            </Badge>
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
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-pill bg-danger/15 text-danger transition-colors hover:bg-danger/25 cursor-pointer"
          >
            <CloseIcon size={18} />
          </button>

          <div className="flex flex-col items-center gap-4 w-full">
            <PersonaAvatar persona={persona} speaking={personaSpeaking} />
            <div className="text-center">
              <p className="font-display text-lead font-semibold">{persona.name}</p>
              <p className="text-micro text-fg-subtle">{persona.region}</p>
            </div>
            <div className="w-full max-w-[280px]">
              <VocalSonar active={micOn} />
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
                  <p className="text-label text-fg-subtle">Connecting…</p>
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
            {!micOn && hint && !finished && (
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
              {micOn ? 'Send reply' : 'Hold to speak'}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                const last = [...turns].reverse().find((t) => t.speaker === 'persona');
                if (last) {
                  setPersonaSpeaking(true);
                  void speak(last.text, {
                    locale: persona.voiceLocale,
                    rate: 0.75,
                    onEnd: () => setPersonaSpeaking(false),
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

          {!supported && (
            <p className="mt-3 rounded-card border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-label text-warn">
              Speech recognition is not available in this browser. Chrome or Edge supports it —
              the call still plays audio, but it cannot hear you here.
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
        <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto">
          {turns.map((turn) => (
            <TurnRow key={turn.id} turn={turn} persona={persona} showTranslation={showTranslation} />
          ))}
          <div ref={transcriptEndRef} />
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
  persona,
  showTranslation,
}: {
  turn: Turn;
  persona: Persona;
  showTranslation: boolean;
}) {
  const isLearner = turn.speaker === 'learner';
  return (
    <div className={cn('flex flex-col gap-0.5', isLearner && 'items-end')}>
      <span className="text-micro text-fg-subtle">{isLearner ? 'You' : persona.name}</span>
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
  personas,
  scenarios,
  persona,
  scenario,
  onPersona,
  onScenario,
  onStart,
  supported,
}: {
  personas: Persona[];
  scenarios: Scenario[];
  persona: Persona;
  scenario: Scenario;
  onPersona: (p: Persona) => void;
  onScenario: (s: Scenario) => void;
  onStart: () => void;
  supported: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={staggerParent(4)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <h2 className="text-headline">Start a call</h2>
        <p className="mt-1.5 max-w-xl text-body text-fg-muted">
          Pick who you are talking to and what you are trying to get done. Every persona has a
          different accent, pace, and temperament.
        </p>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="Who are you calling?" subtitle="Accent and pace change with the person." />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {personas.map((p) => {
              const active = p.id === persona.id;
              return (
                <button
                  key={p.id}
                  onClick={() => onPersona(p)}
                  aria-pressed={active}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-card p-3 text-left transition-colors duration-200',
                    active ? 'border border-primary/45 bg-primary/10' : 'bg-elevated hairline hover:border-line-strong',
                  )}
                >
                  <PersonaAvatar persona={p} speaking={false} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body font-medium">{p.name}</p>
                    <p className="truncate text-micro text-fg-subtle">{p.region}</p>
                    <p className="mt-1.5 line-clamp-2 text-micro text-fg-muted">{p.personality}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="What are you practising?" />
          <div className="grid gap-2.5 sm:grid-cols-2">
            {scenarios.map((s) => {
              const active = s.id === scenario.id;
              return (
                <button
                  key={s.id}
                  onClick={() => onScenario(s)}
                  aria-pressed={active}
                  className={cn(
                    'min-h-[76px] cursor-pointer rounded-card p-3.5 text-left transition-colors duration-200',
                    active ? 'border border-primary/45 bg-primary/10' : 'bg-elevated hairline hover:border-line-strong',
                  )}
                >
                  <p className="text-body font-medium">{s.label}</p>
                  <p className="mt-1 text-micro text-fg-muted">{s.goal}</p>
                </button>
              );
            })}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-col gap-3">
        {!supported && (
          <p className="rounded-card border border-warn/30 bg-warn/10 px-4 py-3 text-label text-warn">
            This browser has no speech recognition. Calls work best in Chrome or Edge — elsewhere
            you will hear the persona but cannot reply by voice.
          </p>
        )}
        <Button size="lg" onClick={onStart} icon={<CallIcon size={19} />}>
          Call {persona.name}
        </Button>
      </motion.div>
    </motion.div>
  );
}

function Debrief({
  turns,
  corrections,
  persona,
  scenario,
  elapsed,
  onAgain,
  onDone,
}: {
  turns: Turn[];
  corrections: Correction[];
  persona: Persona;
  scenario: Scenario;
  elapsed: number;
  onAgain: () => void;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const learnerTurns = turns.filter((t) => t.speaker === 'learner');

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
          subtitle={`${scenario.label} with ${persona.name}`}
        />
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
            <TurnRow key={t.id} turn={t} persona={persona} showTranslation />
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
