import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { type ReactNode, useState, useEffect } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { BuildingIcon, CloseIcon, FlameIcon, GemIcon, SparkIcon } from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { duration, ease, popIn, staticVariants } from '../design/motion';
import { Confetti } from '../components/ui/Confetti';
import { announceSessionEnd } from '../lib/session';
import { HeartIcon } from '../components/ui/Icons';
import { useLiveStreak, useStore } from '../store';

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
  const reduced = useReducedMotion();
  const streak = useLiveStreak();
  const xp = useStore((s) => s.xp);
  const gems = useStore((s) => s.gems);
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const momentum = percent >= 70 ? 'Hot run' : percent > 0 ? 'Building' : 'Ready';

  return (
    <Card className="flex min-h-[520px] flex-col">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-micro font-medium uppercase tracking-widest text-fg-subtle">
            <span>Practice session</span>
            <span className="h-1 w-1 rounded-full bg-primary/70" aria-hidden="true" />
            <span className="tnum text-primary">{percent}%</span>
          </div>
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

      <div className="mb-5 grid grid-cols-4 gap-2" aria-label="Practice run stats">
        <RunStat icon={<SparkIcon size={13} />} label="Run" value={`${percent}%`} tone="primary" />
        <RunStat icon={<FlameIcon size={13} />} label="Streak" value={`${streak}`} tone="warn" />
        <RunStat icon={<GemIcon size={13} />} label="Gems" value={`${gems}`} tone="info" />
        <RunStat icon={<SparkIcon size={13} />} label="XP" value={`${xp}`} tone="mastery" />
      </div>

      <div
        className="mb-6 h-1 w-full overflow-hidden rounded-full bg-elevated"
        role="progressbar"
        aria-label={`${title} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={reduced ? false : { width: 0 }}
          animate={{ width: `${Math.min(100, progress * 100)}%` }}
          transition={reduced ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
        />
      </div>

      <div className="mb-6 flex items-center justify-between gap-3 text-micro">
        <span className="text-fg-subtle">{momentum}</span>
        <span className="text-fg-subtle">Correct answers grow the tower</span>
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
  const navigate = useNavigate();
  const accuracy = result.total ? result.correct / result.total : 0;
  // Games bank gems (via answer(): 5 per correct, 1 per miss), not XP — XP is
  // reserved for speaking. Show what was actually earned so the number is real.
  const gemsEarned = result.correct * 5 + (result.total - result.correct);
  const [showConfetti, setShowConfetti] = useState(false);
  const gainHeart = useStore((s) => s.gainHeart);
  const hearts = useStore((s) => s.hearts);
  const [earnedHeart, setEarnedHeart] = useState(false);

  useEffect(() => {
    // Confetti for a good round (70%+); per-answer sounds come from the celebration layer.
    if (accuracy >= 0.7) {
      setShowConfetti(true);
      // Duolingo-style: practice earns back a lesson heart.
      if (hearts < 5) {
        gainHeart(1);
        setEarnedHeart(true);
      }
    }
    announceSessionEnd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

      <div className="flex flex-wrap justify-center gap-2">
        <Badge tone="primary" icon={<GemIcon size={13} />}>
          +{gemsEarned} gems
        </Badge>
        {earnedHeart && (
          <motion.span
            initial={reduced ? false : { scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 12, delay: 0.4 }}
          >
            <Badge tone="danger" icon={<HeartIcon size={13} filled />}>
              +1 heart
            </Badge>
          </motion.span>
        )}
      </div>

      <div className="grid w-full max-w-sm grid-cols-3 gap-2">
        <ResultStat label="Accuracy" value={`${Math.round(accuracy * 100)}%`} />
        <ResultStat label="Skills" value={`${result.skillIds.length}`} />
        <ResultStat label="Review" value={accuracy >= 0.7 ? 'Clear' : 'Ready'} />
      </div>

      <div className="w-full max-w-md border-y border-line/80 px-4 py-3 text-left">
        <p className="text-label font-medium">Your run is part of the tower</p>
        <p className="mt-1 text-micro text-fg-muted">
          {accuracy >= 0.7
            ? 'Ping is celebrating. Keep going to raise the next floor.'
            : 'The misses are queued for a calmer return round.'}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        <Button onClick={onReplay}>Play again</Button>
        <Button variant="secondary" onClick={onDone}>
          Back to games
        </Button>
        <Button variant="ghost" onClick={() => navigate('/app/build')} icon={<BuildingIcon size={16} />}>
          See tower
        </Button>
      </div>
    </motion.div>
  );
}

function RunStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: 'primary' | 'mastery' | 'warn' | 'info';
}) {
  const toneClass = {
    primary: 'text-primary',
    mastery: 'text-mastery',
    warn: 'text-warn',
    info: 'text-info',
  }[tone];
  return (
    <div className="min-w-0 border-l border-line/70 px-2.5 py-1 first:border-l-0">
      <div className={`flex items-center gap-1 text-micro ${toneClass}`}>
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="tnum mt-0.5 text-label font-semibold text-fg">{value}</p>
    </div>
  );
}

function ResultStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-line/70 px-2.5 py-1 first:border-l-0">
      <p className="text-micro text-fg-subtle">{label}</p>
      <p className="tnum mt-0.5 text-label font-semibold text-fg">{value}</p>
    </div>
  );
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
