import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckIcon, ExamIcon, LockIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import { computeTower, type Floor } from '../engine/tower';
import { TEST_PASS_MARK } from '../engine/test';
import { cn } from '../lib/cn';
import { useStore } from '../store';

type Status = 'passed' | 'retest' | 'available' | 'not-started' | 'locked';

function statusOf(floor: Floor): Status {
  if (floor.needsRetest) return 'retest';
  if (floor.complete) return 'passed';
  if (floor.locked) return 'locked';
  return floor.started ? 'available' : 'not-started';
}

/**
 * The Tests hub — one row per level, so the gate is legible at a glance.
 *
 * Each level ends with a strict exam: pass it and the next level unlocks; miss
 * it and everything above stays frozen. This page is where you see exactly which
 * gate you're at, retake a test to revise, or drop back into an earlier lesson.
 */
export function TestsScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const passedTests = useStore((s) => s.passedTests);
  const lang = languageByCode(targetLang);

  const tower = useMemo(
    () => computeTower(targetLang, skills, passedTests),
    [targetLang, skills, passedTests],
  );

  const passedCount = tower.floors.filter((f) => f.complete).length;

  const labelFor = (floor: Floor) => {
    const skill = getSkill(floor.skillIds[0]);
    return skill?.label ?? `Level ${floor.level}`;
  };

  return (
    <motion.div variants={staggerParent(3)} initial="hidden" animate="show" className="flex flex-col gap-5">
      {/* How the gate works */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-warn/12 text-warn">
              <ExamIcon size={22} />
            </span>
            <div className="min-w-0">
              <h2 className="text-title">{lang.name} tests</h2>
              <p className="mt-1 max-w-2xl text-label text-fg-muted">
                Every level ends with a strict exam — no hints, {Math.round(TEST_PASS_MARK * 100)}% to
                pass. Clear it to unlock the next level. Miss it and the next level stays frozen: you
                can keep revising earlier lessons and playing games until you pass.
              </p>
              <div className="mt-3">
                <Badge tone="mastery" icon={<CheckIcon size={13} />}>
                  <span className="tnum">{passedCount}</span> / {tower.floors.length} passed
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* One row per level */}
      <motion.ul variants={reduced ? staticVariants : riseIn} className="flex flex-col gap-2.5">
        {tower.floors.map((floor) => {
          const status = statusOf(floor);
          const isTest = status === 'available' || status === 'retest';
          return (
            <li key={floor.level}>
              <Card
                className={cn(
                  'flex flex-wrap items-center gap-x-4 gap-y-3',
                  status === 'locked' && 'opacity-60',
                )}
              >
                {/* Level number */}
                <span
                  className={cn(
                    'grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-lead font-semibold',
                    status === 'passed' && 'bg-mastery/15 text-mastery',
                    isTest && 'bg-warn/15 text-warn',
                    status === 'not-started' && 'bg-elevated text-fg-muted',
                    status === 'locked' && 'bg-elevated text-fg-subtle',
                  )}
                >
                  {status === 'locked' ? <LockIcon size={18} /> : floor.level}
                </span>

                {/* Title + status */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-medium">
                    Level {floor.level}
                    <span className="ml-2 font-normal text-fg-muted">{labelFor(floor)}</span>
                    {floor.isMilestone && (
                      <span className="ml-2 align-middle">
                        <Badge tone="danger">Gatekeeper · spoken</Badge>
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-micro text-fg-subtle">
                    {status === 'passed' && 'Certified — retake it any time to revise.'}
                    {status === 'retest' && 'Certification lapsed — a quick exam restores it.'}
                    {status === 'available' && 'Lesson done. Ready for the exam.'}
                    {status === 'not-started' && 'Work the lesson first, then the test opens.'}
                    {status === 'locked' && `Pass Level ${floor.level - 1} to unlock this test.`}
                  </p>
                </div>

                {/* Status chip + action */}
                <div className="flex shrink-0 items-center gap-2">
                  {status === 'passed' && <Badge tone="mastery" icon={<CheckIcon size={13} />}>Passed</Badge>}
                  {status === 'retest' && <Badge tone="warn">Re-test due</Badge>}

                  {isTest ? (
                    <Button size="sm" onClick={() => navigate(`/app/test/${floor.level}`)}>
                      {status === 'retest' ? 'Re-test' : 'Take test'}
                    </Button>
                  ) : status === 'passed' ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/app/lesson/${floor.level}`)}>
                        Revise
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/app/test/${floor.level}`)}>
                        Retake
                      </Button>
                    </div>
                  ) : status === 'not-started' ? (
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/app/lesson/${floor.level}`)}>
                      Start lesson
                    </Button>
                  ) : (
                    <Badge>Locked</Badge>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </motion.ul>
    </motion.div>
  );
}
