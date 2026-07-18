import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { FlameIcon, SparkIcon } from '../components/ui/Icons';
import { duration, ease, riseIn, staggerParent, staticVariants } from '../design/motion';
import { languageByCode, skillsForLang, type SkillKind } from '../engine/content';
import { CEFR_LEVELS, masteryOf } from '../engine/mastery';
import { useCefr, useStore } from '../store';

const KINDS: Array<{ key: SkillKind; label: string }> = [
  { key: 'vocab', label: 'Vocabulary' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'phonology', label: 'Pronunciation' },
  { key: 'listening', label: 'Listening' },
  { key: 'speaking', label: 'Speaking' },
];

export function ProgressScreen() {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const skillStates = useStore((s) => s.skills);
  const cefr = useCefr();
  const attempts = useStore((s) => s.attempts);
  const streak = useStore((s) => s.streak);
  const xp = useStore((s) => s.xp);
  const reset = useStore((s) => s.reset);
  const lang = languageByCode(targetLang);

  const skills = useMemo(() => skillsForLang(targetLang), [targetLang]);

  /** Mean mastery per skill kind — the axes of the radar. */
  const byKind = useMemo(() => {
    return KINDS.map(({ key, label }) => {
      const group = skills.filter((s) => s.kind === key);
      if (!group.length) return { key, label, value: 0, count: 0 };
      const total = group.reduce((sum, s) => {
        const st = skillStates[s.id];
        return sum + (st ? masteryOf(st) : 0);
      }, 0);
      return { key, label, value: total / group.length, count: group.length };
    }).filter((k) => k.count > 0);
  }, [skills, skillStates]);

  /** Last 14 days of attempt counts — the activity strip. */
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
  const totalAttempts = attempts.length;
  const accuracy = totalAttempts ? attempts.filter((a) => a.correct).length / totalAttempts : 0;

  return (
    <motion.div variants={staggerParent(5)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Level estimate" value={cefr.level} hint={`${Math.round(cefr.progressToNext * 100)}% to next`} />
        <StatCard label="Total XP" value={xp.toLocaleString()} hint="Across all sessions" icon={<SparkIcon size={16} className="text-primary" />} />
        <StatCard label="Streak" value={`${streak}`} hint={streak === 1 ? 'day' : 'days'} icon={<FlameIcon size={16} className="text-warn" />} />
        <StatCard label="Accuracy" value={`${Math.round(accuracy * 100)}%`} hint={`${totalAttempts} attempts logged`} />
      </motion.div>

      <div className="grid gap-5 lg:grid-cols-2">
        <motion.div variants={reduced ? staticVariants : riseIn}>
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
                    <td className="tnum py-2 text-right font-medium">
                      {Math.round(k.value * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </motion.div>

        <motion.div variants={reduced ? staticVariants : riseIn}>
          <Card>
            <CardHeader title="CEFR coverage" subtitle="How much of each band you hold." />
            <div className="flex flex-col gap-3">
              {CEFR_LEVELS.map((level) => {
                const value = cefr.perLevel[level] ?? 0;
                const held = value >= 0.75;
                return (
                  <div key={level} className="flex items-center gap-3">
                    <span className="w-7 font-display text-label font-semibold">{level}</span>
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
          </Card>
        </motion.div>
      </div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="Last 14 days" subtitle="Attempts per day, correct portion highlighted." />
          {/*
            Percentage heights need a definite parent height and consistent
            units — animating from the number 0 to a "%" string never resolves,
            which renders an empty chart. Both ends are percentages here, and
            the correct-portion bar is positioned inside its own bar.
          */}
          <div className="flex items-end gap-1.5" style={{ height: 128 }}>
            {activity.map((d, i) => {
              const totalPct = maxDay ? (d.count / maxDay) * 100 : 0;
              const correctPct = d.count ? (d.correct / d.count) * 100 : 0;
              return (
                <div key={i} className="flex h-full flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full flex-1 items-end">
                    <motion.div
                      className="relative w-full overflow-hidden rounded-t-md bg-elevated"
                      initial={{ height: '0%' }}
                      animate={{ height: `${totalPct}%` }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { duration: duration.slow, ease: ease.out, delay: i * 0.02 }
                      }
                      title={`${d.count} attempts, ${d.correct} correct`}
                    >
                      <motion.div
                        className="absolute inset-x-0 bottom-0 rounded-t-md bg-primary"
                        initial={{ height: '0%' }}
                        animate={{ height: `${correctPct}%` }}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : { duration: duration.slow, ease: ease.out, delay: 0.1 + i * 0.02 }
                        }
                      />
                    </motion.div>
                  </div>
                  <span className="text-micro text-fg-subtle">{d.day}</span>
                </div>
              );
            })}
          </div>
          {totalAttempts === 0 && (
            <p className="mt-4 text-center text-label text-fg-muted">
              No attempts logged yet — play a round and this fills in.
            </p>
          )}
        </Card>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader
            title="Fluency portfolio"
            subtitle={`CEFR-aligned certification for ${lang.name}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-elevated p-4 hairline">
            <div className="min-w-0">
              <p className="text-body font-medium">
                {cefr.progressToNext > 0.8
                  ? `You are close to a verifiable ${cefr.level} assessment.`
                  : `Keep going — assessments unlock once you hold ${cefr.level} steadily.`}
              </p>
              <p className="mt-1 text-label text-fg-muted">
                Proctored speaking and writing, shareable with employers and schools.
              </p>
            </div>
            <Button variant="secondary" disabled>
              Not yet available
            </Button>
          </div>
        </Card>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="Reset" subtitle="Clears all local progress on this device." />
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Reset all SpeakUp progress on this device? This cannot be undone.')) {
                reset();
              }
            }}
          >
            Reset progress
          </Button>
        </Card>
      </motion.div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="text-micro text-fg-subtle">{label}</p>
      </div>
      <p className="tnum mt-1.5 font-display text-headline">{value}</p>
      <p className="mt-0.5 text-micro text-fg-muted">{hint}</p>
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
