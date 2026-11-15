import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ArrowRightIcon, CheckIcon, ExamIcon, LockIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { CEFR_LABEL, CEFR_ORDER, lessonLevelsInBand } from '../engine/tower';
import {
  BAND_MAX_ATTEMPTS,
  bandExamConfig,
  bandExamStatus,
  bandsWithContent,
  sectionPassMark,
  type BandStatus,
} from '../engine/bandexam';
import type { CefrLevel } from '../engine/mastery';
import { cn } from '../lib/cn';
import { useStore } from '../store';
import { CastHost } from '../components/cast/Cast';
import { competencyReport, c2Ready } from '../engine/course';

type Row = {
  band: CefrLevel;
  status: BandStatus;
  attemptsLeft: number | null;
  lessonsDone: number;
  lessonsTotal: number;
  count: number;
  pass: number;
  section: number;
  needsSkills: boolean;
};

/**
 * The Tests hub: six CEFR certification exams.
 *
 * Built around one question — "what is my next gate and what opens it?" —
 * so the next exam gets a hero card with the unlock requirement as a progress
 * bar, and the full ladder sits underneath.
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

  const rows = useMemo<Row[]>(() => {
    const contentBands = bandsWithContent(targetLang);
    const done = new Set(completedLessons);
    return CEFR_ORDER.map((band) => {
      const result = bandExamStatus(targetLang, band, { contentBands, clearedBands, bandFails, introduced, completedLessons });
      const needsSkills = band === 'C2' && !graduationReady;
      const status = needsSkills && result.status === 'available' ? ('locked' as const) : result.status;
      const levels = lessonLevelsInBand(band);
      const { pass, count } = bandExamConfig(band);
      return {
        band,
        status,
        attemptsLeft: result.attemptsLeft,
        lessonsDone: levels.filter((l) => done.has(`${targetLang}.${l}`)).length,
        lessonsTotal: levels.length,
        count,
        pass,
        section: sectionPassMark(pass),
        needsSkills,
      };
    });
  }, [targetLang, clearedBands, bandFails, introduced, completedLessons, graduationReady]);

  const cleared = rows.filter((r) => r.status === 'cleared').length;
  const next = rows.find((r) => r.status !== 'cleared' && r.status !== 'coming-soon');

  return (
    <motion.div variants={staggerParent(3)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-headline font-bold tracking-tight">{lang.name} exams</h2>
          <p className="mt-1 max-w-xl text-body text-fg-muted">
            One certification per CEFR level. Pass it and every lesson up to that level counts as cleared.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-card bg-surface px-4 py-2.5 hairline">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-mastery/15 text-mastery">
            <CheckIcon size={18} strokeWidth={2.5} />
          </span>
          <div>
            <p className="tnum font-display text-title font-bold leading-none">
              {cleared}
              <span className="text-label font-medium text-fg-subtle"> / 6</span>
            </p>
            <p className="text-micro text-fg-muted">certified</p>
          </div>
        </div>
      </motion.div>

      <motion.ul variants={reduced ? staticVariants : riseIn} className="flex flex-wrap gap-2" aria-label="Exam rules">
        {[
          'No hints',
          'Reading · listening · writing · speaking, each graded on its own',
          `${BAND_MAX_ATTEMPTS} attempts, then do the lessons to reopen`,
        ].map((rule) => (
          <li key={rule} className="rounded-pill bg-surface/80 px-3 py-1.5 text-micro font-medium text-fg-muted hairline">
            {rule}
          </li>
        ))}
      </motion.ul>

      {next && (
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <NextGate row={next} onTake={() => navigate(`/app/exam/${next.band}`)} onLessons={() => navigate('/app')} />
        </motion.div>
      )}

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <h3 className="mb-3 px-1 text-lead font-semibold">All six levels</h3>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <li key={row.band}>
              <GateCard row={row} isNext={row.band === next?.band} onTake={() => navigate(`/app/exam/${row.band}`)} />
            </li>
          ))}
        </ol>
      </motion.div>
    </motion.div>
  );
}

function NextGate({ row, onTake, onLessons }: { row: Row; onTake: () => void; onLessons: () => void }) {
  const ready = row.status === 'available';
  const pct = row.lessonsTotal ? row.lessonsDone / row.lessonsTotal : 0;
  return (
    <Card padded={false} className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-warn/12 via-transparent to-primary/8" aria-hidden />
      <div className="relative grid gap-5 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0">
          <Badge tone={ready ? 'warn' : 'neutral'} icon={ready ? <ExamIcon size={13} /> : <LockIcon size={12} />}>
            {ready ? 'Ready to take' : row.status === 'locked-out' ? 'Locked after 3 misses' : 'Your next gate'}
          </Badge>
          <h3 className="mt-3 font-display text-headline font-bold">
            {row.band} · {CEFR_LABEL[row.band]}
          </h3>
          <p className="mt-1 text-body text-fg-muted">
            {row.count} questions · pass {Math.round(row.pass * 100)}% overall and {Math.round(row.section * 100)}% in each skill
          </p>

          {!ready && (
            <div className="mt-5 max-w-md">
              <div className="flex items-baseline justify-between gap-3 text-label">
                <span className="font-medium">
                  {row.needsSkills && row.lessonsDone === row.lessonsTotal
                    ? 'Prove all four skills to open it'
                    : `Finish the ${row.band} lessons to open it`}
                </span>
                <span className="tnum text-micro text-fg-subtle">
                  {row.lessonsDone}/{row.lessonsTotal}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated hairline">
                <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.max(pct * 100, 1.5)}%` }} />
              </div>
            </div>
          )}
          {ready && row.attemptsLeft !== null && (
            <p className="mt-3 text-label text-warn">
              {row.attemptsLeft} attempt{row.attemptsLeft === 1 ? '' : 's'} left before it locks
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5">
            {ready ? (
              <Button size="lg" onClick={onTake} icon={<ArrowRightIcon size={18} />}>
                Take the {row.band} exam
              </Button>
            ) : (
              <Button size="lg" variant="secondary" onClick={onLessons} icon={<ArrowRightIcon size={18} />}>
                Continue lessons
              </Button>
            )}
          </div>
        </div>
        <div className="hidden md:block">
          <CastHost
            id="tortle"
            size={84}
            mood={ready ? 'cheer' : 'talk'}
            line={ready ? 'Gate’s open. No hints in here.' : 'Do the lessons first. I’ll be waiting.'}
          />
        </div>
      </div>
    </Card>
  );
}

function GateCard({ row, isNext, onTake }: { row: Row; isNext: boolean; onTake: () => void }) {
  const tone =
    row.status === 'cleared' ? 'mastery' : row.status === 'available' ? 'warn' : 'neutral';
  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-card p-4 transition-colors',
        row.status === 'cleared' && 'border border-mastery/30 bg-mastery/8',
        row.status === 'available' && 'border border-warn/35 bg-warn/8',
        (row.status === 'locked' || row.status === 'locked-out') && 'bg-surface/70 hairline',
        row.status === 'coming-soon' && 'bg-elevated/50 opacity-60 hairline',
        isNext && row.status !== 'available' && 'ring-1 ring-primary/35',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-label font-bold',
            tone === 'mastery' && 'bg-mastery/15 text-mastery',
            tone === 'warn' && 'bg-warn/15 text-warn',
            tone === 'neutral' && 'bg-elevated text-fg-subtle hairline',
          )}
        >
          {row.status === 'cleared' ? <CheckIcon size={20} strokeWidth={2.5} /> : row.band}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold">
            {row.band} · {CEFR_LABEL[row.band]}
          </p>
          <p className="tnum mt-0.5 text-micro text-fg-subtle">
            {row.count} questions · pass {Math.round(row.pass * 100)}%
          </p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="text-micro text-fg-muted">
          {row.status === 'cleared' && 'Certified'}
          {row.status === 'available' && 'Open now'}
          {row.status === 'locked-out' && 'Do the lessons to reopen'}
          {row.status === 'locked' && (row.needsSkills && row.lessonsDone === row.lessonsTotal ? 'Needs all four skills' : `Lessons ${row.lessonsDone}/${row.lessonsTotal}`)}
          {row.status === 'coming-soon' && 'Content coming soon'}
        </span>
        {row.status === 'available' ? (
          <Button size="sm" onClick={onTake}>
            Take exam
          </Button>
        ) : row.status === 'cleared' ? (
          <Badge tone="mastery">Passed</Badge>
        ) : (
          <LockIcon size={15} className="text-fg-subtle" />
        )}
      </div>
    </div>
  );
}
