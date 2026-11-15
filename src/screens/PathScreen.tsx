import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PathMap } from '../components/PathMap';
import { RewardClaim } from '../components/RewardClaim';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { FlameIcon, SparkIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import {
  CEFR_LABEL,
  CEFR_ORDER,
  computeLessonTower,
  computeTower,
  floorBand,
  pendingRewards,
  rankFor,
  type Floor,
} from '../engine/tower';
import { ArrowRightIcon, BrainIcon, CheckIcon, ClockIcon, LockIcon, MicIcon, SpeakerIcon } from '../components/ui/Icons';
import { DailyGoalCard, LeagueCard } from '../components/DailyGoalAndLeague';
import { PingCharacterArt } from '../components/PingCharacterArt';
import { Button } from '../components/ui/Button';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useLiveStreak, useStore } from '../store';
import { C2_EVIDENCE_TARGET, C2_PASS_MARK, c2Ready, competencyReport } from '../engine/course';
import { cn } from '../lib/cn';

/**
 * The road map: a winding climb through the current language's levels.
 *
 * This is the "what do I do next" view. The tower on /app/build is the "what
 * have I built" view — same floors, different question, so the two no longer
 * duplicate each other.
 */
export function PathScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const streak = useLiveStreak();
  const attempts = useStore((s) => s.attempts);
  const claimedRewards = useStore((s) => s.claimedRewards);
  const claimReward = useStore((s) => s.claimReward);
  const lang = languageByCode(targetLang);

  const completedLessons = useStore((s) => s.completedLessons);
  const passedTests = useStore((s) => s.passedTests);
  const tower = useMemo(
    () => computeLessonTower(targetLang, skills, completedLessons),
    [targetLang, skills, completedLessons],
  );
  const examTower = useMemo(
    () => computeTower(targetLang, skills, passedTests),
    [targetLang, skills, passedTests],
  );
  const rewards = useMemo(
    () => pendingRewards([examTower], claimedRewards, (l) => languageByCode(l).name),
    [examTower, claimedRewards],
  );

  /*
    Split into units of MILESTONE_EVERY levels so a long climb has chapters,
    each with its own sticky banner — the same rhythm as a unit header.
  */
  /*
    Group the climb into CEFR bands (A1, A2, B1, …). Because the course is
    ordered easy → hard, consecutive floors share a band, so this reads as a
    real difficulty ladder rather than arbitrary "Unit N" blocks.
  */
  const bands = useMemo(() => {
    const out: Array<{ band: ReturnType<typeof floorBand>; floors: Floor[] }> = [];
    for (const f of tower.floors) {
      const band = floorBand(f);
      const last = out[out.length - 1];
      if (last && last.band === band) last.floors.push(f);
      else out.push({ band, floors: [f] });
    }
    return out;
  }, [tower.floors]);

  // CEFR bands above the current content — shown as "coming soon" so the ladder
  // always reads A1 → C2, even before those levels have material.
  const futureBands = useMemo(() => {
    if (!bands.length) return [];
    const top = CEFR_ORDER.indexOf(bands[bands.length - 1].band);
    return CEFR_ORDER.filter((_, i) => i > top);
  }, [bands]);

  // The stage the learner is working on: the first one with lessons left.
  const currentBandIdx = useMemo(() => {
    const idx = bands.findIndex((b) => b.floors.some((f) => !f.complete));
    return idx === -1 ? Math.max(0, bands.length - 1) : idx;
  }, [bands]);
  const [openBandState, setOpenBand] = useState<string | null | undefined>(undefined);
  // Until the learner opens or closes one, the current stage is the open one.
  const openBand = openBandState === undefined ? bands[currentBandIdx]?.band ?? null : openBandState;

  const openFloor = (floor: Floor) => {
    if (floor.locked) return;
    // The path is the course: a node opens its lesson, not the practice games.
    navigate(`/app/lesson/${floor.level}`);
  };

  const currentSkill = useMemo(() => {
    const f = tower.floors.find((x) => !x.complete);
    const id = f?.skillIds[0];
    return id ? getSkill(id) : undefined;
  }, [tower.floors]);

  const competencies = useMemo(() => competencyReport(attempts, targetLang), [attempts, targetLang]);
  const nextFloor = useMemo(() => tower.floors.find((f) => !f.complete && !f.locked), [tower.floors]);
  const graduationReady = c2Ready(competencies);

  return (
    <motion.div
      variants={staggerParent(3)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      {rewards.length > 0 && (
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <RewardClaim rewards={rewards} onClaim={(r) => claimReward(r.id, r.gems)} />
        </motion.div>
      )}

      {/*
        Redesigned Learn screen: one clear "continue" hero, the path below it,
        and a side rail (goal, league, four-skill record) on wide screens.
      */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <motion.div variants={reduced ? staticVariants : riseIn}>
            <ContinueHero
              langName={lang.name}
              nativeName={lang.nativeName}
              rank={rankFor(tower.built, tower.height)}
              band={bands[currentBandIdx]}
              nextFloor={nextFloor}
              nextLabel={nextFloor?.title ?? currentSkill?.label}
              nextFocus={nextFloor?.focus}
              streak={streak}
              retestDue={tower.retestDue}
              onStart={() => nextFloor && navigate(`/app/lesson/${nextFloor.level}`)}
              onSpeak={() => navigate('/app/call')}
            />
          </motion.div>

          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-title">Your path</h2>
              <p className="mt-0.5 text-label text-fg-muted">
                Six stages, A1 to C2. Each stage is five units of ten lessons, and every unit ends in a check.
              </p>
            </div>
          </div>

      {/*
        The climb, as a dropdown per CEFR stage. Only one stage is open at a
        time: your current one by default. Cleared stages fold up but stay one
        tap away for practice; stages above you stay folded until you get there.
      */}
      <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-col gap-3">
        {bands.map((band, i) => {
          const first = band.floors[0];
          const last = band.floors[band.floors.length - 1];
          const done = band.floors.filter((f) => f.complete).length;
          const allDone = done === band.floors.length;
          const isCurrent = i === currentBandIdx;
          const isAhead = i > currentBandIdx;
          const open = openBand === band.band;
          const pct = Math.round((done / band.floors.length) * 100);
          return (
            <div
              key={band.band}
              className={cn(
                'overflow-hidden rounded-panel border transition-colors',
                open ? 'border-primary/35 bg-surface/80' : 'border-line bg-surface/50',
              )}
            >
              <button
                type="button"
                onClick={() => setOpenBand(open ? null : band.band)}
                aria-expanded={open}
                aria-controls={`band-${band.band}`}
                className="flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-elevated/50 sm:px-5"
              >
                <span
                  className={cn(
                    'grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-label font-bold',
                    allDone ? 'bg-mastery/15 text-mastery' : isCurrent ? 'bg-primary text-on-primary' : 'bg-elevated text-fg-subtle',
                  )}
                >
                  {allDone ? <CheckIcon size={20} strokeWidth={2.5} /> : band.band}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-lead font-semibold">
                      {band.band} · {CEFR_LABEL[band.band]}
                    </span>
                    {isCurrent && !allDone && <Badge tone="primary">You are here</Badge>}
                    {allDone && <Badge tone="mastery">Cleared</Badge>}
                    {isAhead && (
                      <span className="flex items-center gap-1 text-micro text-fg-subtle">
                        <LockIcon size={12} /> Unlocks after {bands[i - 1]?.band}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 flex items-center gap-2.5">
                    <span className="h-1.5 w-28 overflow-hidden rounded-full bg-elevated sm:w-40">
                      <span
                        className={cn('block h-full rounded-full', allDone ? 'bg-mastery' : 'bg-primary')}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="tnum text-micro text-fg-subtle">
                      {done}/{band.floors.length} lessons · levels {first.level}–{last.level}
                    </span>
                  </span>
                </span>
                <ArrowRightIcon
                  size={18}
                  className={cn('shrink-0 text-fg-subtle transition-transform duration-300', open ? 'rotate-90' : 'rotate-0')}
                />
              </button>

              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    id={`band-${band.band}`}
                    key="content"
                    initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: reduced ? 0.1 : 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-line/70 px-2 pb-4 pt-2 sm:px-4">
                      {allDone && (
                        <p className="px-2 pb-1 pt-1 text-micro text-fg-muted">
                          Stage cleared. Tap any lesson to practise it again.
                        </p>
                      )}
                      <UnitList tower={tower} floors={band.floors} onSelect={openFloor} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {/* Kept as a guard for languages with genuinely missing course data. */}
        {futureBands.map((band) => (
          <div key={band} className="rounded-card border border-dashed border-line-strong/50 bg-elevated/30 px-4 py-6 text-center">
            <p className="text-micro font-bold uppercase tracking-widest text-fg-subtle">Coming soon</p>
            <p className="mt-0.5 font-display text-lead font-bold text-fg-muted">
              {band} · {CEFR_LABEL[band]}
            </p>
            <p className="mx-auto mt-1 max-w-xs text-micro text-fg-subtle">
              These levels unlock once {band} lessons are added to {lang.name}.
            </p>
          </div>
        ))}
      </motion.div>

        </div>

        {/* Side rail */}
        <motion.aside variants={reduced ? staticVariants : riseIn} className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-6">
          <DailyGoalCard />
          <LeagueCard />
          <FourSkillsCard competencies={competencies} ready={graduationReady} />
        </motion.aside>
      </div>
    </motion.div>
  );
}

/* ───────────────────────────── Continue hero ───────────────────────────── */

function ContinueHero({
  langName,
  nativeName,
  rank,
  band,
  nextFloor,
  nextLabel,
  nextFocus,
  streak,
  retestDue,
  onStart,
  onSpeak,
}: {
  nextFocus?: Floor['focus'];
  langName: string;
  nativeName: string;
  rank: string;
  band?: { band: string; floors: Floor[] };
  nextFloor?: Floor;
  nextLabel?: string;
  streak: number;
  retestDue: number;
  onStart: () => void;
  onSpeak: () => void;
}) {
  const reduced = useReducedMotion();
  const done = band ? band.floors.filter((f) => f.complete).length : 0;
  const total = band?.floors.length ?? 0;
  const pct = total ? done / total : 0;
  const stageName = band ? `${band.band} · ${CEFR_LABEL[band.band as keyof typeof CEFR_LABEL]}` : '';

  return (
    <Card padded={false} className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/14 via-transparent to-mastery/8" aria-hidden />
      <div className="relative grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">{stageName}</Badge>
            <span className="text-micro font-medium text-fg-subtle">
              {nativeName} · {langName}
            </span>
            {retestDue > 0 && <Badge tone="warn">{retestDue} to re-test</Badge>}
          </div>
          <p className="mt-4 text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            {nextFloor
              ? `Up next · Lesson ${nextFloor.level}${nextFocus ? ` · ${nextFocus}` : ''}`
              : 'Stage complete'}
          </p>
          <h2 className="mt-1 font-display text-headline font-bold text-balance">
            {nextFloor ? nextLabel ?? 'Your next lesson' : `You cleared ${band?.band ?? 'this stage'}`}
          </h2>
          <p className="mt-2 max-w-md text-body text-fg-muted">
            {nextFloor
              ? 'Learn the words, hear them, then say them. Speaking is what moves your XP.'
              : 'Take the stage exam in the Library to unlock the next village and stage.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {nextFloor && (
              <Button size="lg" onClick={onStart} icon={<ArrowRightIcon size={18} />}>
                Start lesson
              </Button>
            )}
            <Button size="lg" variant="secondary" onClick={onSpeak} icon={<MicIcon size={18} />}>
              Speak with Ping
            </Button>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-label text-fg-muted">
            <span className="flex items-center gap-1.5">
              <FlameIcon size={16} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
              <span className="tnum font-semibold text-fg">{streak}</span> day streak
            </span>
            <span className="flex items-center gap-1.5">
              <SparkIcon size={15} className="text-primary" />
              {rank}
            </span>
          </div>
        </div>

        {/* Phones: a slim bar instead of the big ring. */}
        <div className="sm:hidden">
          <div className="h-2 overflow-hidden rounded-full bg-elevated">
            <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${pct * 100}%` }} />
          </div>
          <p className="tnum mt-1.5 text-micro text-fg-subtle">
            {done}/{total} lessons in {band?.band}
          </p>
        </div>

        <div className="relative mx-auto hidden place-items-center sm:mx-0 sm:grid">
          <ProgressRing value={pct} size={168} stroke={12} label={`${band?.band ?? ''} progress`} tone={pct >= 1 ? 'mastery' : 'primary'} />
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <motion.div
              animate={reduced ? undefined : { y: [0, -4, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <PingCharacterArt action="wave" size={96} reduced={!!reduced} />
            </motion.div>
          </div>
          <p className="tnum mt-2 text-center text-micro text-fg-subtle">
            {done}/{total} lessons in {band?.band}
          </p>
        </div>
      </div>
    </Card>
  );
}

/* ───────────────────────────── Four-skill record ───────────────────────────── */

function FourSkillsCard({
  competencies,
  ready,
}: {
  competencies: ReturnType<typeof competencyReport>;
  ready: boolean;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lead font-semibold">Four-skill record</h3>
          <p className="mt-0.5 text-micro text-fg-muted">What the final C2 result is built on.</p>
        </div>
        <Badge tone={ready ? 'mastery' : 'neutral'}>{ready ? 'Complete' : 'Building'}</Badge>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {competencies.map((c) => {
          const Icon = c.id === 'speaking' ? MicIcon : c.id === 'listening' ? SpeakerIcon : BrainIcon;
          return (
            <div key={c.id}>
              <div className="flex items-center justify-between gap-2 text-label">
                <span className="flex items-center gap-1.5 font-medium">
                  <Icon size={14} className={c.ready ? 'text-mastery' : 'text-primary'} />
                  {c.label}
                </span>
                <span className="tnum text-micro text-fg-subtle">
                  {c.attempts}/{C2_EVIDENCE_TARGET}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-elevated">
                <div
                  className={cn('h-full rounded-full transition-[width] duration-700', c.ready ? 'bg-mastery' : 'bg-primary')}
                  style={{ width: `${c.score}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 flex items-start gap-2 text-micro leading-relaxed text-fg-subtle">
        <ClockIcon size={14} className="mt-px shrink-0" />
        Each skill needs {C2_EVIDENCE_TARGET} clean attempts at {Math.round(C2_PASS_MARK * 100)}%+ to graduate.
      </p>
    </Card>
  );
}

/* ───────────────────────────── Units inside a stage ───────────────────────────── */

const UNIT_SIZE = 10;

/**
 * A stage is 50 lessons: five cycles through the same ten themes. Showing all
 * fifty as one winding path made a 12,000px scroll, so the stage is split into
 * those cycles. Only the unit you are in is drawn as a path; finished units
 * fold to a line, and units ahead preview their topics.
 */
function UnitList({
  tower,
  floors,
  onSelect,
}: {
  tower: ReturnType<typeof computeLessonTower>;
  floors: Floor[];
  onSelect: (floor: Floor) => void;
}) {
  const reduced = useReducedMotion();
  const units = useMemo(() => {
    const out: Floor[][] = [];
    for (let i = 0; i < floors.length; i += UNIT_SIZE) out.push(floors.slice(i, i + UNIT_SIZE));
    return out;
  }, [floors]);
  const currentIdx = useMemo(() => {
    const idx = units.findIndex((u) => u.some((f) => !f.complete));
    return idx === -1 ? units.length - 1 : idx;
  }, [units]);
  const [openState, setOpen] = useState<number | null | undefined>(undefined);
  const open = openState === undefined ? currentIdx : openState;

  return (
    <div className="flex flex-col gap-2 pt-2">
      {units.map((unit, i) => {
        const done = unit.filter((f) => f.complete).length;
        const allDone = done === unit.length;
        const locked = unit[0].locked;
        const isOpen = open === i;
        const isCurrent = i === currentIdx && !allDone;
        const topics = [...new Set(unit.map((f) => f.title.replace(/ · Cycle \d+$/, '')))];
        return (
          <div
            key={unit[0].level}
            className={cn(
              'rounded-card transition-colors',
              isOpen ? 'bg-bg/40 hairline' : 'hover:bg-elevated/40',
            )}
          >
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center gap-3 px-3 py-3 text-left"
            >
              <span
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-full text-label font-bold',
                  allDone
                    ? 'bg-mastery/15 text-mastery'
                    : isCurrent
                      ? 'bg-primary/15 text-primary ring-1 ring-primary/40'
                      : 'bg-elevated text-fg-subtle hairline',
                )}
              >
                {allDone ? <CheckIcon size={16} strokeWidth={2.5} /> : locked ? <LockIcon size={14} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-label font-semibold">Unit {i + 1}</span>
                  <span className="tnum text-micro text-fg-subtle">
                    Lessons {unit[0].level}–{unit[unit.length - 1].level} · {done}/{unit.length}
                  </span>
                  {isCurrent && <Badge tone="primary">Current</Badge>}
                </span>
                {!isOpen && (
                  <span className="mt-0.5 block truncate text-micro text-fg-muted">
                    {i === 0
                      ? topics.join(' · ')
                      : `Pass ${i + 1} through the ${topics.length} topics, with less help`}
                  </span>
                )}
              </span>
              <ArrowRightIcon
                size={16}
                className={cn('shrink-0 text-fg-subtle transition-transform duration-300', isOpen ? 'rotate-90' : 'rotate-0')}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="unit"
                  initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0.1 : 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-1 pb-4 pt-8">
                    <PathMap tower={{ ...tower, floors: unit }} onSelect={onSelect} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
