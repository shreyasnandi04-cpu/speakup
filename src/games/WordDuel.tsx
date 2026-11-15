import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CastCharacter } from '../components/cast/Cast';
import { type Mood } from '../components/cast/castData';
import { announceSessionEnd } from '../lib/session';
import { PingCharacterArt } from '../components/PingCharacterArt';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Confetti } from '../components/ui/Confetti';
import { GemIcon, SpeakerIcon } from '../components/ui/Icons';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { useStore, useTaughtVocab } from '../store';
import { EmptyGame, GameFrame } from './shared';
import { shuffle } from './utils';

/*
  Word Duel: a turn-based battle against Rook.

  Every round shows a word. Pick its meaning before the timer runs out:
    - correct: you strike. Faster answers hit harder; every third hit in a
      row is a critical (x1.5).
    - wrong or too slow: Rook strikes back.
  First to 0 HP loses. Every answer still flows through store.answer(), so a
  duel trains the same mastery model as every other game.
*/

const MAX_HP = 100;
const ROUND_MS = 8000;
const ROOK_HIT = 18;

type Phase = 'intro' | 'fight' | 'won' | 'lost';
type Float = { id: number; side: 'you' | 'rook'; amount: number; crit: boolean };

export function WordDuel({ onExit }: { onExit: () => void }) {
  const reduced = !!useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const incrementGems = useStore((s) => s.incrementGems);
  const taught = useTaughtVocab(targetLang);
  const lang = languageByCode(targetLang);

  const [phase, setPhase] = useState<Phase>('intro');
  const [youHp, setYouHp] = useState(MAX_HP);
  const [rookHp, setRookHp] = useState(MAX_HP);
  const [deck, setDeck] = useState<VocabItem[]>([]);
  const [round, setRound] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const [timeLeft, setTimeLeft] = useState(ROUND_MS);
  const [rookMood, setRookMood] = useState<Mood>('idle');
  const [pingAction, setPingAction] = useState<'idle' | 'celebrate' | 'thinking'>('idle');
  const [confetti, setConfetti] = useState(false);
  const [reward, setReward] = useState(0);
  const tally = useRef({ hits: 0, total: 0, bestStreak: 0 });
  const shownAt = useRef(Date.now());
  const arena = useAnimationControls();
  const rookCtl = useAnimationControls();
  const youCtl = useAnimationControls();

  const current = deck.length ? deck[round % deck.length] : undefined;

  const options = useMemo(() => {
    if (!current) return [];
    const wrong = shuffle(taught.filter((v) => v.id !== current.id && v.translation !== current.translation))
      .slice(0, 3)
      .map((v) => v.translation);
    return shuffle([current.translation, ...wrong]);
  }, [current, taught]);

  // New round: say the word, reset the clock.
  useEffect(() => {
    if (phase !== 'fight' || !current) return;
    shownAt.current = Date.now();
    setPicked(null);
    setTimeLeft(ROUND_MS);
    setRookMood('idle');
    setPingAction('idle');
    void speak(current.term, { locale: lang.locale, rate: 0.9 });
  }, [round, phase, current, lang.locale]);

  // Round timer. Running out counts as a miss.
  useEffect(() => {
    if (phase !== 'fight' || picked) return;
    if (timeLeft <= 0) {
      resolve(null);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((ms) => ms - 100), 100);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase, picked]);

  if (taught.length < 4) return <EmptyGame onExit={onExit} />;

  const start = () => {
    setDeck(shuffle(taught));
    setYouHp(MAX_HP);
    setRookHp(MAX_HP);
    setRound(0);
    setStreak(0);
    setFloats([]);
    setReward(0);
    tally.current = { hits: 0, total: 0, bestStreak: 0 };
    setPhase('fight');
  };

  const addFloat = (f: Omit<Float, 'id'>) => {
    const id = Date.now() + Math.random();
    setFloats((all) => [...all.slice(-4), { ...f, id }]);
    window.setTimeout(() => setFloats((all) => all.filter((x) => x.id !== id)), 1100);
  };

  const finish = (won: boolean) => {
    const gems = won ? 20 + Math.min(20, tally.current.bestStreak * 3) : 5;
    incrementGems(gems);
    setReward(gems);
    setPhase(won ? 'won' : 'lost');
    if (won) setConfetti(true);
    announceSessionEnd();
  };

  function resolve(option: string | null) {
    if (!current || picked || phase !== 'fight') return;
    const latency = Date.now() - shownAt.current;
    const correct = option === current.translation;
    setPicked(option ?? '__timeout__');
    tally.current.total += 1;
    answer(current.skillId, correct, latency, 'choice');

    if (correct) {
      const nextStreak = streak + 1;
      const crit = nextStreak % 3 === 0;
      // 14-30 base damage scaled by speed, x1.5 on a critical.
      const speed = Math.max(0, 1 - latency / ROUND_MS);
      const dmg = Math.round((14 + speed * 16) * (crit ? 1.5 : 1));
      tally.current.hits += 1;
      tally.current.bestStreak = Math.max(tally.current.bestStreak, nextStreak);
      setStreak(nextStreak);
      setPingAction('celebrate');
      setRookMood('sad');
      addFloat({ side: 'rook', amount: dmg, crit });
      if (!reduced) {
        void youCtl.start({ x: [0, 60, 0], transition: { duration: 0.35 } });
        void rookCtl.start({ x: [0, 14, -6, 0], rotate: [0, 8, -4, 0], transition: { duration: 0.4, delay: 0.12 } });
        if (crit) void arena.start({ x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.4 } });
      }
      const hp = Math.max(0, rookHp - dmg);
      setRookHp(hp);
      window.setTimeout(() => (hp <= 0 ? finish(true) : setRound((r) => r + 1)), reduced ? 300 : 900);
    } else {
      setStreak(0);
      setRookMood('cheer');
      setPingAction('thinking');
      addFloat({ side: 'you', amount: ROOK_HIT, crit: false });
      if (!reduced) {
        void rookCtl.start({ x: [0, -60, 0], transition: { duration: 0.35 } });
        void youCtl.start({ x: [0, -12, 6, 0], transition: { duration: 0.4, delay: 0.12 } });
        void arena.start({ x: [0, 6, -6, 3, 0], transition: { duration: 0.35, delay: 0.12 } });
      }
      const hp = Math.max(0, youHp - ROOK_HIT);
      setYouHp(hp);
      // Show the right answer a beat longer after a miss.
      window.setTimeout(() => (hp <= 0 ? finish(false) : setRound((r) => r + 1)), reduced ? 600 : 1500);
    }
  }

  const progress = phase === 'fight' ? 1 - rookHp / MAX_HP : phase === 'won' ? 1 : 0;

  return (
    <GameFrame title="Word duel" hint="Beat Rook in a battle of words." progress={progress} onExit={onExit}>
      <Confetti active={confetti} onComplete={() => setConfetti(false)} />

      {phase === 'intro' && (
        <div className="flex flex-col items-center gap-5 py-6 text-center">
          <div className="flex items-end gap-6">
            <PingCharacterArt action="wave" size={96} reduced={reduced} />
            <motion.span
              className="mb-10 font-display text-headline font-bold text-danger"
              animate={reduced ? undefined : { scale: [1, 1.2, 1], rotate: [0, -6, 6, 0] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            >
              VS
            </motion.span>
            <CastCharacter id="rook" mood="idle" size={92} />
          </div>
          <div>
            <h3 className="text-title">Rook challenges you to a duel</h3>
            <p className="mx-auto mt-1.5 max-w-md text-body text-fg-muted">
              Pick the meaning before the clock runs out. Fast answers hit harder, and every third hit in a row
              is a critical. Miss, and Rook strikes back.
            </p>
          </div>
          <Button size="lg" onClick={start}>
            Fight!
          </Button>
        </div>
      )}

      {phase === 'fight' && current && (
        <motion.div animate={arena} className="flex flex-col gap-5">
          {/* Arena */}
          <div className="relative grid grid-cols-2 items-end gap-4 overflow-hidden rounded-card bg-gradient-to-b from-elevated/40 to-elevated px-4 pb-3 pt-4 hairline">
            <Fighter
              name="You"
              hp={youHp}
              tone="bg-primary"
              ctl={youCtl}
              floats={floats.filter((f) => f.side === 'you')}
              reduced={reduced}
            >
              <PingCharacterArt action={pingAction} size={92} boosted reduced={reduced} />
            </Fighter>
            <Fighter
              name="Rook"
              hp={rookHp}
              tone="bg-danger"
              ctl={rookCtl}
              floats={floats.filter((f) => f.side === 'rook')}
              reduced={reduced}
              flip
            >
              <CastCharacter id="rook" mood={rookMood} size={88} />
            </Fighter>
            {streak >= 2 && (
              <motion.div
                key={streak}
                style={{ x: '-50%' }}
              className="absolute left-1/2 top-3"
                initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 14 }}
              >
                <Badge tone="warn">{streak} hit combo{(streak + 1) % 3 === 0 ? ' · next is CRIT' : ''}</Badge>
              </motion.div>
            )}
          </div>

          {/* Timer */}
          <div className="h-1.5 overflow-hidden rounded-full bg-elevated" aria-hidden>
            <div
              className={cn('h-full rounded-full transition-[width] duration-100 ease-linear', timeLeft < 2500 ? 'bg-danger' : 'bg-primary')}
              style={{ width: `${(timeLeft / ROUND_MS) * 100}%` }}
            />
          </div>

          {/* Prompt */}
          <div className="text-center">
            <p className="text-micro uppercase tracking-widest text-fg-subtle">What does this mean?</p>
            <button
              type="button"
              onClick={() => void speak(current.term, { locale: lang.locale, rate: 0.85 })}
              className="mt-1 inline-flex cursor-pointer items-center gap-2 font-display text-headline font-bold"
            >
              {current.term}
              <SpeakerIcon size={20} className="text-primary" />
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {options.map((opt) => {
              const isAnswer = opt === current.translation;
              const state = !picked ? 'idle' : isAnswer ? 'correct' : opt === picked ? 'wrong' : 'dim';
              return (
                <motion.button
                  key={opt}
                  type="button"
                  disabled={!!picked}
                  onClick={() => resolve(opt)}
                  whileHover={reduced || picked ? undefined : { y: -2 }}
                  whileTap={reduced || picked ? undefined : { scale: 0.97 }}
                  animate={
                    reduced
                      ? undefined
                      : state === 'correct'
                        ? { scale: [1, 1.05, 1] }
                        : state === 'wrong'
                          ? { x: [0, -7, 6, -4, 0] }
                          : { scale: 1, x: 0 }
                  }
                  className={cn(
                    'min-h-[52px] cursor-pointer rounded-card border-2 px-4 py-3 text-left text-body font-medium transition-colors disabled:cursor-default',
                    state === 'idle' && 'border-line bg-surface hover:border-primary/50',
                    state === 'correct' && 'border-mastery bg-mastery/12 text-mastery',
                    state === 'wrong' && 'border-danger bg-danger/12 text-danger',
                    state === 'dim' && 'border-line bg-surface opacity-50',
                  )}
                >
                  {opt}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      )}

      {(phase === 'won' || phase === 'lost') && (
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <motion.div
            initial={reduced ? false : { scale: 0, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 12 }}
            className="flex items-end gap-4"
          >
            {phase === 'won' ? (
              <>
                <PingCharacterArt action="celebrate" size={110} boosted reduced={reduced} />
                <CastCharacter id="rook" mood="sad" size={76} />
              </>
            ) : (
              <>
                <PingCharacterArt action="thinking" size={92} reduced={reduced} />
                <CastCharacter id="rook" mood="cheer" size={96} />
              </>
            )}
          </motion.div>
          <div>
            <h3 className="text-headline">{phase === 'won' ? 'Victory!' : 'Rook wins this one'}</h3>
            <p className="mt-1.5 text-body text-fg-muted">
              {phase === 'won'
                ? '“Fine. FINE. Best of three?” Rook mutters.'
                : '“Heh. Come back when you know your words.” The misses are now in your review queue.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge tone="primary" icon={<GemIcon size={13} />}>
              +{reward} gems
            </Badge>
            <Badge>
              {tally.current.hits}/{tally.current.total} hits
            </Badge>
            <Badge tone="warn">Best combo {tally.current.bestStreak}</Badge>
          </div>
          <div className="mt-1 flex flex-wrap justify-center gap-2.5">
            <Button onClick={start}>{phase === 'won' ? 'Duel again' : 'Rematch'}</Button>
            <Button variant="secondary" onClick={onExit}>
              Back to games
            </Button>
          </div>
        </div>
      )}
    </GameFrame>
  );
}

function Fighter({
  name,
  hp,
  tone,
  ctl,
  floats,
  reduced,
  flip,
  children,
}: {
  name: string;
  hp: number;
  tone: string;
  ctl: ReturnType<typeof useAnimationControls>;
  floats: Float[];
  reduced: boolean;
  flip?: boolean;
  children: React.ReactNode;
}) {
  const pct = (hp / MAX_HP) * 100;
  return (
    <div className={cn('relative flex flex-col gap-2', flip ? 'items-end' : 'items-start')}>
      <div className="w-full max-w-[200px]">
        <div className={cn('mb-1 flex justify-between text-micro font-semibold', flip && 'flex-row-reverse')}>
          <span>{name}</span>
          <span className="tnum text-fg-muted">{hp} HP</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-bg hairline">
          <motion.div
            className={cn('h-full rounded-full', pct < 30 ? 'bg-danger' : tone, flip && 'ml-auto')}
            animate={{ width: `${pct}%` }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 18 }}
          />
        </div>
      </div>
      <motion.div animate={ctl} className={cn('relative', flip ? 'mr-2' : 'ml-2')} style={flip ? undefined : { scaleX: 1 }}>
        {children}
        <AnimatePresence>
          {floats.map((f) => (
            <motion.span
              key={f.id}
              style={{ x: '-50%' }}
              className={cn(
                'pointer-events-none absolute left-1/2 top-2 whitespace-nowrap font-display font-bold',
                f.crit ? 'text-headline text-warn' : 'text-title text-danger',
              )}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 0, scale: 0.5 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: -46, scale: f.crit ? [0.5, 1.5, 1.2] : [0.5, 1.2, 1] }}
              exit={{ opacity: 0, y: reduced ? 0 : -70 }}
              transition={{ duration: 0.5 }}
            >
              -{f.amount}
              {f.crit && <span className="ml-1 text-micro">CRIT!</span>}
            </motion.span>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
