import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Confetti } from './ui/Confetti';
import { Button } from './ui/Button';
import { SparkIcon } from './ui/Icons';
import { popIn, staticVariants } from '../design/motion';
import type { Reward } from '../engine/tower';
import { cn } from '../lib/cn';

/**
 * Reward claim.
 *
 * Claiming is an explicit tap rather than an automatic payout: the point of the
 * moment is that the learner *sees* what they finished. Silently incrementing a
 * counter would spend the milestone and give nothing back.
 */
export function RewardClaim({
  rewards,
  onClaim,
}: {
  rewards: Reward[];
  onClaim: (reward: Reward) => void;
}) {
  const reduced = useReducedMotion();
  const next = rewards[0];

  return (
    <AnimatePresence mode="wait">
      {next && (
        <motion.div
          key={next.id}
          variants={reduced ? staticVariants : popIn}
          initial="hidden"
          animate="show"
          exit="exit"
          className={cn(
            'relative overflow-hidden rounded-panel p-5',
            next.kind === 'topout'
              ? 'border border-mastery/45 bg-mastery/10'
              : 'border border-primary/45 bg-primary/10',
          )}
        >
          <Confetti active />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                {next.kind === 'topout' ? 'Topped out' : 'Floor reached'}
              </p>
              <p className="mt-1 font-display text-title">{next.title}</p>
              <p className="mt-1 max-w-md text-label text-fg-muted">{next.blurb}</p>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 rounded-pill bg-elevated px-3.5 py-2 hairline">
                <SparkIcon size={16} className="text-primary" />
                <span className="tnum text-body font-semibold">+{next.gems}</span>
                <span className="text-micro text-fg-subtle">gems</span>
              </span>
              <Button onClick={() => onClaim(next)}>Claim</Button>
            </div>
          </div>

          {rewards.length > 1 && (
            <p className="mt-3 text-micro text-fg-subtle">
              {rewards.length - 1} more waiting.
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
