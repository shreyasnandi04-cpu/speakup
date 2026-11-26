import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import {
  CheckIcon,
  ClockIcon,
  FlameIcon,
  GameIcon,
  GraphIcon,
  SparkIcon,
} from './ui/Icons';
import { riseIn, staticVariants } from '../design/motion';
import { notify } from '../lib/notify';
import { cn } from '../lib/cn';
import { useDueCount, usePacing, useLiveStreak, useStore } from '../store';

const ANSWERS_PER_DAY = 8;

const FOCUS_COPY = {
  struggling: {
    label: 'Recover precision',
    body: 'Your recent answers are asking for a calmer round. We will keep the next set familiar and useful.',
  },
  steady: {
    label: 'Build momentum',
    body: 'You are in a steady rhythm. A short adaptive mix will strengthen what is almost automatic.',
  },
  flowing: {
    label: 'Raise the bar',
    body: 'You are moving quickly and accurately. This is a good moment for production and context work.',
  },
} as const;

export function DailyFocus() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const profile = useStore((s) => s.profile);
  const attempts = useStore((s) => s.attempts);
  const streak = useLiveStreak();
  const dailyQuests = useStore((s) => s.dailyQuests);
  const inventory = useStore((s) => s.inventory);
  const completeQuest = useStore((s) => s.completeQuest);
  const dueCount = useDueCount();
  const pacing = usePacing();

  const todayAnswers = useMemo(() => {
    const today = new Date().toDateString();
    return attempts.filter((attempt) => new Date(attempt.at).toDateString() === today).length;
  }, [attempts]);

  const focus = FOCUS_COPY[pacing.state];
  const progress = Math.min(1, todayAnswers / ANSWERS_PER_DAY);
  const actionLabel = dueCount > 0 ? 'Start smart review' : 'Open practice';
  const actionPath = '/app/play';
  const goalLabel = profile.dailyGoalMin ? `${profile.dailyGoalMin} min goal` : 'Daily goal';

  return (
    <motion.div variants={reduced ? staticVariants : riseIn}>
      <Card className="relative overflow-hidden border-primary/25 bg-gradient-to-br from-primary/12 via-transparent to-transparent">
        <div className="pointer-events-none absolute right-[-34px] top-[-42px] h-36 w-36 rounded-full border border-primary/10" />
        <div className="pointer-events-none absolute right-[-8px] top-[-16px] h-20 w-20 rounded-full border border-primary/15" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="primary" icon={<SparkIcon size={13} />}>
                Daily focus
              </Badge>
              <Badge tone={pacing.state === 'struggling' ? 'warn' : 'neutral'}>
                {focus.label}
              </Badge>
              {inventory.includes('streak_freeze') && (
                <Badge tone="mastery" icon={<FlameIcon size={13} />}>
                  Streak protected
                </Badge>
              )}
            </div>
            <h2 className="text-title">A plan that adapts to you</h2>
            <p className="mt-1.5 max-w-xl text-label text-fg-muted">{focus.body}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Button
                size="sm"
                onClick={() => navigate(actionPath)}
                icon={<GameIcon size={16} />}
              >
                {actionLabel}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/app')}
                icon={<GraphIcon size={16} />}
              >
                Continue path
              </Button>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-3 gap-2 lg:w-[310px]">
            <Metric icon={<ClockIcon size={15} />} label="Goal" value={goalLabel} />
            <Metric icon={<FlameIcon size={15} />} label="Streak" value={`${streak} days`} />
            <Metric icon={<GraphIcon size={15} />} label="Due" value={`${dueCount}`} />
          </div>
        </div>

        <div className="relative mt-5 grid gap-4 border-t border-line/80 pt-4 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-label font-medium">Today&apos;s momentum</p>
              <span className="tnum text-micro text-fg-muted">{todayAnswers}/{ANSWERS_PER_DAY} answers</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={reduced ? false : { width: 0 }}
                animate={{ width: `${progress * 100}%` }}
                transition={reduced ? { duration: 0 } : { duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="mt-1.5 text-micro text-fg-subtle">
              {progress >= 1 ? 'Daily rhythm complete. Extra practice is always optional.' : 'A small, focused session is enough to move the needle.'}
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-label font-medium">Daily missions</p>
              <span className="text-micro text-fg-subtle">Rewards are yours to claim</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {dailyQuests.map((quest) => (
                <div key={quest.id} className="flex min-w-0 items-center gap-2 rounded-card bg-elevated/70 px-2.5 py-2 hairline">
                  <span
                    className={cn(
                      'grid h-7 w-7 shrink-0 place-items-center rounded-full',
                      quest.completed ? 'bg-mastery/15 text-mastery' : 'bg-bg text-fg-subtle',
                    )}
                  >
                    {quest.completed ? <CheckIcon size={14} /> : <SparkIcon size={13} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-micro font-medium leading-snug">{quest.text}</p>
                    <p className="tnum text-micro text-fg-subtle">
                      {quest.current}/{quest.target} · +{quest.reward}
                    </p>
                  </div>
                  {quest.completed && (
                    <button
                      onClick={() => {
                        completeQuest(quest.id);
                        notify.success(`+${quest.reward} gems`, { description: quest.text });
                      }}
                      className="shrink-0 cursor-pointer text-micro font-semibold text-primary transition-colors hover:text-primary-hover"
                    >
                      Claim
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-card bg-elevated/70 px-2.5 py-2.5 hairline">
      <div className="flex items-center gap-1.5 text-fg-subtle">
        {icon}
        <span className="text-micro">{label}</span>
      </div>
      <p className="mt-1 truncate text-label font-semibold text-fg">{value}</p>
    </div>
  );
}
