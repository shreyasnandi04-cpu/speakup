import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import {
  ArrowRightIcon,
  CallIcon,
  ClockIcon,
  GameIcon,
  MicIcon,
  SparkIcon,
} from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import { masteryOf, retrievability } from '../engine/mastery';
import { cn } from '../lib/cn';
import { useCefr, useDueCount, usePacing, useStore, useTodaysMix } from '../store';

export function Dashboard() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const profile = useStore((s) => s.profile);
  const attempts = useStore((s) => s.attempts);
  const cefr = useCefr();
  const mix = useTodaysMix(6);
  const dueCount = useDueCount();
  const pacing = usePacing();

  const lang = languageByCode(profile.targetLang);
  const sessionSize = Math.max(4, Math.round(profile.dailyGoalMin / 2.5));
  const todayCount = attempts.filter(
    (a) => new Date(a.at).toDateString() === new Date().toDateString(),
  ).length;
  const goalProgress = Math.min(1, todayCount / sessionSize);

  return (
    <motion.div
      variants={staggerParent(6)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      {/* Primary CTA card — one clear next action for the screen. */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card className="relative overflow-hidden bg-gradient-to-br from-primary/14 to-transparent">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone="primary" icon={<SparkIcon size={13} />}>
                  {cefr.level} · live estimate
                </Badge>
                {dueCount > 0 && (
                  <Badge tone="warn" icon={<ClockIcon size={13} />}>
                    {dueCount} due for review
                  </Badge>
                )}
              </div>

              <h2 className="text-headline">Today&apos;s mix</h2>
              <p className="mt-1.5 max-w-md text-body text-fg-muted">
                {dueCount > 0
                  ? `${dueCount} skill${dueCount > 1 ? 's are' : ' is'} slipping out of recall, mixed with new ${lang.name} material.`
                  : `Nothing is overdue — this session leans into new ${lang.name} material.`}
              </p>

              {pacing.suggestion && (
                <motion.p
                  initial={reduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'mt-4 rounded-card px-3.5 py-2.5 text-label hairline',
                    pacing.state === 'struggling'
                      ? 'bg-warn/10 border-warn/30 text-warn'
                      : 'bg-mastery/10 border-mastery/30 text-mastery',
                  )}
                >
                  {pacing.suggestion}
                </motion.p>
              )}

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button size="lg" onClick={() => navigate('/play')} icon={<GameIcon size={18} />}>
                  Start session
                </Button>
                <Button size="lg" variant="secondary" onClick={() => navigate('/call')} icon={<CallIcon size={18} />}>
                  Call a tutor
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <ProgressRing value={goalProgress} size={92} stroke={7} label="Daily goal" tone="mastery" />
              <span className="text-micro text-fg-subtle">
                <span className="tnum">{todayCount}</span>/<span className="tnum">{sessionSize}</span> today
              </span>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* min-w-0: grid items default to min-width:auto and refuse to shrink
            below their intrinsic content width, which overflows on narrow
            screens. */}
        <motion.div variants={reduced ? staticVariants : riseIn} className="min-w-0 lg:col-span-2">
          <Card>
            <CardHeader
              title="Queued for you"
              subtitle="Ordered by how much you are about to forget, not by lesson number."
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('/path')} icon={<ArrowRightIcon size={16} />}>
                  Full path
                </Button>
              }
            />
            {mix.length === 0 ? (
              <EmptyQueue onStart={() => navigate('/play')} />
            ) : (
              <motion.ul
                variants={staggerParent(mix.length)}
                initial="hidden"
                animate="show"
                className="flex flex-col gap-2"
              >
                {mix.map((state) => {
                  const skill = getSkill(state.skillId);
                  if (!skill) return null;
                  const m = masteryOf(state);
                  const r = state.reps > 0 ? retrievability(state) : 1;
                  const slipping = state.reps > 0 && r < 0.75;

                  return (
                    <motion.li
                      key={state.skillId}
                      variants={reduced ? staticVariants : riseIn}
                      className="flex items-center gap-3.5 rounded-card bg-elevated px-3.5 py-3 hairline"
                    >
                      <ProgressRing value={m} size={42} stroke={4} label={skill.label} tone={m > 0.7 ? 'mastery' : 'primary'} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-body font-medium">{skill.label}</p>
                        <p className="text-micro text-fg-subtle">
                          {skill.cefr} · {skill.kind}
                          {state.reps > 0 && ` · seen ${state.reps}×`}
                        </p>
                      </div>
                      {/* Status is text + color, never color alone. */}
                      {state.reps === 0 ? (
                        <Badge tone="primary">New</Badge>
                      ) : slipping ? (
                        <Badge tone="warn">Slipping</Badge>
                      ) : (
                        <Badge tone="mastery">Holding</Badge>
                      )}
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </Card>
        </motion.div>

        <motion.div variants={reduced ? staticVariants : riseIn} className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title="Jump in" />
            <div className="flex flex-col gap-2">
              <QuickAction
                icon={<GameIcon size={18} />}
                title="Play a drill"
                blurb="Four game modes, all fed by your mastery model"
                onClick={() => navigate('/play')}
              />
              <QuickAction
                icon={<CallIcon size={18} />}
                title="AI conversation"
                blurb="Live call with captions and post-call corrections"
                onClick={() => navigate('/call')}
              />
              <QuickAction
                icon={<MicIcon size={18} />}
                title="Pronunciation lab"
                blurb="Sound-by-sound scoring with articulation tips"
                onClick={() => navigate('/lab')}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Level estimate" subtitle="Recalculated continuously" />
            <div className="flex items-center gap-4">
              <div className="font-display text-display leading-none text-primary">{cefr.level}</div>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex justify-between text-micro text-fg-muted">
                  <span>Progress to next</span>
                  <span className="tnum">{Math.round(cefr.progressToNext * 100)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={{ width: 0 }}
                    animate={{ width: `${cefr.progressToNext * 100}%` }}
                    transition={reduced ? { duration: 0 } : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

function QuickAction({
  icon,
  title,
  blurb,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  blurb: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group flex min-h-[64px] w-full cursor-pointer items-center gap-3 rounded-card px-3.5 py-3 text-left',
        'bg-elevated hairline transition-colors duration-200 hover:border-line-strong',
      )}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium">{title}</span>
        <span className="block text-micro text-fg-subtle">{blurb}</span>
      </span>
      <ArrowRightIcon
        size={16}
        className="shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </button>
  );
}

function EmptyQueue({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-elevated text-fg-subtle">
        <SparkIcon size={22} />
      </span>
      <p className="text-body font-medium">Nothing queued yet</p>
      <p className="max-w-xs text-label text-fg-muted">
        Play one round and the scheduler will have enough signal to build your mix.
      </p>
      <Button size="sm" onClick={onStart}>
        Play a round
      </Button>
    </div>
  );
}
