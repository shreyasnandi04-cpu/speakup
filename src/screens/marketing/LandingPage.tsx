import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MarketingShell } from '../../components/marketing/MarketingShell';
import { TowerScene } from '../../components/TowerScene';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckIcon,
  GameIcon,
  MicIcon,
  SparkIcon,
  SpeakerIcon,
} from '../../components/ui/Icons';
import { duration, ease } from '../../design/motion';
import type { Floor, Tower } from '../../engine/tower';
import { useStore } from '../../store';

/**
 * The landing page argues one thing: XP here is earned by speaking, and only
 * by speaking. Everything on the page is a demonstration of that claim rather
 * than a description of it — the tower is the real component, and the XP demo
 * is wired to the same rule the store enforces.
 */

/** A stand-in tower for the hero — the real `TowerScene`, fed a fixed shape. */
const demoFloors: Floor[] = Array.from({ length: 9 }, (_, i) => {
  const level = i + 1;
  const complete = level <= 6;
  return {
    level,
    skillIds: [],
    progress: complete ? 1 : level === 7 ? 0.45 : 0,
    decay: 0,
    started: level <= 7,
    complete,
    needsRetest: false,
    isMilestone: level % 3 === 0,
    locked: level > 7,
    anchored: level <= 6,
  };
});

const demoTower: Tower = {
  lang: 'es',
  floors: demoFloors,
  height: 9,
  built: 6,
  overall: 0.7,
  started: true,
  toppedOut: false,
  retestDue: 0,
  anchor: 6,
};

const PILLARS = [
  {
    Icon: MicIcon,
    tone: 'text-primary bg-primary/10',
    title: 'Gatekeepers, not quizzes',
    body: 'Every third floor is a spoken boss. No multiple choice, no skip button, no way to tap past it. Your rank is a claim about speech because only speech can earn it.',
  },
  {
    Icon: BuildingIcon,
    tone: 'text-info bg-info/10',
    title: 'Anchors instead of streaks',
    body: 'Clear a Gatekeeper and that floor is permanent — you can never fall below it. Floors above your anchor still fade when recall drifts. Honest decay, nothing taken away that you earned.',
  },
  {
    Icon: SpeakerIcon,
    tone: 'text-warn bg-warn/10',
    title: 'The Fog',
    body: 'Difficulty is altitude, not a settings toggle. The higher you climb the faster people talk and the more the subtitles fade — the exact thing learners say breaks them in real conversation.',
  },
  {
    Icon: GameIcon,
    tone: 'text-mastery bg-mastery/10',
    title: 'Repair is scored',
    body: 'Misheard? The character says "…huh?" and you rephrase. A first miss costs nothing and a recovery is counted. Recovering from being misunderstood is the most useful skill nobody measures.',
  },
];

