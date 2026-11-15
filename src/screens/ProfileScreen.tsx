import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RewardClaim } from '../components/RewardClaim';
import { CastGallery } from '../components/cast/CastGallery';
import { LanguageCollection } from '../components/LanguageCollection';
import { TowerScene } from '../components/TowerScene';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import {
  BuildingIcon,
  CheckIcon,
  FlameIcon,
  GameIcon,
  GraphIcon,
  SparkIcon,
  TownIcon,
} from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { duration, ease, riseIn, staggerParent, staticVariants } from '../design/motion';
import { languageByCode, skillsForLang, type SkillKind } from '../engine/content';
import { CEFR_LEVELS, masteryOf } from '../engine/mastery';
import {
  MILESTONE_EVERY,
  RECERTIFY_AFTER_DAYS,
  computeSkyline,
  computeTower,
  floorBand,
  pendingRewards,
  rankFor,
} from '../engine/tower';
import { cn } from '../lib/cn';
import { LogoMark } from '../components/ui/Logo';
import { useCefr, useLiveStreak, useStore } from '../store';

const KINDS: Array<{ key: SkillKind; label: string }> = [
  { key: 'vocab', label: 'Vocabulary' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'phonology', label: 'Pronunciation' },
  { key: 'listening', label: 'Listening' },
  { key: 'speaking', label: 'Speaking' },
];

const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'crew', label: 'Crew' },
  { id: 'tower', label: 'Tower' },
  { id: 'languages', label: 'Languages' },
] as const;
type ProfileTab = (typeof PROFILE_TABS)[number]['id'];

/** Account level: one every 200 XP, matching the level-up fanfare in the store. */
const XP_PER_LEVEL = 200;

