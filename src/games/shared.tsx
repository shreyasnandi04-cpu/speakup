import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { type ReactNode, useState, useEffect } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CloseIcon, SparkIcon } from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { duration, ease, popIn, staticVariants } from '../design/motion';
import { Confetti } from '../components/ui/Confetti';
import { playSuccess, playFailure } from '../lib/audio';

export type GameResult = {
  correct: number;
  total: number;
  xp: number;
  /** Skill ids touched, for the "what this moved" readout. */
  skillIds: string[];
};

/** Shared chrome: progress, exit affordance, and a consistent content well. */
export function GameFrame({
  title,
  hint,
  progress,
  onExit,
  children,
  footer,
}: {
  title: string;
  hint?: string;
  /** 0..1 */
  progress: number;
  onExit: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card className="flex min-h-[520px] flex-col">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-title">{title}</h2>
          {hint && <p className="mt-1 text-label text-fg-muted">{hint}</p>}
        </div>
        <button
          onClick={onExit}
          aria-label="Exit game"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <div className="mb-6 h-1 w-full overflow-hidden rounded-full bg-elevated">
        <motion.div
          className="h-full rounded-full bg-primary"
          animate={{ width: `${Math.min(100, progress * 100)}%` }}
          transition={{ duration: duration.base, ease: ease.out }}
        />
      </div>

      <div className="flex-1">{children}</div>

      {footer && <div className="mt-6">{footer}</div>}
    </Card>
  );
}

export function ResultsPanel({
  result,
  onReplay,
  onDone,
}: {
  result: GameResult;
  onReplay: () => void;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const accuracy = result.total ? result.correct / result.total : 0;
  // Games bank gems (via answer(): 5 per correct, 1 per miss), not XP — XP is
  // reserved for speaking. Show what was actually earned so the number is real.
  const gemsEarned = result.correct * 5 + (result.total - result.correct);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    // Play celebratory sound and confetti if accuracy is good (70%+)
    if (accuracy >= 0.7) {
      setShowConfetti(true);
      playSuccess();
    } else {
      playFailure();
    }
  }, [accuracy]);

  return (
    <motion.div
      variants={reduced ? staticVariants : popIn}
      initial="hidden"
      animate="show"
      className="flex flex-col items-center gap-5 py-8 text-center"
    >
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <ProgressRing value={accuracy} size={112} stroke={8} label="Accuracy" tone={accuracy > 0.7 ? 'mastery' : 'primary'} />

      <div>
        <h3 className="text-headline">
          {accuracy === 1
            ? 'Clean sweep'
            : accuracy >= 0.7
              ? 'Solid round'
              : 'Round logged'}
        </h3>
        <p className="mt-1.5 text-body text-fg-muted">
          <span className="tnum">{result.correct}</span> of{' '}
          <span className="tnum">{result.total}</span> correct
          {accuracy < 0.7 && ' — the misses just moved up your review queue.'}
        </p>
      </div>

      <Badge tone="primary" icon={<SparkIcon size={13} />}>
        +{gemsEarned} 💎 gems
      </Badge>

      <div className="flex flex-wrap justify-center gap-2.5">
        <Button onClick={onReplay}>Play again</Button>
        <Button variant="secondary" onClick={onDone}>
          Back to games
        </Button>
      </div>
    </motion.div>
  );
}

/** Fisher-Yates — unbiased, unlike sort(() => Math.random() - 0.5). */
export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shown when practice has nothing to draw on. Since games now replay only words
 * the course has taught, "empty" almost always means "you have not done a lesson
 * yet" — so it points at the path rather than at another game.
 */
export function EmptyGame({ onExit }: { onExit: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <p className="text-body font-medium">No words to practise yet</p>
      <p className="max-w-sm text-label text-fg-muted">
        Practice replays words you have already been taught. Complete a lesson on the path and
        they will show up here.
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-2.5">
        <Button size="sm" onClick={() => navigate('/app')}>
          Go to the path
        </Button>
        <Button size="sm" variant="secondary" onClick={onExit}>
          Back to games
        </Button>
      </div>
    </div>
  );
}