export function LandingPage() {
  const onboarded = useStore((s) => s.profile.onboarded);
  const reduced = useReducedMotion();

  const rise = {
    hidden: { opacity: 0, y: reduced ? 0 : 18 },
    show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease: ease.out } },
  };

  return (
    <MarketingShell>
      <div className="flex flex-col">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden px-4 py-20 md:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
            <motion.div initial="hidden" animate="show" variants={rise} className="min-w-0">
              <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-micro font-semibold text-primary">
                <SparkIcon size={14} />
                SPEAK TO CLIMB
              </span>

              <h1 className="mb-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-fg sm:text-6xl">
                You cannot climb this tower <span className="gold-text">silently</span>.
              </h1>

              <p className="mb-9 max-w-xl text-lead text-fg-muted">
                Most apps gamify tapping, then wonder why a 400-day streak still can&apos;t order
                coffee. Here, taps train you but never rank you — XP is earned by speaking, and
                only by speaking.
              </p>

              <div className="flex w-full max-w-md flex-col gap-4 sm:flex-row">
                <Link to={onboarded ? '/app' : '/onboarding'} className="flex-1">
                  <Button size="lg" block className="glow-primary" icon={<ArrowRightIcon size={18} />}>
                    {onboarded ? 'Continue climbing' : 'Start climbing free'}
                  </Button>
                </Link>
                <Link to="/compare" className="flex-1">
                  <Button size="lg" variant="secondary" block>
                    How we compare
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* The real tower component, so the hero is the product. */}
            <motion.div
              initial={{ opacity: 0, scale: reduced ? 1 : 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: duration.deliberate, ease: ease.out, delay: 0.12 }}
              className="mx-auto w-full max-w-[300px]"
            >
              <TowerScene tower={demoTower} />
              <p className="mt-3 text-center text-micro text-fg-subtle">
                Floor 6 of 9 · anchored at 6
              </p>
            </motion.div>
          </div>
        </section>

        {/* ── The rule, made playable ── */}
        <section className="border-y border-line bg-surface/30 px-4 py-20">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              variants={rise}
            >
              <h2 className="font-display text-title font-bold text-fg">Try the rule.</h2>
              <p className="mx-auto mt-2 max-w-lg text-label text-fg-muted">
                This is the actual rule the app enforces — not a mockup of one.
              </p>
              <XpDemo />
            </motion.div>
          </div>
        </section>

        {/* ── Pillars ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-6xl">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              variants={rise}
              className="mb-14 text-center"
            >
              <h2 className="font-display text-title font-bold text-fg">
                What that principle forces
              </h2>
              <p className="mt-2 text-label text-fg-muted">
                Every mechanic below exists because silence cannot be allowed to count.
              </p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09 } } }}
              className="grid gap-6 md:grid-cols-2"
            >
              {PILLARS.map(({ Icon, tone, title, body }) => (
                <motion.div key={title} variants={rise}>
                  <Card className="h-full p-6 transition-transform duration-300 hover:-translate-y-1">
                    <div className={`mb-5 grid h-12 w-12 place-items-center rounded-xl ${tone}`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="mb-2 text-lead font-bold text-fg">{title}</h3>
                    <p className="text-body text-fg-muted">{body}</p>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── Fluency Portfolio ── */}
        <section className="border-y border-line bg-surface/30 px-4 py-20">
          <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              variants={rise}
            >
              <span className="mb-2 block text-micro font-bold uppercase tracking-widest text-primary">
                Fluency Portfolio
              </span>
              <h2 className="mb-4 font-display text-headline font-bold text-fg">
                Hear yourself at floor 5 from floor 50.
              </h2>
              <p className="mb-6 text-body text-fg-muted">
                Every Gatekeeper you clear pins your own recording to that floor. Scroll back and
                the progress bar is your voice, a year apart. It is the one measure of improvement
                that cannot be gamed, argued with, or faked.
              </p>
              <p className="text-label text-fg-muted">
                Recordings stay on your device. Nothing is uploaded, and you can delete every clip
                from settings without losing a single floor.
              </p>
            </motion.div>

            <motion.ul
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
              className="flex flex-col gap-3"
            >
              {[
                { floor: 42, note: 'Talked the clerk down twice', tone: 'border-mastery/35 bg-mastery/8' },
                { floor: 21, note: 'Recovered after two "…huh?"s', tone: 'border-info/30 bg-info/8' },
                { floor: 5, note: 'One word at a time', tone: 'border-line bg-elevated' },
              ].map((row) => (
                <motion.li key={row.floor} variants={rise}>
                  <div className={`flex items-center gap-3 rounded-card border px-4 py-3 ${row.tone}`}>
                    <span className="tnum grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-bg text-label font-bold">
                      {row.floor}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-label font-medium text-fg">Floor {row.floor}</p>
                      <p className="truncate text-micro text-fg-subtle">{row.note}</p>
                    </div>
                    <Waveform />
                  </div>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>

        {/* ── Honesty strip: this is a prototype and says so ── */}
        <section className="px-4 py-16">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            variants={rise}
            className="mx-auto max-w-3xl"
          >
            <Card className="p-6">
              <h3 className="mb-3 text-lead font-bold text-fg">What&apos;s real, and what isn&apos;t</h3>
              <p className="mb-4 text-body text-fg-muted">
                Speech recognition, text-to-speech and the mic waveform run live in your browser
                (Chrome or Edge). Pronunciation scoring is a heuristic standing in for a forced
                aligner. Conversations follow scripted scenarios, not a language model.
              </p>
              <p className="text-label text-fg-muted">
                Saying so costs a little polish and buys the only thing this product is actually
                selling: a claim you can check.
              </p>
            </Card>
          </motion.div>
        </section>

        {/* ── CTA ── */}
        <section className="border-t border-line bg-gradient-to-br from-primary/10 to-transparent px-4 py-20 text-center">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            variants={rise}
            className="mx-auto flex max-w-3xl flex-col items-center"
          >
            <h2 className="mb-4 font-display text-3xl font-bold text-fg sm:text-5xl">
              Start at the floor you can actually speak at.
            </h2>
            <p className="mb-8 max-w-xl text-body text-fg-muted">
              A short placement, then floor one. No hearts, no lives, no streak to protect.
            </p>
            <Link to={onboarded ? '/app' : '/onboarding'}>
              <Button size="lg" className="glow-primary" icon={<ArrowRightIcon size={18} />}>
                {onboarded ? 'Continue climbing' : 'Take the placement'}
              </Button>
            </Link>
          </motion.div>
        </section>
      </div>
    </MarketingShell>
  );
}

/**
 * The thesis as a toy: tapping moves the mastery model and nothing else,
 * speaking moves the rank. Same rule as `store.answer`.
 */
function XpDemo() {
  const [xp, setXp] = useState(0);
  const [taps, setTaps] = useState(0);

  return (
    <div className="mt-8 rounded-panel bg-elevated p-6 hairline">
      <div className="flex items-end justify-center gap-8">
        <div>
          <motion.p
            key={taps}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: duration.base }}
            className="tnum font-display text-headline text-fg-subtle"
          >
            {taps}
          </motion.p>
          <p className="text-micro text-fg-subtle">taps</p>
        </div>
        <div>
          <motion.p
            key={xp}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.14, 1] }}
            transition={{ duration: duration.base }}
            className="tnum font-display text-display leading-none text-primary"
          >
            {xp}
          </motion.p>
          <p className="text-micro text-fg-subtle">XP</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={() => setTaps((t) => t + 1)} icon={<CheckIcon size={16} />}>
          Tap an answer
        </Button>
        <Button onClick={() => { setXp((x) => x + 10); setTaps((t) => t + 1); }} icon={<MicIcon size={16} />}>
          Say it out loud
        </Button>
      </div>

      <p className="mt-4 text-micro text-fg-subtle">
        {taps > 0 && xp === 0
          ? 'Ten taps, zero XP. That is the entire idea.'
          : 'Only one of these buttons moves the number that ranks you.'}
      </p>
    </div>
  );
}

/** Purely decorative bars — a portfolio row reads as audio at a glance. */
function Waveform() {
  const reduced = useReducedMotion();
  const bars = [5, 11, 7, 14, 9, 4, 12, 8];
  return (
    <div className="flex h-8 shrink-0 items-center gap-[3px]" aria-hidden="true">
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-primary/60"
          initial={{ height: h * 1.6 }}
          animate={reduced ? undefined : { height: [h * 1.6, h * 2.4, h * 1.6] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.08 }}
        />
      ))}
    </div>
  );
}
