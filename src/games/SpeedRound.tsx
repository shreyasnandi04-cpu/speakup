import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { ClockIcon, SparkIcon } from '../components/ui/Icons';
import { answerFeedback, popIn, spring, staticVariants } from '../design/motion';
import { type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { useStore, useTaughtVocab } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { rotateByNonce, shuffle } from './utils';
import { playClick, playFailure, playSuccess } from '../lib/audio';

const ROUND_SECONDS = 45;

/**
 * Timed recall. The combo multiplier rewards consecutive hits, which is the
 * only place in SpeakUp where speed is scored directly — everywhere else
 * latency only informs scheduling.
 */
export function SpeedRound({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const taught = useTaughtVocab(targetLang);

  const [seed, setSeed] = useState(0);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(ROUND_SECONDS);
  const [index, setIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<null | 'correct' | 'wrong'>(null);
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const tally = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const shownAt = useRef(Date.now());

  const deck = useMemo(() => {
    const pool = rotateByNonce(taught, seed);
    // Repeat the pool so a fast player never runs out mid-round.
    return [...shuffle(pool), ...shuffle(pool), ...shuffle(pool)];
  }, [taught, seed]);

  // Wrap the deck so a fast player who exhausts it never hits a blank board.
  const current: VocabItem | undefined = deck.length ? deck[index % deck.length] : undefined;

  const options = useMemo(() => {
    if (!current) return [];
    const wrong = shuffle(taught.filter((v) => v.id !== current.id))
      .slice(0, 3)
      .map((v) => v.translation);
    return shuffle([current.translation, ...wrong]);
  }, [current, taught]);

  // Read the score through a ref so the countdown effect doesn't depend on it —
  // otherwise every correct answer tore down the pending tick and reset the
  // current second, letting a hot streak freeze the clock.
  const scoreRef = useRef(0);
  scoreRef.current = score;

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      const { correct, total, skills } = tally.current;
      setResult({ correct, total, xp: scoreRef.current, skillIds: [...skills] });
      setRunning(false);
      return;
    }
    const t = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(t);
  }, [running, remaining]);

  useEffect(() => {
    shownAt.current = Date.now();
    setLocked(false);
  }, [index]);

  if (!deck.length) return <EmptyGame onExit={onExit} />;

  const reset = () => {
    setResult(null);
    setRemaining(ROUND_SECONDS);
    setIndex(0);
    setCombo(0);
    setBestCombo(0);
    setScore(0);
    tally.current = { correct: 0, total: 0, skills: new Set() };
    setSeed((s) => s + 1);
    setRunning(true);
  };

  if (result) {
    return (
      <GameFrame title="Speed round" progress={1} onExit={onExit}>
        <div className="flex flex-col items-center gap-2">
          <ResultsPanel result={result} onReplay={reset} onDone={onExit} />
          <p className="text-label text-fg-muted">
            Best combo: <span className="tnum font-medium text-fg">{bestCombo}×</span>
          </p>
        </div>
      </GameFrame>
    );
  }

  if (!running) {
    return (
      <GameFrame title="Speed round" progress={0} onExit={onExit}>
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-warn/15 text-warn">
            <ClockIcon size={26} />
          </span>
          <h3 className="text-title">{ROUND_SECONDS} seconds</h3>
          <p className="max-w-sm text-body text-fg-muted">
            As many as you can. Consecutive hits build a combo multiplier — one miss resets it.
          </p>
          <Button size="lg" onClick={reset}>
            Start
          </Button>
        </div>
      </GameFrame>
    );
  }

  const choose = (option: string) => {
    if (!current || locked || remaining <= 0) return;
    playClick();
    setLocked(true);
    const isCorrect = option === current.translation;

    tally.current.total += 1;
    tally.current.skills.add(current.skillId);
    if (isCorrect) tally.current.correct += 1;

    answer(current.skillId, isCorrect, Date.now() - shownAt.current, 'choice');

    if (isCorrect) {
      const nextCombo = combo + 1;
      const multiplier = 1 + Math.floor(nextCombo / 3) * 0.5;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setScore((s) => s + Math.round(10 * multiplier));
      setFlash('correct');
      playSuccess();
    } else {
      setCombo(0);
      setFlash('wrong');
      playFailure();
    }

    window.setTimeout(() => setFlash(null), reduced ? 40 : 260);
    setIndex((i) => i + 1);
  };

  const multiplier = 1 + Math.floor(combo / 3) * 0.5;
  const urgent = remaining <= 10;

  return (
    <GameFrame
      title="Speed round"
      progress={1 - remaining / ROUND_SECONDS}
      onExit={onExit}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div
          className={cn(
            'flex items-center gap-2 rounded-pill px-3.5 py-2 hairline transition-colors',
            urgent ? 'border-danger/40 bg-danger/12 text-danger' : 'bg-elevated text-fg',
          )}
        >
          <ClockIcon size={16} />
          {/* Tabular figures stop the timer from jittering as digits change. */}
          <span className="tnum text-body font-semibold">{remaining}s</span>
        </div>

        <div className="flex items-center gap-2">
          <AnimatePresence>
            {combo >= 3 && (
              <motion.span
                key={multiplier}
                variants={reduced ? staticVariants : popIn}
                initial="hidden"
                animate="show"
                exit="exit"
                className="flex items-center gap-1 rounded-pill border border-warn/35 bg-warn/12 px-3 py-1.5 text-label font-semibold text-warn"
              >
                <SparkIcon size={14} />
                <span className="tnum">{multiplier}×</span>
              </motion.span>
            )}
          </AnimatePresence>
          <div className="rounded-pill bg-elevated px-3.5 py-2 hairline">
            <span className="tnum text-body font-semibold">{score}</span>
            <span className="ml-1 text-micro text-fg-subtle">pts</span>
          </div>
        </div>
      </div>

      <motion.div
        variants={reduced ? staticVariants : answerFeedback}
        animate={flash === 'wrong' ? 'wrong' : flash === 'correct' ? 'correct' : 'idle'}
        className="flex flex-col gap-6"
      >
        <div
          className={cn(
            'grid min-h-[128px] place-items-center rounded-card p-6 text-center transition-colors duration-200',
            flash === 'correct' && 'bg-mastery/12',
            flash === 'wrong' && 'bg-danger/12',
            !flash && 'bg-elevated',
          )}
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={index}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={spring.crisp}
              className="font-display text-headline"
            >
              {current?.term}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {options.map((opt) => (
            <motion.button
              key={opt}
              onClick={() => choose(opt)}
              disabled={locked}
              whileHover={!locked && !reduced ? { y: -2 } : undefined}
              whileTap={!locked && !reduced ? { scale: 0.98 } : undefined}
              transition={reduced ? { duration: 0 } : spring.crisp}
              className={cn(
                'flex min-h-[56px] cursor-pointer items-center rounded-card bg-elevated px-4 text-left text-body hairline transition-colors duration-150 hover:border-line-strong',
                'disabled:cursor-default disabled:opacity-70',
              )}
            >
              {opt}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </GameFrame>
  );
}
