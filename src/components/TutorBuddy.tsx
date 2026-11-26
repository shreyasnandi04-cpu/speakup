import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { languageByCode } from '../engine/content';
import { TUTOR_GREETING, tutorReply, type TutorTurn } from '../engine/tutor';
import { computeTower } from '../engine/tower';
import { spring } from '../design/motion';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { playClick } from '../lib/audio';
import { useStore } from '../store';
import { CloseIcon, SparkIcon, SpeakerIcon } from './ui/Icons';
import { PingCharacterArt, type BuddyAction } from './PingCharacterArt';

type WorkMode = 'idle' | 'working' | 'burrowing' | 'sleeping';

const WORK_CORNER = 10;
const BURROW_CORNER = 88;
const WALK_DURATION = 10.5;

const PING_DIALOGUES: Partial<Record<BuddyAction, string[]>> = {
  idle: [
    'Ready to build the next floor?',
    'Every word is another brick in our tower.',
    'Let us practice one small step at a time.',
  ],
  walk: ['Patrolling the foundations...', 'Inspecting the tower walls.'],
  wave: ['Hey there. Ready to practice?', 'I am here to help you reach the top.'],
  build: ['The scaffold is ready. I am getting to work.', 'Another floor is taking shape.'],
  mine: ['Digging for gold building materials!', 'Clang, clang! Mining for the next floor.'],
  celebrate: ['Outstanding! That floor is rock solid!', 'Level cleared! Look how high we are!'],
  thinking: ['Hmm... let us review that carefully.', 'I am thinking through the best next step.'],
  read: ['Let us read this one closely.', 'I found a useful detail to inspect.'],
  sleep: ['Burrowing in for the night... Zzz', 'Good work today. Resting in my burrow until you need me.'],
};

/**
 * Ping — Clash of Clans inspired Miner AI assistant and study buddy.
 * Roams the bottom of the world, mines materials for your tower, burrows underground to sleep,
 * and coaches you with study tips, explanations, and encouragement.
 */
/*
  Human pacing for Ping's replies. A person reads your message, thinks for a
  moment, then types — so a reply waits a short "thinking" beat plus typing
  time that grows with its length, with a little natural variation. Long
  answers arrive as two or three messages, split at sentence ends, with Ping
  typing again in between.
*/
const MAX_CHUNK = 150;

