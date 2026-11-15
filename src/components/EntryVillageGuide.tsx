import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { duration, ease } from '../design/motion';
import { cn } from '../lib/cn';
import { PingCharacterArt, type BuddyAction } from './PingCharacterArt';
import {
  ArrowRightIcon,
  CompassIcon,
  GemIcon,
  LockIcon,
  SparkIcon,
  TownIcon,
  UserIcon,
} from './ui/Icons';
import { LogoMark } from './ui/Logo';

export type EntryGuideCard = {
  label: string;
  title: string;
  body: string;
  tone: 'primary' | 'info' | 'mastery';
  icon: 'village' | 'guide' | 'gate';
};

export type EntryGuideCopy = {
  chapter: string;
  eyebrow: string;
  title: string;
  body: string;
  dialogue: string;
  quest: string;
  reward: string;
  action: BuddyAction;
  badges: string[];
  cta: string;
  storyCards: EntryGuideCard[];
};

export function RegistrationStoryGuide({
  guide,
  learnerName,
  studentId,
  onStart,
}: {
  guide: EntryGuideCopy;
  learnerName?: string;
  studentId?: string;
  onStart: () => void;
}) {
  const reduced = useReducedMotion();
  const isVillageArrival = guide.action === 'celebrate';
  const cards = guide.storyCards.length ? guide.storyCards : [
    {
      label: guide.chapter,
      title: guide.title,
      body: guide.body,
      tone: 'primary' as const,
      icon: 'guide' as const,
    },
  ];
  const [activeCard, setActiveCard] = useState(0);
  const firstName = learnerName?.trim().split(/\s+/)[0] || 'new learner';

  useEffect(() => {
    setActiveCard(0);
  }, [guide.chapter]);

  useEffect(() => {
    if (reduced || cards.length < 2) return undefined;
    const id = window.setInterval(() => {
      setActiveCard((current) => (current + 1) % cards.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [cards.length, reduced]);

  const active = cards[activeCard] ?? cards[0];

  return (
    <motion.section
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: duration.slow, ease: ease.out }}
      className="glass-modal relative overflow-hidden rounded-panel p-4 sm:p-6 lg:p-7"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-info/8 to-mastery/10" aria-hidden />
      <motion.span
        className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent"
        initial={reduced ? { opacity: 0.45 } : { opacity: 0, scaleX: 0.35 }}
        animate={reduced ? { opacity: 0.45 } : { opacity: [0.25, 0.7, 0.25], scaleX: [0.45, 1, 0.45] }}
        transition={reduced ? undefined : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
      <div className="relative z-10 grid gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(320px,0.92fr)] lg:items-stretch">
        {/*
          The scene. Every piece has its own place so nothing collides: the big
          tree on the left, the training gate in the middle, Ping on the right,
          and Ping's line in a caption bar under the picture. (The old stacked
          story cards repeated the text on the right and covered the scenery.)
        */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-panel bg-bg/35 hairline">
          <div className="relative h-[280px] overflow-hidden sm:h-[340px] lg:h-auto lg:min-h-[340px] lg:flex-1">
            <VillageSky reduced={!!reduced} />
            <TrainingGround />
            <StoryPathGlow active={activeCard} reduced={!!reduced} />
            <VillageGuideEffects
              activeCard={activeCard}
              enteringVillage={isVillageArrival}
              reduced={!!reduced}
            />

            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3">
              <span className="min-w-0 truncate rounded-pill bg-surface/90 px-3 py-1.5 text-micro font-semibold uppercase tracking-widest text-primary hairline border-primary/30 backdrop-blur-sm">
                {guide.chapter}
              </span>
              <div className="flex shrink-0 items-center" role="tablist" aria-label="Story scenes">
                {cards.map((card, index) => (
                  <button
                    key={card.title}
                    type="button"
                    role="tab"
                    aria-selected={index === activeCard}
                    aria-label={`Scene ${index + 1}: ${card.title}`}
                    onClick={() => setActiveCard(index)}
                    className="group grid h-7 cursor-pointer place-items-center px-1"
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-pill transition-all duration-300',
                        index === activeCard ? 'w-8 bg-primary' : 'w-3 bg-line-strong/40 group-hover:bg-line-strong/70',
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            {isVillageArrival && (
              <motion.div
                className="absolute left-4 top-14 rounded-pill bg-mastery/15 px-3 py-1.5 text-micro font-bold uppercase tracking-widest text-mastery hairline border-mastery/35 backdrop-blur-sm"
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.16 }}
              >
                Gate opened
              </motion.div>
            )}

            <motion.div
              className="absolute bottom-4 right-[6%]"
              initial={reduced ? { opacity: 1 } : { opacity: 0, x: 18, y: 6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: [0, -6, 0] }}
              transition={
                reduced
                  ? undefined
                  : {
                      opacity: { duration: duration.base, ease: ease.out },
                      x: { duration: duration.slow, ease: ease.out },
                      y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
            >
              <div className="origin-bottom-right scale-[0.72] sm:scale-100">
                <PingCharacterArt action={guide.action} size={122} facing="left" reduced={!!reduced} speaking />
              </div>
            </motion.div>
          </div>

          {/* Ping's line, under the picture with a tail pointing up at him. */}
          <motion.div
            key={guide.dialogue}
            className="relative border-t border-line/70 bg-surface/90 px-4 py-3.5 sm:px-5"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span
              aria-hidden
              className="absolute -top-[7px] right-[calc(6%+38px)] h-3 w-3 rotate-45 border-l border-t border-line/70 bg-surface sm:right-[calc(6%+54px)]"
            />
            <p className="text-micro font-bold uppercase tracking-widest text-primary">Ping</p>
            <p className="mt-0.5 text-label font-medium leading-relaxed text-fg">{guide.dialogue}</p>
          </motion.div>
        </div>

        <div className="flex min-h-[390px] flex-col justify-between rounded-panel bg-surface/75 p-5 hairline backdrop-blur-sm sm:p-6">
          <div>
            <p className="text-micro font-semibold uppercase tracking-widest text-primary">{guide.eyebrow}</p>
            <h1 className="mt-2 font-display text-title font-bold text-fg sm:text-headline">
              {guide.title}
            </h1>
            <p className="mt-3 text-body text-fg-muted">{guide.body}</p>
          </div>

          <AnimatePresence mode="wait">
            <AnimateStoryCard card={active} index={activeCard} />
          </AnimatePresence>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <StoryTile icon={<CompassIcon size={18} />} label="Quest" value={guide.quest} tone="primary" />
            <StoryTile icon={<GemIcon size={18} />} label="Reward" value={guide.reward} tone="mastery" />
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <motion.button
              type="button"
              onClick={onStart}
              className="relative inline-flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-card bg-primary px-5 text-label font-bold text-on-primary shadow-glow transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
            >
              {!reduced && (
                <motion.span
                  className="absolute inset-y-0 -left-12 w-10 rotate-12 bg-white/25 blur-[1px]"
                  animate={{ x: [0, 260] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.2 }}
                  aria-hidden
                />
              )}
              <span className="relative z-10">{guide.cta}</span>
              <motion.span
                className="relative z-10"
                animate={reduced ? undefined : { x: [0, 3, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                aria-hidden
              >
                <ArrowRightIcon size={18} />
              </motion.span>
            </motion.button>
            <div className="rounded-card bg-elevated/75 px-3.5 py-3 hairline sm:min-w-[170px]">
              <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">Player</p>
              <p className="mt-0.5 truncate font-display text-label font-semibold text-fg">
                {studentId || firstName}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function EntryVillageGuide({
  guide,
  learnerName,
  studentId,
}: {
  guide: EntryGuideCopy;
  learnerName?: string;
  studentId?: string;
}) {
  const reduced = useReducedMotion();
  const speaking = guide.action === 'talk' || guide.action === 'wave';

  return (
    <motion.aside
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.slow, ease: ease.out }}
      className="glass-modal relative min-h-[540px] overflow-hidden rounded-panel p-5 sm:min-h-[600px] sm:p-6"
    >
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LogoMark size={38} />
          <div>
            <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">SpeakUp village</p>
            <p className="font-display text-lead font-bold text-fg">Ping is waiting</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {studentId && (
            <div className="hidden rounded-pill bg-primary/12 px-3 py-1.5 text-right hairline border-primary/30 sm:block">
              <p className="text-micro uppercase tracking-widest text-fg-subtle">ID</p>
              <p className="tnum text-label font-semibold text-primary">{studentId}</p>
            </div>
          )}
        </div>
      </div>

      <div className="relative mt-6 h-[258px] overflow-hidden rounded-panel bg-bg/40 hairline sm:h-[310px]">
        <VillageSky reduced={!!reduced} />
        <VillageGround />
        <QuestTrail markers={guide.badges} reduced={!!reduced} />

        <div className="absolute left-5 top-5 rounded-pill bg-surface/85 px-3 py-1.5 text-micro font-semibold uppercase tracking-widest text-primary hairline border-primary/30 backdrop-blur-sm">
          {guide.chapter}
        </div>

        <motion.div
          className="absolute bottom-8 left-5 max-w-[140px] rounded-card bg-elevated/85 px-3 py-2 hairline shadow-e2 backdrop-blur-sm sm:left-7"
          animate={reduced ? undefined : { y: [0, -3, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            {learnerName?.trim() ? `Welcome, ${learnerName.trim().split(/\s+/)[0]}` : 'Welcome, learner'}
          </p>
          <p className="mt-0.5 text-micro font-medium text-fg">Village path</p>
        </motion.div>

        <motion.div
          className="absolute bottom-7 right-5 sm:right-8"
          animate={reduced ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 2.7, repeat: Infinity, ease: 'easeInOut' }}
        >
          <PingCharacterArt action={guide.action} size={108} facing="left" reduced={!!reduced} speaking={speaking} />
        </motion.div>

        <motion.div
          className="absolute right-5 top-14 max-w-[172px] rounded-xl rounded-br-sm bg-surface/95 px-3 py-2 text-micro font-medium leading-normal text-fg hairline shadow-e2 backdrop-blur-sm sm:right-7 sm:top-16"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: duration.base, ease: ease.out }}
        >
          {guide.dialogue}
        </motion.div>
      </div>

      <div className="relative z-10 mt-5 border-t border-line/70 pt-4">
        <p className="text-micro font-semibold uppercase tracking-widest text-primary">{guide.eyebrow}</p>
        <h1 className="mt-1 font-display text-title font-bold text-fg sm:text-headline">{guide.title}</h1>
        <p className="mt-2 max-w-lg text-body text-fg-muted">{guide.body}</p>
      </div>

      <div className="relative z-10 mt-4 grid gap-3 sm:grid-cols-2">
        <StoryTile
          icon={<CompassIcon size={18} />}
          label="Quest log"
          value={guide.quest}
          tone="primary"
        />
        <StoryTile
          icon={<GemIcon size={18} />}
          label="Reward"
          value={guide.reward}
          tone="mastery"
        />
      </div>
    </motion.aside>
  );
}

function AnimateStoryCard({ card, index }: { card: EntryGuideCard; index: number }) {
  return (
    <motion.div
      key={card.title}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.99 }}
      transition={{ duration: duration.base, ease: ease.out }}
      className={cn(
        'my-5 rounded-panel px-4 py-4 hairline',
        card.tone === 'primary' && 'border-primary/30 bg-primary/10',
        card.tone === 'info' && 'border-info/30 bg-info/10',
        card.tone === 'mastery' && 'border-mastery/30 bg-mastery/10',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
          Tutorial card {index + 1}
        </p>
        <StoryCardIcon card={card} />
      </div>
      <h2 className="font-display text-lead font-bold text-fg">{card.title}</h2>
      <p className="mt-1.5 text-label leading-relaxed text-fg-muted">{card.body}</p>
    </motion.div>
  );
}

function StoryCardIcon({ card }: { card: EntryGuideCard }) {
  const icon =
    card.icon === 'village' ? (
      <TownIcon size={18} />
    ) : card.icon === 'gate' ? (
      <LockIcon size={18} />
    ) : (
      <UserIcon size={18} />
    );

  return (
    <span
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full',
        card.tone === 'primary' && 'bg-primary/15 text-primary',
        card.tone === 'info' && 'bg-info/15 text-info',
        card.tone === 'mastery' && 'bg-mastery/15 text-mastery',
      )}
    >
      {card.icon === 'guide' ? <SparkIcon size={18} /> : icon}
    </span>
  );
}

function StoryPathGlow({ active, reduced }: { active: number; reduced: boolean }) {
  const dashOffset = 135 - active * 45; // the lit stretch walks toward Ping as scenes advance

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 520 460"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d="M28 438 C120 444 170 418 252 420 S392 444 452 432"
        fill="none"
        stroke="rgb(var(--line-strong))"
        strokeOpacity={0.18}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <motion.path
        d="M28 438 C120 444 170 418 252 420 S392 444 452 432"
        fill="none"
        stroke="rgb(var(--primary))"
        strokeOpacity={0.62}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="36 98"
        animate={reduced ? { strokeDashoffset: dashOffset } : { strokeDashoffset: [dashOffset + 24, dashOffset] }}
        transition={reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
      />
      {!reduced && (
        <motion.circle
          cx={28}
          cy={438}
          r="5"
          fill="rgb(var(--primary))"
          initial={{ cx: 28, cy: 438 }}
          animate={{
            cx: [28, 252, 452],
            cy: [438, 420, 432],
            opacity: [0.35, 0.8, 0.35],
          }}
          transition={{ duration: 7.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </svg>
  );
}

function VillageGuideEffects({
  activeCard,
  enteringVillage,
  reduced,
}: {
  activeCard: number;
  enteringVillage: boolean;
  reduced: boolean;
}) {
  const gateOpen = enteringVillage || activeCard >= 2;

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <motion.span
        className="absolute bottom-5 right-1 h-44 w-44 rounded-full bg-primary/12 blur-md sm:right-4"
        initial={reduced ? { opacity: 0.36 } : { opacity: 0, scale: 0.8 }}
        animate={
          reduced
            ? { opacity: 0.36 }
            : {
                opacity: [0.24, 0.42, 0.24],
                scale: [0.92, 1.05, 0.92],
              }
        }
        transition={reduced ? undefined : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="absolute bottom-[5.7rem] left-1/2 h-24 w-28 -translate-x-1/2">
        <motion.span
          style={{ x: '-50%' }}
          className="absolute bottom-0 left-1/2 h-20 w-4 bg-line-strong/55"
          animate={reduced ? undefined : { opacity: gateOpen ? 0.65 : 0.42 }}
          transition={{ duration: duration.base, ease: ease.out }}
        />
        <motion.span
          className="absolute bottom-0 left-[18%] h-16 w-9 rounded-t-sm bg-primary/35 hairline border-primary/25"
          animate={reduced ? undefined : { x: gateOpen ? -11 : 0, rotate: gateOpen ? -4 : 0, opacity: gateOpen ? 0.72 : 0.5 }}
          transition={{ type: 'spring', stiffness: 210, damping: 24, mass: 0.9 }}
        />
        <motion.span
          className="absolute bottom-0 right-[18%] h-16 w-9 rounded-t-sm bg-primary/35 hairline border-primary/25"
          animate={reduced ? undefined : { x: gateOpen ? 11 : 0, rotate: gateOpen ? 4 : 0, opacity: gateOpen ? 0.72 : 0.5 }}
          transition={{ type: 'spring', stiffness: 210, damping: 24, mass: 0.9 }}
        />
        <span className="absolute bottom-[4.1rem] left-1/2 h-3 w-24 -translate-x-1/2 bg-line-strong/45" />
        <motion.span
          style={{ x: '-50%' }}
          className="absolute bottom-[3.1rem] left-1/2 h-4 w-4 rounded-full bg-primary/70"
          animate={
            reduced
              ? { opacity: gateOpen ? 0.74 : 0.34 }
              : {
                  opacity: gateOpen ? [0.35, 0.82, 0.35] : 0.28,
                  scale: gateOpen ? [0.8, 1.2, 0.8] : 0.8,
                }
          }
          transition={reduced ? undefined : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {enteringVillage && !reduced && (
        <div className="absolute bottom-[7.8rem] left-1/2 h-24 w-36 -translate-x-1/2">
          {Array.from({ length: 7 }, (_, index) => (
            <motion.span
              key={index}
              className="absolute h-1.5 w-1.5 rounded-full bg-mastery"
              style={{
                left: `${18 + index * 10}%`,
                bottom: `${18 + (index % 3) * 8}px`,
              }}
              initial={{ opacity: 0, y: 10, scale: 0.6 }}
              animate={{ opacity: [0, 0.85, 0], y: [-2, -22, -32], scale: [0.6, 1, 0.7] }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                delay: index * 0.12,
                repeatDelay: 0.6,
                ease: 'easeOut',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StoryTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: 'primary' | 'mastery';
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: duration.base, ease: ease.out }}
      className={cn(
        'flex min-h-[74px] items-start gap-3 rounded-card px-3.5 py-3 hairline',
        tone === 'primary' && 'bg-primary/10 border-primary/30',
        tone === 'mastery' && 'bg-mastery/10 border-mastery/30',
      )}
    >
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-full',
          tone === 'primary' && 'bg-primary/15 text-primary',
          tone === 'mastery' && 'bg-mastery/15 text-mastery',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">{label}</p>
        <p className="mt-0.5 text-label font-medium text-fg">{value}</p>
      </div>
    </motion.div>
  );
}

function VillageSky({ reduced }: { reduced: boolean }) {
  return (
    <>
      <span className="absolute inset-0 bg-gradient-to-b from-primary/10 via-info/10 to-mastery/10" aria-hidden />
      <motion.span
        className="absolute left-8 top-8 h-12 w-12 rounded-full bg-primary/30 blur-sm"
        animate={reduced ? undefined : { scale: [1, 1.08, 1], opacity: [0.55, 0.8, 0.55] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
      <motion.span
        className="absolute left-[28%] top-14 h-2 w-24 rounded-pill bg-fg-muted/20"
        animate={reduced ? undefined : { x: [0, 16, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
      <motion.span
        className="absolute right-[18%] top-9 h-2 w-28 rounded-pill bg-fg-muted/20"
        animate={reduced ? undefined : { x: [0, -14, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />
    </>
  );
}

function QuestTrail({ markers, reduced }: { markers: string[]; reduced: boolean }) {
  const points = [
    { left: '32%', top: '76%' },
    { left: '52%', top: '72%' },
    { left: '72%', top: '68%' },
  ];

  return (
    <div className="absolute inset-x-5 bottom-2 h-24" aria-hidden>
      <span className="absolute left-[31%] top-[72%] h-1 w-[42%] -rotate-2 rounded-pill bg-line-strong/25" />
      {markers.slice(0, 3).map((marker, index) => (
        <motion.span
          key={marker}
          className={cn(
            'absolute grid h-8 w-8 place-items-center rounded-full text-micro font-bold hairline shadow-e2',
            index === 0 && 'bg-primary text-on-primary border-primary/40',
            index === 1 && 'bg-info text-bg border-info/40',
            index === 2 && 'bg-mastery text-bg border-mastery/40',
          )}
          style={{ ...points[index], marginLeft: -16, marginTop: -16 }}
          animate={reduced ? undefined : { y: [0, -3, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.18 }}
        >
          {index + 1}
        </motion.span>
      ))}
    </div>
  );
}

/** Ground for the registration scene: grass, a path to the gate, the big tree on the left. */
function TrainingGround() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[44%]" aria-hidden>
      {/* soft hills on the horizon, behind everything */}
      <div className="absolute -left-[12%] -top-14 h-28 w-[62%] rounded-[50%] bg-mastery/[0.08]" />
      <div className="absolute -right-[14%] -top-10 h-24 w-[60%] rounded-[50%] bg-info/[0.08]" />
      <div className="absolute inset-0 bg-mastery/18" />
      <div className="absolute bottom-0 left-1/2 h-full w-44 -translate-x-1/2 bg-primary/12 [clip-path:polygon(44%_0,56%_0,86%_100%,14%_100%)]" />
      <BigVillageTree className="bottom-[30%] left-[17%] -translate-x-1/2 scale-[0.62] sm:scale-[0.8]" />
      <div className="absolute bottom-[18%] left-[6%] h-2 w-14 rounded-pill bg-line-strong/20" />
      <div className="absolute bottom-[10%] right-[30%] h-2 w-16 rounded-pill bg-line-strong/20" />
    </div>
  );
}

function VillageGround() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[118px]" aria-hidden>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-mastery/20" />
      <div className="absolute inset-x-0 bottom-16 h-2 bg-line-strong/25" />
      <div className="absolute bottom-0 left-1/2 h-[112px] w-44 -translate-x-1/2 bg-primary/15 [clip-path:polygon(39%_0,61%_0,90%_100%,10%_100%)]" />
      <div className="absolute bottom-0 left-1/2 h-[112px] w-20 -translate-x-1/2 bg-warn/10 [clip-path:polygon(43%_0,57%_0,82%_100%,18%_100%)]" />
      {/* Smaller so its crown stays clear of the story cards above it. */}
      <BigVillageTree className="left-[47%] bottom-[4.9rem] hidden -translate-x-1/2 scale-[0.6] sm:block" />
      <PixelHome className="left-[8%] bottom-14 scale-[0.58]" />
      <PixelHome className="left-[25%] bottom-[4.65rem] hidden scale-[0.64] sm:block" />
      <PixelHome className="right-[29%] bottom-[4.55rem] hidden scale-[0.62] sm:block" />
      <PixelHome className="right-[8%] bottom-14 scale-[0.58]" />
      <div className="absolute bottom-7 left-[15%] h-3 w-20 rounded-pill bg-line-strong/20" />
      <div className="absolute bottom-11 left-[35%] h-2 w-20 rounded-pill bg-line-strong/20" />
      <div className="absolute bottom-7 right-[17%] h-3 w-24 rounded-pill bg-line-strong/20" />
    </div>
  );
}

function BigVillageTree({ className }: { className?: string }) {
  return (
    <div className={cn('absolute h-40 w-44 origin-bottom opacity-90', className)}>
      <div className="absolute bottom-0 left-1/2 h-20 w-8 -translate-x-1/2 bg-line-strong/80" />
      <div className="absolute bottom-11 left-[4.35rem] h-3 w-20 bg-line-strong/70" />
      <div className="absolute bottom-[5.1rem] left-8 h-12 w-28 bg-mastery/90" />
      <div className="absolute bottom-[6.5rem] left-[4.7rem] h-10 w-20 bg-mastery" />
      <div className="absolute bottom-[7.6rem] left-[5.6rem] h-8 w-14 bg-mastery" />
      <div className="absolute bottom-[5.9rem] left-[1.9rem] h-8 w-8 bg-info/40" />
      <div className="absolute bottom-[5.7rem] right-[1.9rem] h-8 w-8 bg-info/40" />
      <div className="absolute bottom-[6.35rem] left-[4.1rem] h-5 w-5 bg-primary/30" />
      <div className="absolute bottom-[7.85rem] right-[4.25rem] h-4 w-5 bg-primary/30" />
      <div className="absolute bottom-9 left-1/2 h-7 w-7 -translate-x-1/2 bg-warn/50 hairline border-warn/40" />
      <div className="absolute bottom-9 left-1/2 h-7 w-1 -translate-x-1/2 bg-bg/50" />
      <div className="absolute bottom-[2.65rem] left-[4.9rem] h-1 w-7 bg-bg/50" />
    </div>
  );
}

function PixelHome({ className }: { className?: string }) {
  return (
    <div className={cn('absolute h-24 w-28', className)}>
      <div className="absolute bottom-0 left-3 h-14 w-[5.5rem] bg-elevated hairline" />
      <div className="absolute bottom-14 left-0 h-12 w-28 bg-primary/80 [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
      <div className="absolute bottom-0 left-12 h-8 w-5 bg-bg/60" />
      <div className="absolute bottom-7 left-6 h-4 w-5 bg-warn/50" />
      <div className="absolute bottom-7 right-6 h-4 w-5 bg-warn/50" />
    </div>
  );
}
