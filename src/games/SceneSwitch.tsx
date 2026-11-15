import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { CheckIcon, ClockIcon, CompassIcon, SparkIcon, SpeakerIcon } from '../components/ui/Icons';
import { answerFeedback, popIn, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { playClick, playFailure, playSuccess } from '../lib/audio';
import { speak } from '../lib/speech';
import { useStore, useTaughtVocab, useTodaysMix } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { rotateByNonce, shuffle } from './utils';

const ROUNDS = 6;
const SECONDS = 8;

type Scene = {
  label: string;
  prompt: string;
  cue: string;
};

const SCENES: Record<string, Scene> = {
  food: {
    label: 'At the café',
    prompt: 'The server is waiting. Choose the phrase that moves the order forward.',
    cue: 'You need to say',
  },
  greet: {
    label: 'First contact',
    prompt: 'You meet someone new. Pick the phrase that keeps the moment warm.',
    cue: 'You want to say',
  },
  travel: {
    label: 'On the move',
    prompt: 'You are navigating a new city. Choose the phrase that gets you unstuck.',
    cue: 'You need the phrase for',
  },
};

function sceneFor(item: VocabItem): Scene {
  const key = Object.keys(SCENES).find((part) => item.skillId.includes(part));
  return (key && SCENES[key]) || {
    label: 'Real-world moment',
    prompt: 'The conversation is moving quickly. Choose the phrase that fits the moment.',
    cue: 'You need the word for',
  };
}

/** Choose the target-language phrase that solves a small real-world scene. */
export function SceneSwitch({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const mix = useTodaysMix(ROUNDS);
  const taught = useTaughtVocab(targetLang);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const startedAt = useRef(Date.now());
  const tally = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const mixRef = useRef(mix);
  mixRef.current = mix;

  const prompts = useMemo(() => {
    const prioritized = new Set(mixRef.current.map((m) => m.skillId));
    const preferred = taught.filter((item) => prioritized.has(item.skillId));
    const rest = taught.filter((item) => !prioritized.has(item.skillId));
    const pool = [...rotateByNonce(preferred, round), ...shuffle(rest)];

    return pool.slice(0, ROUNDS).map((item) => {
      const distractors = shuffle(
        taught.filter((candidate) => candidate.id !== item.id && candidate.term !== item.term),
      ).slice(0, 3);
      return { item, options: shuffle([item, ...distractors]) };
    });
    // The scheduler can change after an answer; a round should stay stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taught, targetLang, round]);

  const current = prompts[index];

  useEffect(() => {
    tally.current = { correct: 0, total: 0, skills: new Set() };
    setIndex(0);
    setTimeLeft(SECONDS);
    setPickedId(null);
    setEliminated([]);
    setHintsLeft(2);
    setCombo(0);
    setLocked(false);
    startedAt.current = Date.now();
  }, [round]);

  useEffect(() => {
    if (result || locked || !current) return;
    const timer = window.setInterval(() => setTimeLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [current, locked, result]);

  useEffect(() => {
    if (timeLeft !== 0 || locked || !current) return;

    setLocked(true);
    tally.current.total += 1;
    tally.current.skills.add(current.item.skillId);
    answer(current.item.skillId, false, SECONDS * 1000, 'choice');
    setCombo(0);
    playFailure();

    const timer = window.setTimeout(() => {
      if (index + 1 >= prompts.length) {
        const { correct, total, skills } = tally.current;
        setResult({ correct, total, xp: 0, skillIds: [...skills] });
      } else {
        setIndex((value) => value + 1);
        setTimeLeft(SECONDS);
        setPickedId(null);
        setEliminated([]);
        setLocked(false);
        startedAt.current = Date.now();
      }
    }, reduced ? 0 : 720);

    return () => window.clearTimeout(timer);
  }, [answer, current, index, locked, prompts.length, reduced, timeLeft]);

  if (!prompts.length || !current) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Scene switch" progress={1} onExit={onExit}>
        <ResultsPanel
          result={result}
          onReplay={() => {
            setResult(null);
            setRound((value) => value + 1);
          }}
          onDone={onExit}
        />
      </GameFrame>
    );
  }

  const choose = (choice: VocabItem) => {
    if (locked || eliminated.includes(choice.id)) return;

    setLocked(true);
    setPickedId(choice.id);
    const correct = choice.id === current.item.id;
    const latency = Date.now() - startedAt.current;
    tally.current.total += 1;
    tally.current.skills.add(current.item.skillId);
    if (correct) tally.current.correct += 1;
    answer(current.item.skillId, correct, latency, 'choice');

    if (correct) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((value) => Math.max(value, nextCombo));
      playSuccess();
      void speak(choice.term, { locale, rate: 0.88 });
    } else {
      setCombo(0);
      playFailure();
    }

    window.setTimeout(() => {
      if (index + 1 >= prompts.length) {
        const { correct: totalCorrect, total, skills } = tally.current;
        setResult({ correct: totalCorrect, total, xp: 0, skillIds: [...skills] });
      } else {
        setIndex((value) => value + 1);
        setTimeLeft(SECONDS);
        setPickedId(null);
        setEliminated([]);
        setLocked(false);
        startedAt.current = Date.now();
      }
    }, reduced ? 0 : 720);
  };

  const useHint = () => {
    if (locked || hintsLeft === 0) return;
    const target = current.options.find(
      (option) => option.id !== current.item.id && !eliminated.includes(option.id),
    );
    if (!target) return;
    playClick();
    setEliminated((value) => [...value, target.id]);
    setHintsLeft((value) => value - 1);
  };

  return (
    <GameFrame
      title="Scene switch"
      hint="Read the moment, then choose the phrase you would actually use."
      progress={index / prompts.length}
      onExit={onExit}
    >
      <motion.div
        key={`${round}-${index}`}
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            <CompassIcon size={15} className="text-primary" />
            <span>{sceneFor(current.item).label}</span>
          </div>
          <div className="flex items-center gap-3 text-label">
            <span className={cn('flex items-center gap-1.5', timeLeft <= 3 ? 'text-warn' : 'text-fg-muted')}>
              <ClockIcon size={15} />
              <span className="tnum font-semibold">{timeLeft}s</span>
            </span>
            <span className={cn('flex items-center gap-1.5', combo > 1 ? 'text-primary' : 'text-fg-subtle')}>
              <SparkIcon size={15} />
              <span className="tnum font-semibold">{combo} combo</span>
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-panel border border-primary/25 bg-primary/8 p-5 sm:p-6">
          <div className="absolute right-5 top-5 h-16 w-16 rounded-full border border-primary/15" aria-hidden="true" />
          <div className="absolute right-9 top-9 h-8 w-8 rounded-full border border-primary/20" aria-hidden="true" />
          <p className="relative max-w-xl text-body text-fg-muted">{sceneFor(current.item).prompt}</p>
          <p className="relative mt-5 text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            {sceneFor(current.item).cue}
          </p>
          <p className="relative mt-1 font-display text-headline text-fg">{current.item.translation}</p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {current.options.map((option) => {
            const isCorrect = option.id === current.item.id;
            const isPicked = pickedId === option.id;
            const isEliminated = eliminated.includes(option.id);
            const revealedCorrect = locked && isCorrect;
            return (
              <motion.button
                key={option.id}
                variants={reduced ? staticVariants : answerFeedback}
                animate={isPicked && !isCorrect ? 'wrong' : isPicked && isCorrect ? 'correct' : 'idle'}
                whileHover={locked || isEliminated || reduced ? undefined : { y: -2 }}
                whileTap={locked || isEliminated || reduced ? undefined : { scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                onClick={() => choose(option)}
                disabled={locked || isEliminated}
                className={cn(
                  'flex min-h-[68px] items-center justify-between gap-3 rounded-card px-4 text-left transition-colors duration-200',
                  !locked && !isEliminated && 'bg-elevated hairline hover:border-primary/50 hover:bg-elevated/80',
                  isEliminated && 'bg-elevated/40 opacity-35',
                  isPicked && isCorrect && 'border border-mastery bg-mastery/15',
                  isPicked && !isCorrect && 'border border-danger bg-danger/15',
                  revealedCorrect && !isPicked && 'border border-mastery/40 bg-mastery/10',
                )}
              >
                <span className="font-display text-body font-medium">{option.term}</span>
                {locked && isCorrect ? (
                  <CheckIcon size={18} className="shrink-0 text-mastery" />
                ) : (
                  <SpeakerIcon size={16} className="shrink-0 text-fg-subtle" />
                )}
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-elevated/60 px-3.5 py-3 hairline">
          <p className="text-micro text-fg-subtle">
            Best combo <span className="tnum font-semibold text-fg">{bestCombo}</span>
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={useHint}
            disabled={locked || hintsLeft === 0}
            icon={<SparkIcon size={15} />}
          >
            Hint · {hintsLeft}
          </Button>
        </div>
      </motion.div>
    </GameFrame>
  );
}
