import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { playFailure, playLevelUp, playSuccess } from '../lib/audio';
import { SESSION_END } from '../lib/session';
import { useStore, type AnswerEvent } from '../store';
import { PingCharacterArt } from './PingCharacterArt';
import { CastCharacter } from './cast/Cast';
import { CAST, CAST_ORDER } from './cast/castData';
import { Button } from './ui/Button';
import { Confetti } from './ui/Confetti';
import { FlameIcon, GemIcon, SparkIcon } from './ui/Icons';

/*
  The Duolingo layer: every answer anywhere in the app flows through
  store.answer(), which emits a `lastEvent`. This component turns those events
  into feedback without each game having to know about it:

    - a floating "+XP / +gems" chip on every correct answer
    - a bouncing combo banner with Ping at 3, 5, 10 ... in a row
    - a full-screen streak celebration on the first practice of the day
    - a daily-goal celebration when today's XP crosses the goal

  The big overlays never interrupt a lesson mid-question: they queue until the
  session ends (announceSessionEnd) or the learner leaves the session route.
*/


const COMBO_MILESTONES = new Set([3, 5, 10, 15, 20, 30, 50]);

function inSession(pathname: string) {
  return (
    pathname.startsWith('/app/lesson') ||
    pathname.startsWith('/app/exam') ||
    pathname.startsWith('/app/call') ||
    pathname.startsWith('/app/lab') ||
    /^\/app\/play\/.+/.test(pathname)
  );
}

type Float = { id: number; xp: number; gems: number };
type Big = { kind: 'streak'; streak: number } | { kind: 'goal' };

