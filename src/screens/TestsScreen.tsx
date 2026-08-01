import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckIcon, ExamIcon, LockIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import { CEFR_LABEL, CEFR_ORDER, computeTower, floorBand, type Floor } from '../engine/tower';
import { TEST_PASS_MARK } from '../engine/test';
import {
  BAND_MAX_ATTEMPTS,
  bandExamStatus,
  bandsWithContent,
  type BandStatus,
} from '../engine/bandexam';
import { cn } from '../lib/cn';
import { useStore } from '../store';

type Status = 'passed' | 'retest' | 'available' | 'not-started' | 'locked';

function statusOf(floor: Floor): Status {
  if (floor.needsRetest) return 'retest';
  if (floor.complete) return 'passed';
  if (floor.locked) return 'locked';
  return floor.started ? 'available' : 'not-started';
}

function bandStatusLabel(status: BandStatus, band: string): string {
  switch (status) {
    case 'cleared':
      return 'passed — everything up to here is cleared';
    case 'available':
      return 'ready — pass to clear this whole band';
    case 'locked-out':
      return `locked — finish the ${band} lessons to reopen it`;
    case 'locked':
      return 'clear a lower band first, or finish this band’s lessons';
    case 'coming-soon':
      return 'content coming soon';
  }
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
  const clearedBands = useStore((s) => s.clearedBands);
  const bandFails = useStore((s) => s.bandFails);
  const introduced = useStore((s) => s.introduced);
  const lang = languageByCode(targetLang);

  // The full CEFR ladder (A1…C2) with each band exam's live status.
  const bandRows = useMemo(() => {
    const contentBands = bandsWithContent(targetLang);
    return CEFR_ORDER.map((band) => ({
      band,
      ...bandExamStatus(targetLang, band, { contentBands, clearedBands, bandFails, introduced }),
    }));
  }, [targetLang, clearedBands, bandFails, introduced]);

  const tower = useMemo(
    () => computeTower(targetLang, skills, passedTests),
    [targetLang, skills, passedTests],
  );

  const passedCount = tower.floors.filter((f) => f.complete).length;

  const labelFor = (floor: Floor) => {
    const skill = getSkill(floor.skillIds[0]);
    return skill?.label ?? `Level ${floor.level}`;
  };

  // The four skills each test checks. Ordinary levels: reading (recognise),
  // listening (audio) and writing (produce). Gatekeepers are spoken → speaking.
  const skillsFor = (floor: Floor) =>
    floor.isMilestone ? ['Speaking'] : ['Reading', 'Listening', 'Writing'];

  // Group levels into CEFR bands (A1, A2, B1, …), in the course's easy → hard order.
  const bands = useMemo(() => {
    const out: Array<{ band: ReturnType<typeof floorBand>; floors: Floor[] }> = [];
    for (const f of tower.floors) {
      const b = floorBand(f);
      const last = out[out.length - 1];
      if (last && last.band === b) last.floors.push(f);
      else out.push({ band: b, floors: [f] });
    }
    return out;
  }, [tower.floors]);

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
              <p className="mt-1.5 max-w-2xl text-label text-fg-muted">
                Levels climb <span className="font-medium text-fg">A1 → A2 → B1</span>, easy to hard.
                Each test checks reading, listening and writing; every third level is a spoken
                Gatekeeper — that is your speaking test.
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

      {/* Band exams — the test-out layer: clear a whole CEFR level in one exam */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <h3 className="text-title">Band exams · test out</h3>
          <p className="mb-4 mt-1 max-w-2xl text-label text-fg-muted">
            One harder exam per CEFR level. Pass it and every level up to it clears at once — no need
            to grind each one. Skip ahead: once a band is cleared you can attempt a higher band
            directly. Miss an exam {BAND_MAX_ATTEMPTS} times and it locks until you finish that band’s
            lessons.
          </p>

          <ul className="flex flex-col gap-2">
            {bandRows.map((row) => (
              <li key={row.band}>
                <div
                  className={cn(
                    'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card px-3.5 py-3 hairline',
                    row.status === 'cleared'
                      ? 'border-mastery/30 bg-mastery/8'
                      : row.status === 'available'
                        ? 'border-warn/30 bg-warn/8'
                        : row.status === 'coming-soon'
                          ? 'bg-elevated opacity-60'
                          : 'bg-elevated',
                  )}
                >
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-lg font-display text-label font-bold',
                      row.status === 'cleared'
                        ? 'bg-mastery/15 text-mastery'
                        : row.status === 'available'
                          ? 'bg-warn/15 text-warn'
                          : 'bg-bg text-fg-subtle',
                    )}
                  >
                    {row.band}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-body font-medium">
                      {CEFR_LABEL[row.band]}
                      <span className="ml-2 text-micro font-normal text-fg-subtle">
                        {bandStatusLabel(row.status, row.band)}
                      </span>
                    </p>
                    {row.status === 'available' && row.attemptsLeft !== null && (
                      <p className="mt-0.5 text-micro text-warn">
                        {row.attemptsLeft} attempt{row.attemptsLeft === 1 ? '' : 's'} left before it locks
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {row.status === 'cleared' && (
                      <Badge tone="mastery" icon={<CheckIcon size={13} />}>
                        Cleared
                      </Badge>
                    )}
                    {row.status === 'available' && (
                      <Button size="sm" onClick={() => navigate(`/app/exam/${row.band}`)}>
                        Take exam
                      </Button>
                    )}
                    {row.status === 'locked-out' && <Badge tone="warn">Do the lessons</Badge>}
                    {row.status === 'locked' && (
                      <Badge icon={<LockIcon size={12} />}>Locked</Badge>
                    )}
                    {row.status === 'coming-soon' && <Badge>Coming soon</Badge>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </motion.div>

      {/* Per-level gate tests, grouped into CEFR bands, easy → hard */}
      <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-col gap-6">
        {bands.map((band) => (
          <div key={band.band}>
            <div className="mb-2.5 flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/12 font-display text-label font-bold text-primary">
                {band.band}
              </span>
              <div className="min-w-0">
                <p className="text-label font-semibold text-fg">{CEFR_LABEL[band.band]}</p>
                <p className="text-micro text-fg-subtle">
                  Levels {band.floors[0].level}–{band.floors[band.floors.length - 1].level}
                </p>
              </div>
            </div>

            <ul className="flex flex-col gap-2.5">
              {band.floors.map((floor) => {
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

                      {/* Title + status + the skills this level's test checks */}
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
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {skillsFor(floor).map((s) => (
                            <span
                              key={s}
                              className="rounded bg-elevated px-1.5 py-0.5 text-micro text-fg-subtle"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Status chip + action */}
                      <div className="flex shrink-0 items-center gap-2">
                        {status === 'passed' && (
                          <Badge tone="mastery" icon={<CheckIcon size={13} />}>
                            Passed
                          </Badge>
                        )}
                        {status === 'retest' && <Badge tone="warn">Re-test due</Badge>}

                        {isTest ? (
                          <Button size="sm" onClick={() => navigate(`/app/test/${floor.level}`)}>
                            {status === 'retest' ? 'Re-test' : 'Take test'}
                          </Button>
                        ) : status === 'passed' ? (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => navigate(`/app/lesson/${floor.level}`)}
                            >
                              Revise
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate(`/app/test/${floor.level}`)}
                            >
                              Retake
                            </Button>
                          </div>
                        ) : status === 'not-started' ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => navigate(`/app/lesson/${floor.level}`)}
                          >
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
            </ul>
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}
