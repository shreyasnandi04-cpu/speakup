import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckIcon, ExamIcon, LockIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { CEFR_LABEL, CEFR_ORDER } from '../engine/tower';
import {
  BAND_MAX_ATTEMPTS,
  bandExamStatus,
  bandsWithContent,
  type BandStatus,
} from '../engine/bandexam';
import { cn } from '../lib/cn';
import { useStore } from '../store';
import { CastHost } from '../components/cast/Cast';
import { competencyReport, c2Ready } from '../engine/course';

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
 * The Tests hub — one certification exam per CEFR band.
 *
 * Lessons are the daily progression. This page is only for the six strict
 * reading/listening/writing/speaking certification exams.
 */
export function TestsScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const clearedBands = useStore((s) => s.clearedBands);
  const bandFails = useStore((s) => s.bandFails);
  const introduced = useStore((s) => s.introduced);
  const completedLessons = useStore((s) => s.completedLessons);
  const attempts = useStore((s) => s.attempts);
  const lang = languageByCode(targetLang);

  const graduationReady = useMemo(
    () => c2Ready(competencyReport(attempts, targetLang)),
    [attempts, targetLang],
  );

  // The full CEFR ladder (A1…C2) with each band exam's live status.
  const bandRows = useMemo(() => {
    const contentBands = bandsWithContent(targetLang);
    return CEFR_ORDER.map((band) => ({
      band,
      ...(() => {
        const result = bandExamStatus(targetLang, band, { contentBands, clearedBands, bandFails, introduced, completedLessons });
        return {
          ...result,
          status:
            band === 'C2' && result.status === 'available' && !graduationReady
              ? ('locked' as const)
              : result.status,
        };
      })(),
    }));
  }, [targetLang, clearedBands, bandFails, introduced, completedLessons, graduationReady]);

  const clearedExamCount = bandRows.filter((row) => row.status === 'cleared').length;

  return (
    <motion.div variants={staggerParent(3)} initial="hidden" animate="show" className="flex flex-col gap-5">
      {/* Professor Tortle keeps the gates */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <CastHost
          id="tortle"
          size={76}
          mood="talk"
          line="Welcome to my exam hall. Six gates, A1 to C2. No hints, no shortcuts, and I grade every skill separately. Pass, and the tower opens."
        />
      </motion.div>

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
                There are exactly six certification exams: one for A1, A2, B1, B2, C1, and C2. Each
                exam is strict, has no hints, uses band-specific pass marks from 80% to 95%, and checks
                reading, listening, writing, and speaking separately.
              </p>
              <p className="mt-1.5 max-w-2xl text-label text-fg-muted">
                Each CEFR band has four tower floors: reading, listening, writing, and speaking.
                Pass the band exam to certify that chapter; the C2 graduation standard additionally
                requires evidence in all four skills.
              </p>
              <div className="mt-3">
                <Badge tone="mastery" icon={<CheckIcon size={13} />}>
                  <span className="tnum">{clearedExamCount}</span> / 6 exams cleared
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Band exams — the test-out layer: clear a whole CEFR level in one exam */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <h3 className="text-title">Six CEFR certification exams</h3>
          <p className="mb-4 mt-1 max-w-2xl text-label text-fg-muted">
            One exam per band, ordered easy to extreme. Every exam has four parts and becomes more
            demanding as the CEFR level rises. Pass it to certify that band; miss an exam {BAND_MAX_ATTEMPTS}
            times and it locks until you complete more lessons in that band.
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
                        {row.band === 'C2' && row.status === 'locked' && !graduationReady
                          ? 'locked — prove all four skills first'
                          : bandStatusLabel(row.status, row.band)}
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

    </motion.div>
  );
}