function splitReply(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+["”»)]*\s*|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];
  const chunks: string[] = [];
  for (const sentence of sentences) {
    const last = chunks[chunks.length - 1];
    if (last && (last + ' ' + sentence).length <= MAX_CHUNK) chunks[chunks.length - 1] = `${last} ${sentence}`;
    else chunks.push(sentence);
  }
  // Never more than three bubbles: fold any overflow into the last one.
  while (chunks.length > 3) chunks.splice(chunks.length - 2, 2, `${chunks[chunks.length - 2]} ${chunks[chunks.length - 1]}`);
  return chunks;
}

const jitter = (ms: number) => ms * (0.85 + Math.random() * 0.3);
const thinkMs = (reduced: boolean) => (reduced ? 200 : jitter(600));
const typeMs = (text: string, reduced: boolean) => (reduced ? 150 : jitter(Math.min(2300, Math.max(600, text.length * 24))));

export function TutorBuddy({ onboarding = false }: { onboarding?: boolean }) {
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const entryMode = onboarding || pathname.includes('/onboarding');
  const buildRoute = pathname.includes('/build');
  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const passedTests = useStore((s) => s.passedTests);
  const attempts = useStore((s) => s.attempts);
  const inventory = useStore((s) => s.inventory);
  const tower = useMemo(() => computeTower(targetLang, skills, passedTests), [targetLang, skills, passedTests]);
  const enhancedCelebrations = inventory.includes('ping_celebration');
  const builderKit = inventory.includes('builders_kit');
  const currentFloor = useMemo(() => tower.floors.find((floor) => !floor.complete), [tower.floors]);
  const languageAttempts = useMemo(
    () => attempts.filter((attempt) => attempt.skillId.startsWith(`${targetLang}.`)),
    [attempts, targetLang],
  );
  const recentAttempts = languageAttempts.slice(-8);
  const recentAccuracy = recentAttempts.length
    ? recentAttempts.filter((attempt) => attempt.correct).length / recentAttempts.length
    : 0;
  const nextMilestone = useMemo(
    () => tower.floors.find((floor) => floor.level > tower.built && floor.isMilestone)?.level ?? tower.height,
    [tower.built, tower.floors, tower.height],
  );

  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<BuddyAction>('idle');
  // Position is still tracked for Ping's behaviour loop; the dock no longer renders it.
  const [, setRoamPosition] = useState(buildRoute ? 92 : 78);
  const [, setWalking] = useState(false);
  const [hint, setHint] = useState(false);
  const [, setAmbientSpeech] = useState<string | null>(null);
  const [workMode, setWorkMode] = useState<WorkMode>('idle');
  const [messages, setMessages] = useState<TutorTurn[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speakingState, setSpeakingState] = useState(false);
  const [celebration, setCelebration] = useState<{ title: string; detail: string } | null>(null);
  const [wakingBurst, setWakingBurst] = useState(false);

  const seedRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const talkTimer = useRef<number | undefined>(undefined);
  const replyTimer = useRef<number | undefined>(undefined);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const speechTimer = useRef<number | undefined>(undefined);
  const mouthTimer = useRef<number | undefined>(undefined);
  const workTimer = useRef<number | undefined>(undefined);
  const walkResetTimer = useRef<number | undefined>(undefined);
  const roamPositionRef = useRef(buildRoute ? 92 : 78);
  const visualRoamPositionRef = useRef(buildRoute ? 92 : 78);
  const [facing, setFacing] = useState<'left' | 'right'>('left');
  const previousAttempts = useRef(attempts.length);
  const previousBuilt = useRef(tower.built);
  const previousLang = useRef(targetLang);

  const routeAction: BuddyAction = entryMode
    ? 'wave'
    : buildRoute
      ? 'build'
      : pathname.includes('/call') || pathname.includes('/lab')
        ? 'listen'
        : pathname.includes('/play') || pathname.includes('/lesson') || pathname.includes('/test')
          ? 'read'
          : 'idle';

  const contextMessage = entryMode
    ? 'Welcome. I will help you register, keep your Student ID visible, and prepare for the right language entry test.'
    : tower.toppedOut
      ? 'Your tower is at the summit. A short speaking check keeps the whole language alive.'
      : pathname.includes('/build')
        ? `Floor ${currentFloor?.level ?? tower.height} is on the scaffold. I can help you choose the next lift.`
        : pathname.includes('/call') || pathname.includes('/lab')
          ? 'Your voice is the next building material. Try one spoken answer, then I will help you refine it.'
          : pathname.includes('/play') || pathname.includes('/lesson') || pathname.includes('/test')
            ? `Stay with Floor ${currentFloor?.level ?? tower.height}. One clean recall round is better than rushing ahead.`
            : `Your next gate is Floor ${currentFloor?.level ?? tower.height}. I am watching the details with you.`;

  const triggerMouthAnimation = (durationMs = 2400) => {
    setSpeakingState(true);
    window.clearTimeout(mouthTimer.current);
    mouthTimer.current = window.setTimeout(() => setSpeakingState(false), durationMs);
  };

  const triggerSpeech = (nextAction: BuddyAction) => {
    const lines = PING_DIALOGUES[nextAction];
    if (!lines?.length) return;
    setAmbientSpeech(lines[seedRef.current++ % lines.length]);
    triggerMouthAnimation(2200);
    window.clearTimeout(speechTimer.current);
    speechTimer.current = window.setTimeout(() => setAmbientSpeech(null), 4000);
  };

  // Clash of Clans Miner work & sleeping routine:
  // 1. Mines gold at worksite
  // 2. Burrows underground into sleep burrow
  const startWorkCycle = useCallback(() => {
    if (open || reduced || workMode !== 'idle') return;

    setHint(false);
    setWorkMode('working');
    setWalking(true);
    setFacing(WORK_CORNER < roamPositionRef.current ? 'left' : 'right');
    roamPositionRef.current = WORK_CORNER;
    setRoamPosition(WORK_CORNER);
    setAction('mine');
    triggerSpeech('mine');

    window.clearTimeout(workTimer.current);
    workTimer.current = window.setTimeout(() => {
      setWalking(false);
      setAction('mine');
      triggerSpeech('mine');

      // After mining for 10 seconds, burrow to sleep burrow
      workTimer.current = window.setTimeout(() => {
        setWorkMode('burrowing');
        setWalking(true);
        setFacing('right');
        roamPositionRef.current = BURROW_CORNER;
        setRoamPosition(BURROW_CORNER);
        setAction('burrow');

        workTimer.current = window.setTimeout(() => {
          setWalking(false);
          setWorkMode('sleeping');
          setAction('sleep');
          triggerSpeech('sleep');
        }, 1800);
      }, 10000);
    }, WALK_DURATION * 1000);
  }, [open, reduced, workMode]);

  useEffect(() => {
    setAction(routeAction);
    triggerSpeech(routeAction);
    const id = window.setTimeout(() => setAction('idle'), 2800);
    return () => window.clearTimeout(id);
  }, [routeAction, pathname]);

  useEffect(() => {
    if (!buildRoute || open || workMode !== 'idle') return;
    const cornerPosition = 92;
    setFacing(cornerPosition < roamPositionRef.current ? 'left' : 'right');
    roamPositionRef.current = cornerPosition;
    visualRoamPositionRef.current = cornerPosition;
    setRoamPosition(cornerPosition);
  }, [buildRoute, open, workMode]);

  // Idle liveliness — cycle expressions, waving, and occasional help hints
  useEffect(() => {
    if (open || reduced || workMode !== 'idle') return;
    let alive = true;
    const beat = () => {
      if (!alive) return;
      const roll = seedRef.current++ % 3;
      const nextAction = roll === 0 ? 'wave' : roll === 1 ? 'celebrate' : 'idle';
      setAction(nextAction);
      triggerSpeech(nextAction);
      window.setTimeout(() => alive && setAction('idle'), 1800);
    };
    const id = window.setInterval(beat, 6500);
    const hintId = window.setInterval(() => {
      if (!alive) return;
      setHint(true);
      window.setTimeout(() => alive && setHint(false), 3200);
    }, 18000);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.clearInterval(hintId);
    };
  }, [open, reduced, workMode]);

  // After 35 seconds of inactivity, Miner leaves for work & sleep routine
  useEffect(() => {
    if (open || reduced || workMode !== 'idle') return;
    const id = window.setTimeout(startWorkCycle, 35000);
    return () => window.clearTimeout(id);
  }, [open, reduced, workMode, startWorkCycle]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(
    () => () => {
      window.clearTimeout(talkTimer.current);
      window.clearTimeout(replyTimer.current);
      window.clearTimeout(celebrationTimer.current);
      window.clearTimeout(speechTimer.current);
      window.clearTimeout(mouthTimer.current);
      window.clearTimeout(workTimer.current);
      window.clearTimeout(walkResetTimer.current);
    },
    [],
  );

  // Autonomous ground roaming across foundation waypoints
  useEffect(() => {
    if (open || reduced || workMode !== 'idle') {
      setWalking(false);
      window.clearTimeout(walkResetTimer.current);
      return;
    }

    let alive = true;
    let pointIndex = 0;
    const waypoints = buildRoute ? [90, 94, 92] : [16, 36, 56, 76, 86];
    const moveToNextWaypoint = () => {
      if (!alive) return;

      setWalking(true);
      const nextPosition = waypoints[pointIndex % waypoints.length];
      setFacing(nextPosition < roamPositionRef.current ? 'left' : 'right');
      roamPositionRef.current = nextPosition;
      setRoamPosition(nextPosition);
      triggerSpeech('walk');
      pointIndex += 1;
      window.clearTimeout(walkResetTimer.current);
      walkResetTimer.current = window.setTimeout(() => {
        if (alive) {
          setWalking(false);
          setAction('idle');
        }
      }, WALK_DURATION * 1000);
    };

    const firstMove = window.setTimeout(moveToNextWaypoint, 1400);
    const loop = window.setInterval(moveToNextWaypoint, 16000);

    return () => {
      alive = false;
      window.clearTimeout(firstMove);
      window.clearInterval(loop);
      window.clearTimeout(walkResetTimer.current);
    };
  }, [buildRoute, open, reduced, workMode]);

  const congratulate = (title: string, detail: string, nextAction: BuddyAction) => {
    setCelebration({ title, detail });
    setHint(false);
    setWalking(false);
    window.clearTimeout(walkResetTimer.current);
    setAction(nextAction);
    triggerSpeech(nextAction);
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => {
      setCelebration(null);
      setAction('idle');
    }, 3800);
  };

  useEffect(() => {
    if (previousLang.current !== targetLang) {
      previousLang.current = targetLang;
      previousAttempts.current = attempts.length;
      previousBuilt.current = tower.built;
      return;
    }

    const built = tower.built > previousBuilt.current;
    const completedTask = attempts.length > previousAttempts.current && attempts[attempts.length - 1]?.correct;
    previousAttempts.current = attempts.length;
    previousBuilt.current = tower.built;

    if (built) {
      congratulate(`Floor ${tower.built} built`, 'You completed the work. Ping is raising the next level.', 'build');
    } else if (completedTask) {
      congratulate('Task complete', 'That answer moved your mastery forward.', 'celebrate');
    }
  }, [attempts, targetLang, tower.built]);

  const say = (turn: TutorTurn) => {
    setMessages((m) => [...m, turn]);
    if (turn.from === 'tutor') {
      setThinking(false);
      setAction('talk');
      triggerMouthAnimation(Math.min(4500, Math.max(1800, turn.text.length * 50)));
      window.clearTimeout(talkTimer.current);
      talkTimer.current = window.setTimeout(() => setAction('celebrate'), 1400);
      window.setTimeout(() => setAction('idle'), 2800);
    }
  };

  // Clash of Clans Miner waking animation: pops out of dirt burrow
  const wakeFromRoutine = () => {
    if (workMode === 'idle') return;
    window.clearTimeout(workTimer.current);
    setWakingBurst(true);
    window.setTimeout(() => setWakingBurst(false), 900);
    setWorkMode('idle');
    setWalking(false);
    setAction('wave');
    triggerSpeech('wave');
  };

  const pauseAtCurrentPosition = () => {
    const currentPosition = visualRoamPositionRef.current;
    roamPositionRef.current = currentPosition;
    setRoamPosition(currentPosition);
    setWalking(false);
    window.clearTimeout(walkResetTimer.current);
  };

  const openChat = () => {
    playClick();
    setHint(false);
    pauseAtCurrentPosition();
    const wakingFromBurrow = workMode === 'sleeping' || workMode === 'burrowing';
    wakeFromRoutine();
    setFacing('left');
    triggerSpeech('wave');
    setListening(true);
    setThinking(false);
    setAction('listen');
    setOpen(true);
    window.clearTimeout(replyTimer.current);
    const listenBeat = reduced ? 0 : 820;
    if (wakingFromBurrow) {
      replyTimer.current = window.setTimeout(() => {
        setListening(false);
        setThinking(false);
        deliver({ from: 'tutor', text: 'I am awake! Ready to mine more words and build our tower. What should we practice?' });
      }, listenBeat);
    } else if (messages.length === 0) {
      replyTimer.current = window.setTimeout(
        () => {
          deliver(
            entryMode
              ? {
                  from: 'tutor',
                  text: 'Welcome to SpeakUp. Register first and I will stay with you through your Student ID, language choice, and placement exam.',
                }
              : TUTOR_GREETING(targetLang),
          );
        },
        listenBeat,
      );
    } else {
      replyTimer.current = window.setTimeout(() => {
        setListening(false);
        setThinking(false);
        setAction('wave');
      }, listenBeat);
    }
  };

  const pending = useRef<number[]>([]);
  /** Parts of the current reply not yet shown, so an interruption can finish them. */
  const unsent = useRef<TutorTurn[]>([]);
  const clearPending = () => {
    pending.current.forEach((id) => window.clearTimeout(id));
    pending.current = [];
    unsent.current = [];
  };
  /** A new question mid-reply: finish the current answer at once rather than drop half of it. */
  const flushPending = () => {
    const rest = unsent.current;
    clearPending();
    if (rest.length) {
      const last = rest[rest.length - 1];
      say({ ...last, text: rest.map((r) => r.text).join(' ') });
    }
  };
  useEffect(() => clearPending, []);

  /** Show the typing indicator, then each part of the reply after a human-length pause. */
  const deliver = (reply: TutorTurn) => {
    clearPending();
    const parts = splitReply(reply.text);
    const turns: TutorTurn[] = parts.map((part, i) =>
      i === parts.length - 1 ? { ...reply, text: part } : { from: 'tutor', text: part },
    );
    unsent.current = [...turns];
    setListening(false);
    setThinking(true);
    setAction('thinking');
    let at = thinkMs(!!reduced);
    turns.forEach((turn, i) => {
      const lastPart = i === turns.length - 1;
      at += typeMs(turn.text, !!reduced);
      pending.current.push(
        window.setTimeout(() => {
          unsent.current = unsent.current.slice(1);
          say(turn);
          if (!lastPart) setThinking(true); // still typing the next part
        }, at),
      );
      if (!lastPart) at += reduced ? 100 : jitter(380);
    });
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    flushPending();
    window.clearTimeout(replyTimer.current);
    say({ from: 'you', text });
    setInput('');
    seedRef.current += 1;
    const reply = tutorReply(text, targetLang, seedRef.current);
    triggerSpeech('thinking');
    deliver(reply);
  };

  const closeChat = () => {
    clearPending();
    window.clearTimeout(replyTimer.current);
    setListening(false);
    setThinking(false);
    setOpen(false);
    setAction('idle');
    triggerSpeech('idle');
  };

  const QUICK: Array<{ label: string; q?: string; to?: string }> = entryMode
    ? [
        { label: 'How it works', q: 'how does SpeakUp work' },
        { label: 'Student ID', q: 'what is my student id' },
        { label: 'Placement test', q: 'why do I need a placement test' },
        { label: 'Encourage me', q: 'encourage me' },
      ]
    : [
        { label: 'Next lesson', to: currentFloor ? `/app/lesson/${currentFloor.level}` : '/app/path' },
        { label: 'Practice', to: '/app/play' },
        { label: 'Speak', to: '/app/call' },
        { label: 'My plan', q: 'what should I do next' },
      ];

  const sleeping = workMode === 'sleeping';
  const burrowVisible = workMode === 'burrowing' || sleeping;

  return (
    <>
      {/*
        Ping's dock: a compact corner home (bottom-right, above the phone nav).
        He used to roam a full-width ground strip with trees, which covered the
        bottom of every page and sat on top of the side menu on short screens.
      */}
      <div className="pointer-events-none fixed bottom-[calc(80px+env(safe-area-inset-bottom,0px))] right-[max(8px,env(safe-area-inset-right,0px))] z-[60] lg:bottom-5 lg:right-6">
        <div className="relative h-[84px] w-[80px]">
          <span aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 h-3 w-20 -translate-x-1/2 rounded-full bg-primary/15 blur-[2px]" />

          {/* Milestone / Level Clear Celebration Popup */}
          <AnimatePresence>
            {celebration && (
              <div className="pointer-events-none absolute bottom-[84px] right-1">
                <motion.div
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.96 }}
                  className="glass-modal w-max max-w-[235px] rounded-2xl rounded-br-sm px-3 py-2.5 text-left hairline"
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex items-start gap-2.5">
                    <motion.span
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-mastery/15 text-mastery"
                      animate={reduced ? undefined : { rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }}
                      transition={{ duration: 0.7, repeat: 2, ease: 'easeOut' }}
                    >
                      <SparkIcon size={14} />
                    </motion.span>
                    <div className="min-w-0">
                      <p className="text-label font-semibold text-fg">{celebration.title}</p>
                      <p className="mt-0.5 text-micro text-fg-muted">{celebration.detail}</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/*
            Ping's idle chatter bubbles were removed from the dock: in a corner
            they landed on top of card text. He still speaks up for
            celebrations and when you open his chat.
          */}

          {/* Interaction Nudge Hint */}
          <AnimatePresence>
            {hint && !open && (
              <div className="pointer-events-none absolute bottom-[84px] right-1">
                <motion.button
                  onClick={openChat}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.9 }}
                  className="glass-modal pointer-events-auto w-max max-w-[180px] cursor-pointer rounded-2xl rounded-br-sm px-3 py-2 text-left text-micro font-medium text-fg hairline shadow-md"
                >
                  Ping is ready to coach
                </motion.button>
              </div>
            )}
          </AnimatePresence>

          {/* Clash of Clans Sleeping Burrow (Underground Mine Burrow) */}
          <AnimatePresence>
            {burrowVisible && (
              <motion.button
                type="button"
                onClick={openChat}
                aria-label={sleeping ? 'Wake Ping from his miner burrow' : 'Open Ping miner burrow'}
                style={{ x: '-50%' }}
              className="pointer-events-auto absolute bottom-3 left-1/2 cursor-pointer border-0 bg-transparent p-0"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.94 }}
              >
                <MinerBurrow sleeping={sleeping} reduced={!!reduced} />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Waking Dirt Burst Effect */}
          {wakingBurst && (
            <motion.div
              style={{ x: '-50%' }}
              className="pointer-events-none absolute bottom-7 left-1/2 z-40"
              initial={{ opacity: 1, scale: 0.6 }}
              animate={{ opacity: 0, scale: 1.8, y: -20 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <div className="flex gap-1 justify-center">
                <span className="h-3 w-3 rounded-full bg-line-strong" />
                <span className="h-4 w-4 rounded-full bg-line" />
                <span className="h-2.5 w-2.5 rounded-full bg-overlay/55" />
              </div>
            </motion.div>
          )}

          {/* Main Interactive Character Button */}
          <motion.button
          onClick={open ? closeChat : openChat}
          onHoverStart={() => !open && !sleeping && setAction('wave')}
          onHoverEnd={() => !open && !sleeping && setAction('idle')}
          aria-label={sleeping ? 'Wake Ping from his miner burrow' : open ? 'Close study buddy' : 'Open Ping, your study buddy'}
          style={{ x: '-50%', left: '50%' }}
          className="pointer-events-auto absolute bottom-1 grid h-[76px] w-[72px] place-items-center cursor-pointer"
          whileHover={reduced ? undefined : { scale: 1.08, y: -3 }}
          whileTap={reduced ? undefined : { scale: 0.94 }}
        >
          {/* Ground Contact Shadow */}
          <motion.span
            aria-hidden="true"
            style={{ x: '-50%' }}
              className="pointer-events-none absolute bottom-1 left-1/2 h-2 w-16 rounded-[3px] bg-overlay/35"
            animate={reduced ? undefined : { scaleX: [0.92, 1.06, 0.92], opacity: [0.28, 0.38, 0.28] }}
            transition={reduced ? undefined : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />

          {!sleeping && (
            <PingCharacterArt
              action={open ? (listening ? 'listen' : thinking ? 'thinking' : action) : action}
              reduced={!!reduced}
              size={72}
              boosted={enhancedCelebrations || builderKit}
              facing={facing}
              speaking={speakingState || action === 'talk'}
            />
          )}

          {!open && !sleeping && (
            <motion.span
              aria-hidden
              className="absolute right-0 top-0 grid h-6 w-6 place-items-center rounded-full bg-primary text-on-primary hairline shadow-md"
              animate={reduced ? undefined : { scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <SparkIcon size={12} />
            </motion.span>
          )}
        </motion.button>
        </div>
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            transition={spring.soft}
            className="glass-modal fixed bottom-[calc(190px+env(safe-area-inset-bottom,0px))] right-[max(12px,env(safe-area-inset-right,0px))] z-[60] flex max-h-[min(560px,calc(100dvh-220px))] w-[min(94vw,390px)] flex-col overflow-hidden rounded-card shadow-2xl lg:bottom-32 lg:right-6"
            role="dialog"
            aria-modal="false"
            aria-label="Ping, your study buddy"
          >
            <div className="relative flex items-center gap-3 border-b border-line px-4 py-3">
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary"
                animate={thinking ? { opacity: [0.35, 1, 0.35] } : { opacity: 0.35 }}
                transition={thinking ? { duration: 1, repeat: Infinity, ease: 'easeInOut' } : undefined}
              />
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary hairline overflow-hidden">
                <PingCharacterArt
                  action={thinking ? 'thinking' : listening ? 'listen' : speakingState ? 'talk' : 'idle'}
                  size={40}
                  reduced={!!reduced}
                  speaking={speakingState}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-label font-semibold text-fg">Ping</p>
                <p className="flex items-center gap-1.5 text-micro text-fg-subtle">
                  <span className={cn('h-1.5 w-1.5 rounded-full', listening ? 'bg-info' : thinking ? 'bg-warn' : 'bg-mastery')} />
                  {listening ? 'Listening' : thinking ? 'Thinking' : 'Ready to coach'} · {languageByCode(targetLang).name}
                </p>
              </div>
              <button
                onClick={closeChat}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="mx-4 mt-3 rounded-xl bg-primary/8 px-3 py-2.5 hairline">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-micro font-semibold uppercase tracking-[0.08em] text-primary">
                  <SparkIcon size={12} />
                  Coach check-in
                </p>
                <span className="tnum text-micro font-semibold text-fg">
                  {entryMode ? 'Welcome' : tower.toppedOut ? 'Summit' : `Floor ${currentFloor?.level ?? tower.height}`}
                </span>
              </div>
              <p className="mt-1 text-micro leading-relaxed text-fg-muted">{contextMessage}</p>
              {entryMode ? (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-bg/45 px-2.5 py-2 text-micro text-fg-subtle">
                  <span>Registration assistant</span>
                  <span className="text-primary">ID + placement</span>
                </div>
              ) : (
                <>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg/70"
                    role="progressbar"
                    aria-label="Tower mastery"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(tower.overall * 100)}
                  >
                    <motion.div
                      className={cn('h-full rounded-full', tower.toppedOut ? 'bg-mastery' : 'bg-primary')}
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `${Math.max(2, tower.overall * 100)}%` }}
                      transition={{ duration: reduced ? 0 : 0.7, ease: 'easeOut' }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3 text-micro text-fg-subtle">
                    <span>{Math.round(tower.overall * 100)}% tower mastery</span>
                    <span>
                      {tower.retestDue > 0 ? `${tower.retestDue} review${tower.retestDue === 1 ? '' : 's'} due` : `Next milestone ${nextMilestone}`}
                    </span>
                  </div>
                  {recentAttempts.length > 0 && (
                    <p className="mt-1 text-micro text-fg-subtle">Recent accuracy: {Math.round(recentAccuracy * 100)}%</p>
                  )}
                </>
              )}
            </div>

            <div ref={scrollRef} className="flex max-h-[46vh] min-h-[140px] flex-col gap-2.5 overflow-y-auto px-4 py-3.5">
              <AnimatePresence initial={false}>
                {messages.map((m, i) => (
                <motion.div
                  key={`${i}-${m.from}`}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: reduced ? 0.01 : 0.24, ease: 'easeOut' }}
                  className={cn('flex flex-col', m.from === 'you' ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2 text-label',
                      m.from === 'you'
                        ? 'rounded-br-sm bg-primary text-on-primary'
                        : 'rounded-bl-sm bg-elevated text-fg hairline',
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1">{m.text}</p>
                      {m.from === 'tutor' && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerMouthAnimation(2500);
                            void speak(m.text, { locale: 'en-US', rate: 0.9 });
                          }}
                          aria-label="Read Ping's reply aloud"
                          title="Read aloud"
                          className="mt-0.5 shrink-0 text-fg-subtle transition-colors hover:text-primary cursor-pointer"
                        >
                          <SpeakerIcon size={13} />
                        </button>
                      )}
                    </div>
                    {m.example && (
                      <button
                        onClick={() => {
                          triggerMouthAnimation(2000);
                          void speak(m.example!.text, { locale: languageByCode(targetLang).locale, rate: 0.85 });
                        }}
                        className="mt-1.5 flex w-full items-start gap-1.5 rounded-lg bg-bg/40 px-2 py-1.5 text-left transition-colors hover:bg-bg/70 cursor-pointer"
                      >
                        <SpeakerIcon size={13} className="mt-0.5 shrink-0 text-fg-subtle" />
                        <span>
                          <span className="font-display text-fg">{m.example.text}</span>
                          <span className="block text-micro text-fg-subtle">{m.example.translation}</span>
                        </span>
                      </button>
                    )}
                  </div>
                  {m.from === 'tutor' && m.suggestions && i === messages.length - 1 && !thinking && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.suggestions.map((sg) => (
                        <button
                          key={sg.label}
                          type="button"
                          onClick={() => {
                            playClick();
                            send(sg.q);
                          }}
                          className="cursor-pointer rounded-pill border border-primary/35 bg-primary/8 px-2.5 py-1 text-micro font-medium text-primary transition-colors hover:bg-primary/15"
                        >
                          {sg.label}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
                ))}
                {thinking && (
                  <motion.div
                    key="thinking"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                    aria-live="polite"
                  >
                    <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-elevated px-3.5 py-2.5 hairline">
                      <span className="sr-only">Ping is typing</span>
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          className="h-1.5 w-1.5 rounded-full bg-primary"
                          animate={reduced ? undefined : { y: [0, -3, 0], opacity: [0.35, 1, 0.35] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: dot * 0.12, ease: 'easeInOut' }}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {QUICK.map((qa) => (
                <button
                  key={qa.label}
                  onClick={() => {
                    playClick();
                    if (qa.to) {
                      setOpen(false);
                      navigate(qa.to);
                    } else if (qa.q) {
                      send(qa.q);
                    }
                  }}
                  disabled={thinking}
                  className="rounded-pill bg-elevated px-2.5 py-1 text-micro font-medium text-fg-muted transition-colors hover:text-fg disabled:opacity-45 hairline cursor-pointer"
                >
                  {qa.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t border-line px-3 py-2.5"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a word, or how to say something…"
                aria-label="Message Ping"
                className="min-w-0 flex-1 rounded-pill bg-elevated px-3.5 py-2 text-label text-fg outline-none hairline placeholder:text-fg-subtle focus-visible:border-primary"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-pill bg-primary text-on-primary transition-opacity hover:bg-primary-hover disabled:opacity-40 cursor-pointer"
              >
                <SparkIcon size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MinerBurrow({ sleeping, reduced }: { sleeping: boolean; reduced: boolean }) {
  return (
    <div className="relative h-[80px] w-[104px]" aria-hidden="true">
      {/* Ground Dirt Shadow */}
      <span className="absolute bottom-0 left-1/2 h-2 w-[90px] -translate-x-1/2 rounded-full bg-overlay/40" />

      {/* Underground Burrow Pit SVG */}
      <svg
        viewBox="0 0 48 36"
        className="absolute bottom-0 left-1/2 h-[72px] w-[96px] -translate-x-1/2"
        style={{ imageRendering: 'pixelated' }}
      >
        {/* Dirt Mound Contour */}
        <path d="M 4 32 Q 12 14 24 14 Q 36 14 44 32 Z" fill="rgb(var(--line-strong))" />
        <path d="M 7 32 Q 14 18 24 18 Q 34 18 41 32 Z" fill="rgb(var(--surface))" />

        {/* Underground Burrow Entrance Cave */}
        <ellipse cx="24" cy="28" rx="12" ry="7" fill="rgb(var(--overlay))" />

        {/* Wooden Mine Support Beams */}
        <rect x="14" y="16" width="3" height="15" rx="0.5" fill="rgb(var(--line-strong))" />
        <rect x="31" y="16" width="3" height="15" rx="0.5" fill="rgb(var(--line-strong))" />
        <rect x="13" y="15" width="22" height="3" rx="0.5" fill="rgb(var(--line))" />

        {/* Wooden Ladder going down into burrow */}
        <line x1="22" y1="22" x2="22" y2="34" stroke="rgb(var(--line-strong))" strokeWidth="1.5" />
        <line x1="26" y1="22" x2="26" y2="34" stroke="rgb(var(--line-strong))" strokeWidth="1.5" />
        <line x1="21" y1="25" x2="27" y2="25" stroke="rgb(var(--primary))" strokeWidth="1" />
        <line x1="21" y1="29" x2="27" y2="29" stroke="rgb(var(--primary))" strokeWidth="1" />

        {/* Miner's Shovel in the Dirt */}
        <line x1="38" y1="12" x2="42" y2="30" stroke="rgb(var(--fg-subtle))" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="37" y="10" width="3" height="3" rx="0.5" fill="rgb(var(--line-strong))" />
        <path d="M 40 26 L 44 28 L 43 32 L 39 30 Z" fill="rgb(var(--fg-muted))" />

        {/* Glowing Miner's Lantern */}
        <rect x="8" y="20" width="4" height="6" rx="1" fill="rgb(var(--primary))" />
        <circle cx="10" cy="23" r="1.5" fill="rgb(var(--warn))" />
      </svg>

      {/* Floating Zzz sleeping letters */}
      {sleeping && (
        <motion.div
          className="absolute -top-3 left-1 font-mono text-sm font-bold text-primary drop-shadow-sm"
          animate={reduced ? undefined : { opacity: [0.3, 1, 0.3], y: [4, -4, -14], x: [0, -3, -6] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        >
          Zzz...
        </motion.div>
      )}
    </div>
  );
}
