import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { playLevelUp } from '../lib/audio';
import { CastCharacter, CastHost } from './cast/Cast';
import { Confetti } from './ui/Confetti';
import { GemIcon } from './ui/Icons';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/cn';
import { dayKey, useLiveStreak, useStore, xpGoalFor } from '../store';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { CheckIcon, FlameIcon, MicIcon, SparkIcon } from './ui/Icons';

/*
  Duolingo-style daily loop, adapted to SpeakUp's one rule: XP only comes from
  speaking. So the daily goal is a speaking goal, the week strip shows which
  days you practised at all, and the league ranks spoken XP.
*/

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Local midnight of the Monday that starts the week containing `ts`. */
function weekStart(ts: number): Date {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return d;
}

function weekDays(ts: number): string[] {
  const start = weekStart(ts);
  return WEEKDAYS.map((_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return dayKey(d.getTime());
  });
}

export function DailyGoalAndLeague() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]"
    >
      <DailyGoalCard />
      <LeagueCard />
    </motion.div>
  );
}

/* ───────────────────────────── Daily goal ───────────────────────────── */

export function DailyGoalCard() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const streak = useLiveStreak();
  const dailyGoalMin = useStore((s) => s.profile.dailyGoalMin);
  const xpByDay = useStore((s) => s.xpByDay);
  const practiceDays = useStore((s) => s.practiceDays);
  const hasFreeze = useStore((s) => s.inventory.includes('streak_freeze'));

  const now = Date.now();
  const today = dayKey(now);
  const goal = xpGoalFor(dailyGoalMin);
  const todayXp = xpByDay[today] ?? 0;
  const pct = Math.min(1, todayXp / goal);
  const done = pct >= 1;
  const days = weekDays(now);
  const practiced = new Set(practiceDays);

  const R = 34;
  const C = 2 * Math.PI * R;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge tone={done ? 'mastery' : 'primary'} icon={<SparkIcon size={13} />}>
            Daily goal
          </Badge>
          <h3 className="mt-2 text-title">{done ? 'Goal reached today' : 'Today’s speaking goal'}</h3>
          <p className="mt-1 text-label text-fg-muted">
            {done
              ? 'Your streak is safe. Anything extra is a bonus.'
              : `${goal - todayXp} XP to go. Each spoken answer earns up to 10 XP.`}
          </p>
        </div>

        <div className="relative grid h-[84px] w-[84px] shrink-0 place-items-center" aria-label={`${todayXp} of ${goal} XP today`}>
          <svg width="84" height="84" viewBox="0 0 84 84" className="-rotate-90">
            <circle cx="42" cy="42" r={R} fill="none" strokeWidth="8" className="stroke-elevated" />
            <motion.circle
              cx="42"
              cy="42"
              r={R}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              className={done ? 'stroke-mastery' : 'stroke-primary'}
              strokeDasharray={C}
              initial={reduced ? false : { strokeDashoffset: C }}
              animate={{ strokeDashoffset: C * (1 - pct) }}
              transition={reduced ? { duration: 0 } : { duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute text-center">
            {done ? (
              <CheckIcon size={22} className="mx-auto text-mastery" />
            ) : (
              <>
                <p className="tnum text-label font-semibold leading-none">{todayXp}</p>
                <p className="tnum text-micro text-fg-subtle">/ {goal} XP</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Week strip */}
      <div className="mt-5 border-t border-line/80 pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-label font-medium">
            <FlameIcon size={15} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
            <span className="tnum">{streak}</span> day streak
          </span>
          {hasFreeze && <span className="text-micro text-fg-subtle">Streak freeze ready</span>}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d, i) => {
            const isToday = d === today;
            const future = d > today;
            const hit = practiced.has(d);
            return (
              <div key={d} className="flex flex-col items-center gap-1">
                <span className={cn('text-micro', isToday ? 'font-semibold text-fg' : 'text-fg-subtle')}>
                  {WEEKDAYS[i]}
                </span>
                <span
                  className={cn(
                    'grid h-8 w-8 place-items-center rounded-full',
                    hit ? 'bg-warn/15 text-warn' : future ? 'bg-elevated/40 text-fg-subtle/50' : 'bg-elevated text-fg-subtle',
                    isToday && 'ring-2 ring-primary/50',
                  )}
                >
                  {hit ? <FlameIcon size={15} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        {done ? (
          <DailyChest />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={() => navigate('/app/call')} icon={<MicIcon size={16} />}>
              Start speaking
            </Button>
            <span className="flex items-center gap-1.5 text-micro text-fg-subtle">
              <ChestArt size={22} open={false} /> Hit the goal to unlock today&apos;s chest
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}

/* ───────────────────────────── Daily chest ───────────────────────────── */

function DailyChest() {
  const reduced = useReducedMotion();
  const chestDay = useStore((s) => s.chestDay);
  const openChest = useStore((s) => s.openChest);
  const today = dayKey(Date.now());
  const opened = chestDay === today;
  const [won, setWon] = useState<number | null>(null);
  const [burst, setBurst] = useState(false);
  const [opening, setOpening] = useState(false);

  const onOpen = () => {
    if (opened || opening) return;
    setOpening(true);
    // Shake first, then pop the lid: anticipation is half the fun.
    window.setTimeout(
      () => {
        const gems = openChest();
        setWon(gems);
        setBurst(true);
        setOpening(false);
        playLevelUp();
      },
      reduced ? 0 : 700,
    );
  };

  return (
    <div className="relative flex items-center gap-4 rounded-card border border-warn/30 bg-warn/8 px-4 py-3">
      <Confetti active={burst} onComplete={() => setBurst(false)} />
      <motion.button
        type="button"
        onClick={onOpen}
        disabled={opened && won === null}
        aria-label={opened ? 'Chest already opened today' : 'Open your daily chest'}
        className="relative shrink-0 cursor-pointer disabled:cursor-default"
        animate={
          reduced
            ? undefined
            : opening
              ? { rotate: [0, -12, 12, -10, 10, -6, 6, 0], scale: [1, 1.08, 1.08, 1.12, 1.12, 1.15, 1.15, 1] }
              : !opened
                ? { y: [0, -5, 0], rotate: [0, -3, 3, 0] }
                : undefined
        }
        transition={opening ? { duration: 0.7 } : { duration: 1.6, repeat: Infinity, repeatDelay: 0.6 }}
        whileHover={reduced || opened ? undefined : { scale: 1.1 }}
      >
        <ChestArt size={58} open={opened || won !== null} />
        <AnimatePresence>
          {won !== null && (
            <motion.span
              style={{ x: '-50%' }}
              className="absolute -top-3 left-1/2 flex items-center gap-1 whitespace-nowrap rounded-pill bg-surface px-2 py-0.5 text-label font-bold text-info shadow-e2"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.4 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: -18, scale: [0.4, 1.3, 1] }}
              transition={{ type: 'spring', stiffness: 400, damping: 12 }}
            >
              <GemIcon size={14} />+{won}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
      <div className="min-w-0">
        <p className="text-label font-semibold">
          {won !== null ? (won >= 60 ? 'Jackpot!' : 'Chest opened!') : opened ? 'Chest claimed today' : 'Your daily chest is ready'}
        </p>
        <p className="text-micro text-fg-muted">
          {won !== null
            ? `${won} gems added to your wallet. A new chest waits tomorrow.`
            : opened
              ? 'Come back tomorrow, hit your goal, open another.'
              : 'Tap it. Could be a few gems, could be the jackpot.'}
        </p>
      </div>
    </div>
  );
}

function ChestArt({ size, open }: { size: number; open: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      {open && <ellipse cx="32" cy="30" rx="18" ry="6" fill="#FDE68A" opacity="0.9" />}
      <rect x="8" y="30" width="48" height="26" rx="5" fill="#B7642A" />
      <rect x="8" y="30" width="48" height="6" fill="#8E4A1C" />
      <rect x="28" y="30" width="8" height="26" fill="#F59E0B" />
      <rect x="26" y="38" width="12" height="9" rx="2" fill="#FCD34D" stroke="#B45309" />
      {open ? (
        <path d="M8 30 L14 12 Q32 6 50 12 L56 30 Z" fill="#C97434" stroke="#8E4A1C" strokeWidth="2" transform="translate(0 -6) rotate(-8 32 24)" />
      ) : (
        <path d="M8 30 Q8 14 32 14 Q56 14 56 30 Z" fill="#C97434" stroke="#8E4A1C" strokeWidth="2" />
      )}
      {!open && <rect x="28" y="14" width="8" height="16" fill="#F59E0B" />}
    </svg>
  );
}

/* ───────────────────────────── League ───────────────────────────── */

const RIVALS = [
  'Lena', 'Mateo', 'Aiko', 'Priya', 'Jonas', 'Chloé', 'Omar', 'Sofia', 'Kenji',
  'Amara', 'Lukas', 'Isabel', 'Ravi', 'Mia', 'Tomás', 'Yuna', 'Noah', 'Elif',
];

/** Small deterministic PRNG so rivals stay the same all week. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Row = { id: string; name: string; xp: number; you?: boolean; rook?: boolean };

const PROMOTE = 3;
const DEMOTE = 2;

export function LeagueCard() {
  const name = useStore((s) => s.profile.name);
  const studentId = useStore((s) => s.profile.studentId);
  const xpByDay = useStore((s) => s.xpByDay);

  const now = Date.now();
  const start = weekStart(now);
  const startKey = dayKey(start.getTime());
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const elapsed = Math.min(1, Math.max(0, (now - start.getTime()) / (end.getTime() - start.getTime())));
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - now) / 86_400_000));

  const myXp = useMemo(
    () => Object.entries(xpByDay).reduce((sum, [d, v]) => (d >= startKey ? sum + v : sum), 0),
    [xpByDay, startKey],
  );

  // Hour bucket keeps rival totals stable within the hour instead of jittering per render.
  const hourBucket = Math.floor(elapsed * 168);

  const rows = useMemo<Row[]>(() => {
    const rand = mulberry32(hash(`${startKey}:${studentId || name || 'guest'}`));
    const pool = [...RIVALS];
    // Rook, the cast's resident rival, is always in your league and always
    // just about keeping pace with you.
    const rookTarget = Math.max(40, Math.round(myXp * (0.9 + rand() * 0.5)) + 20);
    const rivals: Row[] = [{ id: 'rook', name: 'Rook', xp: Math.round(rookTarget * Math.pow(hourBucket / 168, 0.9)), rook: true }];
    for (let i = 0; i < 8; i++) {
      const pick = pool.splice(Math.floor(rand() * pool.length), 1)[0];
      const weeklyTarget = 30 + Math.round(rand() * 260);
      const pace = 0.7 + rand() * 0.9;
      const f = Math.pow(hourBucket / 168, pace);
      rivals.push({ id: pick, name: pick, xp: Math.round(weeklyTarget * f) });
    }
    const all = [...rivals, { id: 'you', name: name ? `${name} (you)` : 'You', xp: myXp, you: true }];
    return all.sort((a, b) => b.xp - a.xp || (a.you ? -1 : b.you ? 1 : 0));
  }, [startKey, studentId, name, myXp, hourBucket]);

  const myRank = rows.findIndex((r) => r.you) + 1;
  const rookRow = rows.find((r) => r.rook);
  const rookAhead = !!rookRow && rookRow.xp > myXp;
  const gap = rookRow ? Math.abs(rookRow.xp - myXp) : 0;
  const zone = myRank <= PROMOTE ? 'promote' : myRank > rows.length - DEMOTE ? 'demote' : 'safe';
  // Compact by default: the podium plus you and your neighbours. The full
  // table is one tap away; ten rows in the side rail drowned the path.
  const [showAll, setShowAll] = useState(false);
  const visible = (rank: number) => showAll || rank <= PROMOTE || Math.abs(rank - myRank) <= 1;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="warn" icon={<FlameIcon size={13} />}>
            Bronze League
          </Badge>
          <h3 className="mt-2 text-title">
            You&apos;re <span className="tnum">#{myRank}</span> this week
          </h3>
          <p className="mt-1 text-label text-fg-muted">
            {zone === 'promote'
              ? 'In the promotion zone. Hold it until Sunday.'
              : zone === 'demote'
                ? 'In the demotion zone. A few spoken answers will lift you out.'
                : `Top ${PROMOTE} move up. ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.`}
          </p>
        </div>
        <span className="tnum shrink-0 rounded-pill bg-elevated px-3 py-1.5 text-micro text-fg-muted hairline">
          {daysLeft}d left
        </span>
      </div>

      {rookRow && (
        <CastHost
          id="rook"
          size={52}
          mood={rookAhead ? 'idle' : 'sad'}
          className="mt-3"
          line={
            rookAhead
              ? gap <= 10
                ? `Only ${gap} XP between us. I can hear you breathing.`
                : `Heh. ${gap} XP ahead. Talk is cheap, so start talking.`
              : gap === 0
                ? 'Tied?! Not for long.'
                : `Wait… how are you ${gap} XP ahead of me?`
          }
        />
      )}

      <ol className="mt-4 flex flex-col gap-1">
        {rows.map((r, i) => {
          const rank = i + 1;
          const promote = rank <= PROMOTE;
          const demote = rank > rows.length - DEMOTE;
          if (!visible(rank)) {
            // One ellipsis per hidden run, not one per hidden row.
            return visible(rank - 1) ? (
              <li key={r.id} className="py-0.5 text-center text-micro text-fg-subtle" aria-hidden>
                ⋯
              </li>
            ) : null;
          }
          return (
            <li key={r.id}>
              {showAll && rank === PROMOTE + 1 && (
                <p className="my-1 text-center text-micro font-semibold uppercase tracking-widest text-mastery/80">
                  Promotion zone
                </p>
              )}
              {showAll && rank === rows.length - DEMOTE + 1 && (
                <p className="my-1 text-center text-micro font-semibold uppercase tracking-widest text-danger/80">
                  Demotion zone
                </p>
              )}
              <div
                className={cn(
                  'flex items-center gap-3 rounded-card px-3 py-2',
                  r.you ? 'bg-primary/12 ring-1 ring-primary/40' : 'bg-elevated/50',
                )}
              >
                <span
                  className={cn(
                    'tnum w-5 text-center text-label font-semibold',
                    promote ? 'text-mastery' : demote ? 'text-danger' : 'text-fg-subtle',
                  )}
                >
                  {rank}
                </span>
                {r.rook ? (
                  <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-elevated" aria-hidden>
                    <CastCharacter id="rook" size={30} mood="idle" className="-mb-2 mt-1" />
                  </span>
                ) : (
                  <span
                    className={cn(
                      'grid h-7 w-7 shrink-0 place-items-center rounded-full text-micro font-bold',
                      r.you ? 'bg-primary text-on-primary' : 'bg-bg text-fg-muted',
                    )}
                    aria-hidden
                  >
                    {r.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className={cn('min-w-0 flex-1 truncate text-label', r.you && 'font-semibold')}>
                  {r.name}
                  {r.rook && <span className="ml-1.5 text-micro text-danger">rival</span>}
                </span>
                <span className="tnum text-label text-fg-muted">{r.xp} XP</span>
              </div>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={() => setShowAll((v) => !v)}
        className="mt-2 w-full cursor-pointer rounded-pill py-1.5 text-micro font-semibold text-primary transition-colors hover:bg-primary/8"
      >
        {showAll ? 'Show less' : `Show all ${rows.length}`}
      </button>

      <p className="mt-3 text-micro text-fg-subtle">
        Rivals are simulated for now; your XP is real and resets every Monday.
      </p>
    </Card>
  );
}
