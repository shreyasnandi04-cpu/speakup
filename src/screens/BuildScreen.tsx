import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RewardClaim } from '../components/RewardClaim';
import { TowerScene } from '../components/TowerScene';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { CheckIcon, GameIcon, SparkIcon } from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import {
  FLOOR_COMPLETE_AT,
  MILESTONE_EVERY,
  computeTower,
  pendingRewards,
  rankFor,
  type Floor,
} from '../engine/tower';
import { cn } from '../lib/cn';
import { useStore } from '../store';

/**
 * One language as a tower. Each floor is a level, raised by mastering the
 * skills dealt to it.
 *
 * Tower height comes from how much content the language actually has, so the
 * building is honest: a language with eight skills is a short tower, and it
 * grows by itself as content is written.
 *
 * The tower and the floor list are one interface, not a picture next to a
 * list — clicking a floor in the isometric scene scrolls the matching row
 * into view and flashes it, so the visual and the data stay legible together.
 */
export function BuildScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const claimedRewards = useStore((s) => s.claimedRewards);
  const claimReward = useStore((s) => s.claimReward);
  const lang = languageByCode(targetLang);

  const passedTests = useStore((s) => s.passedTests);
  const tower = useMemo(() => computeTower(targetLang, skills, passedTests), [targetLang, skills, passedTests]);
  const rewards = useMemo(
    () => pendingRewards([tower], claimedRewards, (l) => languageByCode(l).name),
    [tower, claimedRewards],
  );

  /** The floor you are on: first incomplete one. */
  const currentFloor: Floor | undefined = useMemo(
    () => tower.floors.find((f) => !f.complete),
    [tower.floors],
  );
  const activeProgress = tower.toppedOut
    ? 1
    : currentFloor?.progress ?? (tower.height ? tower.built / tower.height : 0);

  const retests = tower.floors.filter((f) => f.needsRetest);

  const floorRefs = useRef(new Map<number, HTMLLIElement>());
  const [flashed, setFlashed] = useState<number | null>(null);

  const handleFloorClick = (level: number) => {
    floorRefs.current.get(level)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    setFlashed(level);
    window.setTimeout(() => setFlashed((f) => (f === level ? null : f)), 1400);
  };

  return (
    <motion.div
      variants={staggerParent(5)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5 lg:grid lg:grid-cols-[380px_1fr] lg:items-start lg:gap-6"
    >
      {rewards.length > 0 && (
        <motion.div variants={reduced ? staticVariants : riseIn} className="lg:col-span-2">
          <RewardClaim rewards={rewards} onClaim={(r) => claimReward(r.id, r.gems)} />
        </motion.div>
      )}

      {/* ── Tower — stays put while the floor list scrolls beside it ── */}
      <motion.div variants={reduced ? staticVariants : riseIn} className="lg:sticky lg:top-8">
        <Card padded={false} className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-4 p-5 pb-0">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone="primary" icon={<SparkIcon size={13} />}>
                  {rankFor(tower.built, tower.height)}
                </Badge>
                {tower.anchor > 0 && <Badge tone="info">Anchored at {tower.anchor}</Badge>}
                {tower.toppedOut && <Badge tone="mastery">Topped out</Badge>}
                {retests.length > 0 && (
                  <Badge tone="warn">{retests.length} to re-test</Badge>
                )}
              </div>
              <h2 className="text-title">Your {lang.name} tower</h2>
              <p className="mt-1 max-w-md text-label text-fg-muted">
                Floor <span className="tnum">{tower.built}</span> of{' '}
                <span className="tnum">{tower.height}</span>. Each CEFR band has four floors:
                reading, listening, writing, and speaking. Every {MILESTONE_EVERY}th floor closes
                a band and becomes a permanent anchor.
              </p>
            </div>
            <ProgressRing
              value={tower.height ? tower.built / tower.height : 0}
              size={58}
              stroke={5}
              label="Tower"
              tone={tower.toppedOut ? 'mastery' : 'primary'}
            />
          </div>

          <div className="grid place-items-center px-4 pb-4 pt-2">
            <div className="w-full max-w-[300px]">
              <TowerScene tower={tower} onFloorClick={handleFloorClick} />
            </div>
          </div>
          <div className="px-5 pb-4">
            <div className="rounded-card bg-elevated/75 p-3 hairline">
              <div className="flex items-center gap-3">
                <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
                  <SparkIcon size={15} />
                  {!reduced && !tower.toppedOut && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg border border-primary/35"
                      animate={{ opacity: [0.2, 0.8, 0.2], scale: [0.9, 1.12, 0.9] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-label font-medium">
                      {tower.toppedOut ? 'Tower complete' : `Floor ${currentFloor?.level ?? tower.height} in progress`}
                    </p>
                    <span className="tnum text-micro font-semibold text-primary">
                      {Math.round(activeProgress * 100)}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-micro text-fg-subtle">
                    {tower.toppedOut ? 'Every floor is certified.' : 'Your next practice raises the tower.'}
                  </p>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg"
                    role="progressbar"
                    aria-label="Current floor progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(activeProgress * 100)}
                  >
                    <motion.div
                      className={cn('h-full rounded-full', tower.toppedOut ? 'bg-mastery' : 'bg-primary')}
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `${Math.max(activeProgress * 100, 1)}%` }}
                      transition={{ duration: reduced ? 0 : 0.8, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p className="px-5 pb-4 text-center text-micro text-fg-subtle">
            Tap a floor to jump to it in the list.
          </p>
        </Card>
      </motion.div>

      {/* ── Details column ── */}
      <div className="flex min-w-0 flex-col gap-5">
        {/* ── Current floor ── */}
        {currentFloor && (
          <motion.div variants={reduced ? staticVariants : riseIn}>
            <Card>
              <CardHeader
                title={currentFloor.title}
                subtitle={`Floor ${currentFloor.level} · certified at ${Math.round(FLOOR_COMPLETE_AT * 100)}% mastery of this floor's skills.`}
                action={
                  <ProgressRing
                    value={currentFloor.progress}
                    size={48}
                    stroke={4}
                    label={`Floor ${currentFloor.level}`}
                  />
                }
              />
              <ul className="mb-4 flex flex-col gap-2">
                {currentFloor.skillIds.map((id) => {
                  const skill = getSkill(id);
                  const state = skills[id];
                  return (
                    <li
                      key={id}
                      className="flex items-center gap-3 rounded-card bg-elevated px-3.5 py-2.5 hairline"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label font-medium">
                          {skill?.label ?? id}
                          <span className="ml-2 text-micro font-normal text-fg-subtle">
                            {skill?.cefr} · {skill?.kind}
                          </span>
                        </p>
                      </div>
                      <span className="tnum text-micro text-fg-subtle">
                        {state ? `${state.reps} rep${state.reps === 1 ? '' : 's'}` : 'not started'}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Button onClick={() => navigate('/app/play')} icon={<GameIcon size={16} />}>
                Work this floor
              </Button>
            </Card>
          </motion.div>
        )}

        {/* ── All floors ── */}
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <Card>
            <CardHeader
              title="Floors"
              subtitle="Climb in order — a floor unlocks when the one below is certified."
            />
            <ul className="flex flex-col gap-1.5">
              {tower.floors.map((floor) => {
                const isCurrent = floor.level === tower.built + 1;
                return (
                  <motion.li
                    key={floor.level}
                    ref={(el) => {
                      if (el) floorRefs.current.set(floor.level, el);
                      else floorRefs.current.delete(floor.level);
                    }}
                    layout={!reduced}
                    whileHover={reduced ? undefined : { x: 3 }}
                    className={cn(
                      'flex items-center gap-3 rounded-card px-3.5 py-2.5 transition-all duration-300',
                      flashed === floor.level && 'ring-2 ring-primary/60',
                      floor.complete
                        ? 'border border-mastery/35 bg-mastery/8'
                        : isCurrent
                          ? 'border border-primary/45 bg-primary/8'
                          : floor.locked
                            ? 'border border-dashed border-line opacity-60'
                            : 'bg-elevated hairline',
                    )}
                  >
                    <span
                      className={cn(
                        'tnum grid h-8 w-8 shrink-0 place-items-center rounded-lg text-label font-semibold',
                        floor.complete
                          ? 'bg-mastery/20 text-mastery'
                          : isCurrent
                            ? 'bg-primary/20 text-primary'
                            : 'bg-bg text-fg-subtle',
                      )}
                    >
                      {floor.complete ? <CheckIcon size={16} /> : floor.level}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-label font-medium">
                        Floor {floor.level} · {floor.title}
                        {floor.isMilestone && (
                          <span className="ml-2 text-micro font-normal text-danger">
                            gatekeeper
                          </span>
                        )}
                        {floor.anchored && (
                          <span className="ml-2 text-micro font-normal text-info">anchored</span>
                        )}
                      </p>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-bg">
                        <motion.div
                          className={cn(
                            'h-full rounded-full',
                            floor.complete ? 'bg-mastery' : 'bg-primary',
                          )}
                          initial={reduced ? false : { width: 0 }}
                          animate={{ width: `${Math.max(floor.progress * 100, 1)}%` }}
                          transition={{
                            duration: reduced ? 0 : 0.65,
                            delay: reduced ? 0 : Math.min(floor.level * 0.035, 0.24),
                            ease: 'easeOut',
                          }}
                        />
                      </div>
                    </div>

                    {floor.needsRetest ? (
                      <Badge tone="warn">Re-test</Badge>
                    ) : floor.complete ? (
                      <Badge tone="mastery">Certified</Badge>
                    ) : floor.locked ? (
                      <Badge>Locked</Badge>
                    ) : (
                      <span className="tnum text-micro text-fg-subtle">
                        {Math.round(floor.progress * 100)}%
                      </span>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