export function CelebrationLayer() {
  const reduced = !!useReducedMotion();
  const { pathname } = useLocation();
  const lastEvent = useStore((s) => s.lastEvent);
  const seen = useRef<number>(lastEvent?.id ?? 0);

  const [floats, setFloats] = useState<Float[]>([]);
  const [combo, setCombo] = useState<{ id: number; n: number } | null>(null);
  const [queue, setQueue] = useState<Big[]>([]);
  const [showing, setShowing] = useState<Big | null>(null);
  const [ended, setEnded] = useState(false);

  // React to each new answer event exactly once.
  useEffect(() => {
    const ev: AnswerEvent | null = lastEvent;
    if (!ev || ev.id <= seen.current) return;
    seen.current = ev.id;

    if (ev.correct) {
      playSuccess();
      setFloats((f) => [...f.slice(-3), { id: ev.id, xp: ev.xp, gems: ev.gems }]);
      if (COMBO_MILESTONES.has(ev.combo)) setCombo({ id: ev.id, n: ev.combo });
    } else {
      playFailure();
    }

    const big: Big[] = [];
    if (ev.streakUp) big.push({ kind: 'streak', streak: ev.streak });
    if (ev.goalReached) big.push({ kind: 'goal' });
    if (big.length) {
      setEnded(false);
      setQueue((q) => [...q, ...big]);
    }
  }, [lastEvent]);

  useEffect(() => {
    const onEnd = () => setEnded(true);
    window.addEventListener(SESSION_END, onEnd);
    return () => window.removeEventListener(SESSION_END, onEnd);
  }, []);

  // Release queued overlays once it's safe to interrupt.
  useEffect(() => {
    if (showing || queue.length === 0) return;
    if (inSession(pathname) && !ended) return;
    const t = window.setTimeout(() => {
      setShowing(queue[0]);
      setQueue((q) => q.slice(1));
      playLevelUp();
    }, 450);
    return () => window.clearTimeout(t);
  }, [queue, showing, pathname, ended]);

  useEffect(() => {
    if (!combo) return;
    const t = window.setTimeout(() => setCombo(null), 1900);
    return () => window.clearTimeout(t);
  }, [combo]);

  return (
    <>
      {/* Floating rewards */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[95] flex justify-center" aria-hidden>
        <AnimatePresence>
          {floats.map((f) => (
            <motion.div
              key={f.id}
              className="absolute flex items-center gap-2 rounded-pill bg-surface/95 px-3.5 py-1.5 text-label font-bold shadow-lg hairline"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: -46, scale: [0.6, 1.18, 1] }}
              exit={{ opacity: 0, y: reduced ? 0 : -90 }}
              transition={{ duration: reduced ? 0.1 : 0.55, ease: [0.34, 1.56, 0.64, 1] }}
              onAnimationComplete={() =>
                window.setTimeout(() => setFloats((all) => all.filter((x) => x.id !== f.id)), 500)
              }
            >
              {f.xp > 0 && (
                <span className="flex items-center gap-1 text-primary">
                  <SparkIcon size={14} />+{f.xp} XP
                </span>
              )}
              <span className="flex items-center gap-1 text-info">
                <GemIcon size={14} />+{f.gems}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Combo banner */}
      <div className="pointer-events-none fixed inset-x-0 top-20 z-[95] flex justify-center px-4" aria-live="polite">
        <AnimatePresence>
          {combo && (
            <motion.div
              key={combo.id}
              className="flex items-center gap-3 rounded-pill border border-warn/40 bg-surface/95 py-1.5 pl-1.5 pr-5 shadow-xl backdrop-blur"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -40, scale: 0.5, rotate: -6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, rotate: [-6, 4, -2, 0] }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -30, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 520, damping: 18 }}
            >
              {/* A different crew member turns up for each milestone. */}
              <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-warn/15">
                <CastCharacter id={CAST_ORDER[combo.n % CAST_ORDER.length]} mood="cheer" size={44} className="mt-2" />
              </span>
              <motion.span
                className="font-display text-title font-bold text-warn"
                animate={reduced ? undefined : { scale: [1, 1.15, 1] }}
                transition={{ duration: 0.5, repeat: 2 }}
              >
                {combo.n} in a row!
              </motion.span>
              <span className="hidden text-micro text-fg-muted sm:inline">{CAST[CAST_ORDER[combo.n % CAST_ORDER.length]].name} is impressed</span>
              <FlameIcon size={20} className="text-warn" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Full-screen celebrations */}
      <AnimatePresence>
        {showing && (
          <BigCelebration key={`${showing.kind}`} big={showing} reduced={reduced} onClose={() => setShowing(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function BigCelebration({ big, reduced, onClose }: { big: Big; reduced: boolean; onClose: () => void }) {
  const [confetti, setConfetti] = useState(true);
  const isStreak = big.kind === 'streak';
  const n = isStreak ? big.streak : 0;
  const [shown, setShown] = useState(isStreak ? Math.max(0, n - 1) : 0);

  useEffect(() => {
    if (!isStreak) return;
    const t = window.setTimeout(() => setShown(n), reduced ? 0 : 650);
    return () => window.clearTimeout(t);
  }, [isStreak, n, reduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center bg-bg/85 px-6 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={isStreak ? `${n} day streak` : 'Daily goal reached'}
    >
      <Confetti active={confetti} onComplete={() => setConfetti(false)} />
      <div className="flex max-w-sm flex-col items-center text-center">
        {/* Burst rings */}
        <div className="relative grid h-44 w-44 place-items-center">
          {!reduced &&
            [0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={`absolute inset-0 rounded-full border-4 ${isStreak ? 'border-warn/40' : 'border-mastery/40'}`}
                initial={{ scale: 0.3, opacity: 0.9 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 1.4, delay: i * 0.35, repeat: Infinity, ease: 'easeOut' }}
              />
            ))}
          <motion.div
            initial={reduced ? false : { scale: 0, rotate: -25 }}
            animate={reduced ? undefined : { scale: [0, 1.35, 0.9, 1.05, 1], rotate: [-25, 12, -6, 3, 0] }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className={isStreak ? 'text-warn' : 'text-mastery'}
          >
            {isStreak ? (
              <motion.div
                animate={reduced ? undefined : { scaleY: [1, 1.08, 0.96, 1], skewX: [0, 3, -3, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
                style={{ transformOrigin: 'bottom center' }}
              >
                <FlameIcon size={112} strokeWidth={1.6} />
              </motion.div>
            ) : (
              <PingCharacterArt action="celebrate" size={150} boosted reduced={reduced} />
            )}
          </motion.div>
        </div>

        {isStreak ? (
          <>
            <div className="relative mt-2 h-[72px] overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={shown}
                  className="tnum font-display text-[64px] font-bold leading-none text-warn"
                  initial={reduced ? false : { y: 70, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reduced ? undefined : { y: -70, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                >
                  {shown}
                </motion.p>
              </AnimatePresence>
            </div>
            <h2 className="mt-1 text-headline">day streak!</h2>
            <p className="mt-2 text-body text-fg-muted">
              {n === 1
                ? 'Day one. Every streak starts with a single spoken word.'
                : n % 7 === 0
                  ? `${n / 7} week${n === 7 ? '' : 's'} without missing a day. That's how fluency happens.`
                  : 'You showed up again. Come back tomorrow to keep the flame alive.'}
            </p>
          </>
        ) : (
          <>
            <motion.h2
              className="mt-2 text-headline"
              initial={reduced ? false : { y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              Daily goal reached!
            </motion.h2>
            <p className="mt-2 text-body text-fg-muted">
              You spoke enough today to hit your goal. Ping is doing a little dance about it.
            </p>
          </>
        )}

        <motion.div
          className="mt-6 w-full"
          initial={reduced ? false : { y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: reduced ? 0 : 0.7 }}
        >
          <Button className="w-full" onClick={onClose} autoFocus>
            Continue
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
