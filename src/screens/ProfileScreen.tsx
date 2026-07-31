import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RewardClaim } from '../components/RewardClaim';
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
  pendingRewards,
  rankFor,
} from '../engine/tower';
import { cn } from '../lib/cn';
import { useCefr, useStore } from '../store';

const KINDS: Array<{ key: SkillKind; label: string }> = [
  { key: 'vocab', label: 'Vocabulary' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'phonology', label: 'Pronunciation' },
  { key: 'listening', label: 'Listening' },
  { key: 'speaking', label: 'Speaking' },
];

/** Account level: one every 200 XP, matching the level-up fanfare in the store. */
const XP_PER_LEVEL = 200;

export function ProfileScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const skills = useStore((s) => s.skills);
  const profile = useStore((s) => s.profile);
  const streak = useStore((s) => s.streak);
  const xp = useStore((s) => s.xp);
  const gems = useStore((s) => s.gems);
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

  const totalFloors = skyline.reduce((sum, t) => sum + t.built, 0);
  const retestDue = skyline.reduce((sum, t) => sum + t.retestDue, 0);
  const unlocked = achievements.filter((a) => a.unlocked).length;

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
          <div className="flex flex-wrap items-center gap-6">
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

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="primary" icon={<SparkIcon size={13} />}>
                  {rank}
                </Badge>
                <Badge tone="info" icon={<GraphIcon size={13} />}>
                  {cefr.level} · live estimate
                </Badge>
                {current.toppedOut && <Badge tone="mastery">Topped out</Badge>}
                {retestDue > 0 && <Badge tone="warn">{retestDue} floors need re-testing</Badge>}
              </div>

              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="text-headline">{profile.name || 'Builder'}</h2>
                {profile.studentId && (
                  <span className="tnum font-mono text-micro text-fg-subtle">
                    ID {profile.studentId}
                  </span>
                )}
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

            {/* Streak */}
            <div className="flex shrink-0 flex-col items-center gap-1 rounded-panel bg-elevated px-5 py-4 hairline">
              <FlameIcon size={26} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
              <span className="tnum font-display text-headline leading-none">{streak}</span>
              <span className="text-micro text-fg-subtle">day streak</span>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* ── Stat tiles ── */}
      <motion.div
        variants={reduced ? staticVariants : riseIn}
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
      >
        <Stat icon={<SparkIcon size={16} className="text-primary" />} label="Total XP" value={xp.toLocaleString()} />
        <Stat icon={<CheckIcon size={16} className="text-mastery" />} label="Accuracy" value={`${Math.round(accuracy * 100)}%`} hint={`${totalAttempts} attempts`} />
        <Stat icon={<BuildingIcon size={16} className="text-mastery" />} label="Floors built" value={`${totalFloors}`} />
        <Stat icon={<TownIcon size={16} className="text-info" />} label="Languages" value={`${skyline.length}`} />
        <Stat icon={<CheckIcon size={16} className="text-warn" />} label="Gems" value={gems.toLocaleString()} />
      </motion.div>

      {/* ── Fluency & mastery — absorbed from the old Progress screen ── */}
      <motion.div variants={reduced ? staticVariants : riseIn} className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Skill radar" subtitle="Mean mastery across each kind of skill." />
          {byKind.length >= 3 ? (
            <Radar data={byKind} />
          ) : (
            <p className="py-8 text-center text-label text-fg-muted">
              Practise a few more skill types to fill out the radar.
            </p>
          )}
          {/* Table alternative — a chart alone is not screen-reader friendly. */}
          <table className="mt-4 w-full text-label">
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
      </motion.div>

      {/* ── Current tower ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card padded={false} className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0">
            <div>
              <h3 className="text-title">
                Your {languageByCode(profile.targetLang).name} tower
              </h3>
              <p className="mt-1 max-w-md text-label text-fg-muted">
                One floor per level. A milestone every {MILESTONE_EVERY} floors pays out, and a
                certified floor must be re-tested every {RECERTIFY_AFTER_DAYS} days to stay
                certified.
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

          <div className="grid place-items-center px-4 pb-4 pt-2">
            <div className="w-full max-w-[320px]">
              <TowerScene tower={current} />
            </div>
          </div>
        </Card>
      </motion.div>

      {/* ── Re-test ── */}
      {retestDue > 0 && (
        <motion.div variants={reduced ? staticVariants : riseIn}>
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
        </motion.div>
      )}

      {/* ── Collection ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <LanguageCollection
            skills={skills}
            passedTests={passedTests}
            activeLang={profile.targetLang}
            onSelect={visit}
          />
        </Card>
      </motion.div>

      {/* ── Activity ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="Last 14 days" subtitle="Attempts per day, correct portion highlighted." />
          <div className="flex items-end gap-1.5" style={{ height: 110 }}>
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
      </motion.div>

      {/* ── Achievements ── */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader
            title="Achievements"
            subtitle={`${unlocked} of ${achievements.length} unlocked`}
          />
          <ul className="grid gap-2 sm:grid-cols-2">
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
                  <p className="truncate text-label font-medium">{a.title}</p>
                  <p className="truncate text-micro text-fg-subtle">{a.desc}</p>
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
      </motion.div>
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
    <Card>
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="text-micro text-fg-subtle">{label}</p>
      </div>
      <p className="tnum mt-1.5 font-display text-headline">{value}</p>
      {hint && <p className="mt-0.5 text-micro text-fg-muted">{hint}</p>}
    </Card>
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
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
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
              style={{ fontSize: 10.5 }}
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