export function ProfileScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: ProfileTab = PROFILE_TABS.some((t) => t.id === tabParam) ? (tabParam as ProfileTab) : 'overview';
  const setTab = (next: ProfileTab) =>
    setParams(next === 'overview' ? {} : { tab: next }, { replace: true });

  const skills = useStore((s) => s.skills);
  const profile = useStore((s) => s.profile);
  const streak = useLiveStreak();
  const xp = useStore((s) => s.xp);
  const achievements = useStore((s) => s.achievements);
  const attempts = useStore((s) => s.attempts);
  const claimedRewards = useStore((s) => s.claimedRewards);
  const claimReward = useStore((s) => s.claimReward);
  const startLanguage = useStore((s) => s.startLanguage);

  const passedTests = useStore((s) => s.passedTests);
  const skyline = useMemo(() => computeSkyline(skills, passedTests), [skills, passedTests]);
  const current = useMemo(
    () => computeTower(profile.targetLang, skills, passedTests),
    [profile.targetLang, skills, passedTests],
  );
  const rewards = useMemo(
    () => pendingRewards(skyline, claimedRewards, (l) => languageByCode(l).name),
    [skyline, claimedRewards],
  );

  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const intoLevel = xp % XP_PER_LEVEL;
  const rank = rankFor(current.built, current.height);
  const nextFloor = current.floors.find((floor) => !floor.complete);
  const topBand = current.floors.length
    ? floorBand(current.floors[current.floors.length - 1])
    : 'A1';
  const nextMilestone = current.floors.find(
    (floor) => floor.level > current.built && floor.isMilestone,
  )?.level ?? current.height;
  const milestoneProgress = current.toppedOut
    ? 1
    : Math.min(1, current.built / Math.max(nextMilestone, 1));

  const totalFloors = skyline.reduce((sum, t) => sum + t.built, 0);
  const retestDue = skyline.reduce((sum, t) => sum + t.retestDue, 0);
  const unlocked = achievements.filter((a) => a.unlocked).length;
  // The language you are on counts even before its first floor is built.
  const languagesCount = new Set([...skyline.map((t) => t.lang), profile.targetLang]).size;

  const cefr = useCefr();
  const totalAttempts = attempts.length;
  const accuracy = totalAttempts ? attempts.filter((a) => a.correct).length / totalAttempts : 0;

  /** Mean mastery per skill kind — the axes of the radar, absorbed from the old Progress screen. */
  const currentLangSkills = useMemo(() => skillsForLang(profile.targetLang), [profile.targetLang]);
  const byKind = useMemo(() => {
    return KINDS.map(({ key, label }) => {
      const group = currentLangSkills.filter((s) => s.kind === key);
      if (!group.length) return { key, label, value: 0, count: 0 };
      const total = group.reduce((sum, s) => {
        const st = skills[s.id];
        return sum + (st ? masteryOf(st) : 0);
      }, 0);
      return { key, label, value: total / group.length, count: group.length };
    }).filter((k) => k.count > 0);
  }, [currentLangSkills, skills]);

  /** Last 14 days of activity — absorbed from the old Progress screen. */
  const activity = useMemo(() => {
    const days: Array<{ day: string; count: number; correct: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const rows = attempts.filter((a) => new Date(a.at).toDateString() === key);
      days.push({
        day: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        count: rows.length,
        correct: rows.filter((r) => r.correct).length,
      });
    }
    return days;
  }, [attempts]);
  const maxDay = Math.max(1, ...activity.map((d) => d.count));

  const visit = (lang: string) => {
    startLanguage(lang);
    navigate('/app/build');
  };

  return (
    <motion.div
      variants={staggerParent(7)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      {rewards.length > 0 && (
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <RewardClaim rewards={rewards} onClaim={(r) => claimReward(r.id, r.gems)} />
        </motion.div>
      )}

      {/* ── Player banner ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card className="relative overflow-hidden bg-gradient-to-br from-primary/16 via-transparent to-transparent">
          {/* Phones: avatar and streak share the top row, details go full width below. */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
            {/* Avatar + level ring */}
            <div className="relative shrink-0">
              <div
                className="grid h-24 w-24 place-items-center rounded-2xl font-display text-headline font-bold text-on-primary"
                style={{
                  background:
                    'linear-gradient(135deg, rgb(var(--primary)), rgb(var(--warn)))',
                }}
              >
                {(profile.name || 'You').slice(0, 1).toUpperCase()}
              </div>
              <span className="absolute -bottom-2 -right-2 rounded-pill bg-elevated px-2.5 py-1 text-micro font-bold hairline">
                LV <span className="tnum">{level}</span>
              </span>
            </div>

            <div className="order-3 min-w-0 basis-full sm:order-none sm:basis-0 sm:flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="primary" icon={<SparkIcon size={13} />}>
                  {rank}
                </Badge>
                <Badge tone="info" icon={<GraphIcon size={13} />}>
                  {cefr.level} · live estimate
                </Badge>
                {profile.entryLevel && (
                  <Badge tone={profile.placementStatus === 'passed' ? 'mastery' : 'warn'}>
                    {profile.placementStatus === 'passed' ? `${profile.entryLevel} entry verified` : `Started at ${profile.entryLevel}`}
                  </Badge>
                )}
                {current.toppedOut && <Badge tone="mastery">Topped out</Badge>}
                {retestDue > 0 && <Badge tone="warn">{retestDue} floors need re-testing</Badge>}
              </div>

              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="text-headline">{profile.name || 'Builder'}</h2>
              </div>
              <p className="mt-0.5 text-label text-fg-muted">
                Building {languageByCode(profile.targetLang).name} · floor{' '}
                <span className="tnum">{current.built}</span> of{' '}
                <span className="tnum">{current.height}</span>
              </p>

              {/* XP bar to next account level */}
              <div className="mt-3.5 max-w-sm">
                <div className="mb-1 flex justify-between text-micro text-fg-muted">
                  <span>Level {level}</span>
                  <span className="tnum">
                    {intoLevel} / {XP_PER_LEVEL} XP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={reduced ? false : { width: 0 }}
                    animate={{ width: `${(intoLevel / XP_PER_LEVEL) * 100}%` }}
                    transition={
                      reduced ? { duration: 0 } : { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
                    }
                  />
                </div>
              </div>
            </div>

            {/* Student ID card — the identity classrooms will use */}
            <StudentIdCard
              name={profile.name || 'Builder'}
              studentId={profile.studentId}
              studentClass={profile.studentClass}
              nativeLang={languageByCode(profile.nativeLang).name}
              targetLang={languageByCode(profile.targetLang).name}
              level={cefr.level}
            />
          </div>
        </Card>
      </motion.div>

      {/* ── Stat tiles ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card padded={false} className="grid grid-cols-3 divide-line sm:grid-cols-5 sm:divide-x">
          <Stat icon={<SparkIcon size={15} className="text-primary" />} label="Total XP" value={xp.toLocaleString()} />
          <Stat icon={<CheckIcon size={15} className="text-mastery" />} label="Accuracy" value={`${Math.round(accuracy * 100)}%`} hint={`${totalAttempts} attempts`} />
          <Stat icon={<BuildingIcon size={15} className="text-mastery" />} label="Floors" value={`${totalFloors}`} />
          <Stat icon={<TownIcon size={15} className="text-info" />} label="Languages" value={`${languagesCount}`} />
          <Stat icon={<FlameIcon size={15} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />} label="Day streak" value={`${streak}`} />
        </Card>
      </motion.div>

      {/* ── Sections as tabs, so the profile stays one screen tall ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex gap-1 overflow-x-auto rounded-pill bg-surface p-1 hairline [scrollbar-width:none]"
        >
          {PROFILE_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cn(
                  'relative flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-pill px-3 py-2 text-label font-semibold transition-colors',
                  active ? 'text-on-primary' : 'text-fg-muted hover:text-fg',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="profile-tab"
                    className="absolute inset-0 rounded-pill bg-primary shadow-e1"
                    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
          className="flex flex-col gap-5"
        >
          {tab === 'overview' && (
            <>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Skill radar" subtitle="Mean mastery across each kind of skill." />
          <div className="grid items-center gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          {byKind.length >= 3 ? (
            <Radar data={byKind} />
          ) : (
            <p className="py-8 text-center text-label text-fg-muted">
              Practise a few more skill types to fill out the radar.
            </p>
          )}
          {/* Table alternative — a chart alone is not screen-reader friendly. */}
          <table className="w-full text-label">
            <caption className="sr-only">Mastery by skill kind</caption>
            <tbody>
              {byKind.map((k) => (
                <tr key={k.key} className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-normal text-fg-muted">
                    {k.label}
                  </th>
                  <td className="tnum py-2 text-right font-medium">{Math.round(k.value * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="CEFR coverage" subtitle="How much of each band you hold." />
          <div className="flex flex-col gap-3">
            {CEFR_LEVELS.map((lvl) => {
              const value = cefr.perLevel[lvl] ?? 0;
              const held = value >= 0.75;
              return (
                <div key={lvl} className="flex items-center gap-3">
                  <span className="w-7 font-display text-label font-semibold">{lvl}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                    <motion.div
                      className={held ? 'h-full rounded-full bg-mastery' : 'h-full rounded-full bg-primary'}
                      initial={{ width: 0 }}
                      animate={{ width: `${value * 100}%` }}
                      transition={reduced ? { duration: 0 } : { duration: duration.deliberate, ease: ease.out }}
                    />
                  </div>
                  <span className="tnum w-10 text-right text-micro text-fg-muted">
                    {Math.round(value * 100)}%
                  </span>
                  {held && <Badge tone="mastery">Held</Badge>}
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-label text-fg-muted">
            {cefr.progressToNext > 0.8
              ? `Close to a verifiable ${cefr.level} assessment.`
              : `Keep going — the next band unlocks once you hold ${cefr.level} steadily.`}
          </p>
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
      <div className="flex">
        <Card className="flex w-full flex-col">
          <CardHeader title="Last 14 days" subtitle="Attempts per day, correct portion highlighted." />
          <div className="relative flex min-h-[110px] flex-1 items-end gap-1.5">
            {activity.every((d) => d.count === 0) && (
              <p className="absolute inset-x-0 top-6 text-center text-label text-fg-muted">
                No practice yet. Your first session lights up a bar here.
              </p>
            )}
            {activity.map((d, i) => {
              const totalPct = maxDay ? (d.count / maxDay) * 100 : 0;
              const correctPct = d.count ? (d.correct / d.count) * 100 : 0;
              return (
                <div key={i} className="flex h-full flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="relative w-full overflow-hidden rounded-t-md bg-elevated"
                      style={{ height: `${totalPct}%` }}
                      title={`${d.count} attempts, ${d.correct} correct`}
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-t-md bg-primary"
                        style={{ height: `${correctPct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-micro text-fg-subtle">{d.day}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
      <div>
        <Card>
          <CardHeader
            title="Achievements"
            subtitle={`${unlocked} of ${achievements.length} unlocked`}
          />
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {achievements.map((a) => (
              <li
                key={a.id}
                className={cn(
                  'flex items-center gap-3 rounded-card px-3.5 py-3',
                  a.unlocked
                    ? 'border border-mastery/40 bg-mastery/8'
                    : 'bg-elevated hairline opacity-70',
                )}
              >
                <span
                  className={cn(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-full',
                    a.unlocked ? 'bg-mastery/20 text-mastery' : 'bg-bg text-fg-subtle',
                  )}
                >
                  {a.unlocked ? <CheckIcon size={17} /> : <SparkIcon size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-label font-medium">{a.title}</p>
                  <p className="text-micro text-fg-subtle">{a.desc}</p>
                  {!a.unlocked && (
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-bg">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, (a.current / a.target) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
                <span className="tnum shrink-0 text-micro text-fg-subtle">
                  {Math.min(a.current, a.target)}/{a.target}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      </div>
            </>
          )}
          {tab === 'crew' && (
      <div>
        <CastGallery />
      </div>
          )}
          {tab === 'tower' && (
            <>
      <div>
        <Card padded={false} className="relative overflow-hidden lg:grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr]">
          {!reduced && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary"
              animate={{ opacity: [0.25, 0.9, 0.25] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 lg:col-start-2 lg:row-start-1 lg:pt-7">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone={current.toppedOut ? 'mastery' : 'primary'} icon={<BuildingIcon size={13} />}>
                  {current.toppedOut ? 'Summit secured' : 'Construction active'}
                </Badge>
                {current.anchor > 0 && <Badge tone="info">Anchor {current.anchor}</Badge>}
                {current.retestDue > 0 && <Badge tone="warn">{current.retestDue} review{current.retestDue === 1 ? '' : 's'} due</Badge>}
              </div>
              <h3 className="text-title">
                Your {languageByCode(profile.targetLang).name} tower
              </h3>
              <p className="mt-1 max-w-md text-label text-fg-muted">
                Six CEFR bands, four floors each: reading, listening, writing, and speaking.
                A milestone every {MILESTONE_EVERY} floors pays out, and certified floors
                above your anchor may return for review after {RECERTIFY_AFTER_DAYS} days.
              </p>
            </div>
            <ProgressRing
              value={current.height ? current.built / current.height : 0}
              size={58}
              stroke={5}
              label="Tower"
              tone={current.toppedOut ? 'mastery' : 'primary'}
            />
          </div>

          <div className="grid place-items-center px-4 pb-4 pt-2 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:border-r lg:border-line lg:py-4">
            <div className="w-full max-w-[300px] lg:max-w-[250px]">
              <TowerScene tower={current} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 px-5 pb-4 lg:col-start-2 lg:self-start lg:pt-4">
            <TowerMetric label="Certified" value={`${current.built}/${current.height}`} />
            <TowerMetric label="Mastery" value={`${Math.round(current.overall * 100)}%`} />
            <TowerMetric
              label="Next gate"
              value={current.toppedOut ? topBand : `${nextFloor?.level ?? current.height}`}
            />
          </div>

          <div className="px-5 pb-4 lg:col-start-2">
            <div className="flex items-center justify-between gap-3 text-micro">
              <span className="font-medium text-fg">Next milestone</span>
              <span className="tnum text-fg-muted">{current.toppedOut ? 'All floors certified' : `Floor ${nextMilestone}`}</span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated"
              role="progressbar"
              aria-label="Progress to next tower milestone"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(milestoneProgress * 100)}
            >
              <motion.div
                className={cn('h-full rounded-full', current.toppedOut ? 'bg-mastery' : 'bg-primary')}
                initial={reduced ? false : { width: 0 }}
                animate={{ width: `${Math.max(2, milestoneProgress * 100)}%` }}
                transition={{ duration: reduced ? 0 : 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4 lg:col-start-2 lg:self-start lg:border-t-0 lg:pb-7">
            <Button size="sm" onClick={() => navigate('/app/build')} icon={<BuildingIcon size={15} />}>
              Open full tower
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/app/play')}
              icon={<GameIcon size={15} />}
            >
              {current.toppedOut ? 'Keep it sharp' : 'Raise next floor'}
            </Button>
          </div>
        </Card>
      </div>
      {retestDue > 0 && (
        <div>
          <Card className="border-warn/30">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-warn/15 text-warn">
                <FlameIcon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body font-medium">
                  <span className="tnum">{retestDue}</span> floor
                  {retestDue === 1 ? '' : 's'} need re-testing
                </p>
                <p className="mt-1 text-label text-fg-muted">
                  Certification lapses after {RECERTIFY_AFTER_DAYS} days, or sooner if recall
                  drifts. Re-testing is a normal practice round — nothing is ever demolished.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  onClick={() => navigate('/app/play')}
                  icon={<GameIcon size={16} />}
                >
                  Start re-test
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
            </>
          )}
          {tab === 'languages' && (
      <div>
        <Card>
          <LanguageCollection
            skills={skills}
            passedTests={passedTests}
            activeLang={profile.targetLang}
            onSelect={visit}
          />
        </Card>
      </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0 px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="truncate text-micro text-fg-subtle">{label}</p>
      </div>
      <p className="tnum mt-1 font-display text-title font-semibold">{value}</p>
      {hint && <p className="truncate text-micro text-fg-muted">{hint}</p>}
    </div>
  );
}

function TowerMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-elevated px-3 py-2.5 text-center hairline">
      <p className="tnum font-display text-body font-semibold text-fg">{value}</p>
      <p className="mt-0.5 text-micro text-fg-subtle">{label}</p>
    </div>
  );
}

/** Radar/spider chart. Grid rings are low-contrast so the data polygon reads first. */
function Radar({ data }: { data: Array<{ label: string; value: number }> }) {
  const reduced = useReducedMotion();
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 46;
  const n = data.length;

  const pointAt = (i: number, r: number) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
  };

  const polygon = data
    .map((d, i) => pointAt(i, radius * Math.max(0.04, d.value)).join(','))
    .join(' ');

  return (
    <div className="grid place-items-center">
      <svg viewBox={`-34 0 ${size + 68} ${size}`} className="h-auto w-full max-w-[320px]" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon
            key={ring}
            points={data.map((_, i) => pointAt(i, radius * ring).join(',')).join(' ')}
            fill="none"
            stroke="rgb(var(--line))"
            strokeWidth={1}
          />
        ))}
        {data.map((_, i) => {
          const [x, y] = pointAt(i, radius);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgb(var(--line))" strokeWidth={1} />;
        })}

        <motion.polygon
          points={polygon}
          fill="rgb(var(--primary) / 0.22)"
          stroke="rgb(var(--primary))"
          strokeWidth={2}
          initial={reduced ? false : { opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: duration.deliberate, ease: ease.out }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />

        {data.map((d, i) => {
          const [x, y] = pointAt(i, radius * Math.max(0.04, d.value));
          return <circle key={i} cx={x} cy={y} r={3.5} fill="rgb(var(--primary))" />;
        })}

        {data.map((d, i) => {
          const [x, y] = pointAt(i, radius + 22);
          return (
            <text
              key={d.label}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-current text-fg-muted"
              style={{ fontSize: 13, fontWeight: 500 }}
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function StudentIdCard({
  name,
  studentId,
  studentClass,
  nativeLang,
  targetLang,
  level,
}: {
  name: string;
  studentId?: string;
  studentClass?: string;
  nativeLang: string;
  targetLang: string;
  level: string;
}) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-panel p-4 text-on-primary shadow-e2 sm:w-[280px] sm:shrink-0"
      style={{ background: 'linear-gradient(135deg, rgb(var(--primary)), rgb(var(--primary-hover)) 55%, rgb(var(--warn)))' }}
      aria-label="Student ID card"
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" aria-hidden />
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-micro font-bold uppercase tracking-widest opacity-90">
          <LogoMark size={18} /> SpeakUp
        </span>
        <span className="text-micro font-semibold uppercase tracking-widest opacity-80">Student</span>
      </div>
      <p className="mt-4 truncate font-display text-lead font-bold">{name}</p>
      <p className="tnum font-mono text-label font-semibold tracking-wider">{studentId ?? 'SU-—'}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-micro">
        <div className="min-w-0">
          <dt className="opacity-75">Learning</dt>
          <dd className="truncate font-semibold">{targetLang}</dd>
        </div>
        <div className="min-w-0">
          <dt className="opacity-75">Level</dt>
          <dd className="font-semibold">{level}</dd>
        </div>
        <div className="min-w-0">
          <dt className="opacity-75">{studentClass ? 'Class' : 'Speaks'}</dt>
          <dd className="truncate font-semibold">{studentClass || nativeLang}</dd>
        </div>
      </dl>
    </div>
  );
}
