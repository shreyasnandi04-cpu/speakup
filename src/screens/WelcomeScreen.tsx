import { motion, useReducedMotion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { PingCharacterArt } from '../components/PingCharacterArt';
import { PixelWorldBackdrop } from '../components/PixelWorldBackdrop';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon, ExamIcon, MicIcon, SpeakerIcon, SparkIcon } from '../components/ui/Icons';
import { LogoMark } from '../components/ui/Logo';
import { duration, ease } from '../design/motion';

/**
 * The page a new visitor sees before they have a Student ID.
 *
 * One promise, two doors: get a Student ID (onboarding) or log in with the
 * one you have. The preview on the right is built from the app's own parts —
 * a lesson card, the speaking meter, Ping and the ID card — so it shows the
 * real product rather than an illustration of it.
 */
export function WelcomeScreen() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const rise = (delay: number) =>
    reduced
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: duration.slow, ease: ease.out, delay },
        };

  return (
    <div className="ambient-field grain-overlay relative min-h-dvh overflow-hidden">
      <PixelWorldBackdrop />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3 py-5 sm:py-6">
          <Link to="/welcome" className="flex items-center gap-2.5" aria-label="SpeakUp home">
            <LogoMark size={38} />
            <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
          </Link>
          <Link
            to="/login"
            className="rounded-pill bg-surface/85 px-4 py-2 text-label font-semibold text-fg hairline transition-colors hover:border-line-strong"
          >
            Log in
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-12 py-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10 lg:py-12">
          <div>
            <motion.p {...rise(0)} className="text-micro font-semibold uppercase tracking-[0.18em] text-primary">
              For you and your friends
            </motion.p>
            <motion.h1
              {...rise(0.05)}
              className="mt-4 font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[1.02] tracking-[-0.035em] text-fg text-balance"
            >
              Learn a language by <span className="text-primary">speaking</span> it.
            </motion.h1>
            <motion.p {...rise(0.1)} className="mt-5 max-w-lg text-lead text-fg-muted">
              Short lessons, real conversations with Ping, and strict exams from A1 to C2. Progress
              only counts when you say it out loud.
            </motion.p>
            <motion.div {...rise(0.15)} className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => navigate('/onboarding')} icon={<ArrowRightIcon size={18} />}>
                Get my Student ID
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/login')}>
                I already have one
              </Button>
            </motion.div>
            <motion.p {...rise(0.2)} className="mt-5 text-micro text-fg-subtle">
              Free, no ads. Full German and Spanish courses, plus starter sets in 48 more languages.
            </motion.p>
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: duration.slow, ease: ease.out, delay: 0.1 }}
            className="relative mx-auto w-full max-w-[460px]"
            aria-hidden
          >
            <ProductPreview reduced={!!reduced} />
          </motion.div>
        </main>

        <section className="grid gap-3 pb-10 sm:grid-cols-3 lg:pb-14" aria-label="Why SpeakUp">
          {[
            {
              Icon: MicIcon,
              title: 'Speak to earn',
              body: 'Taps teach you; only spoken answers earn XP. Your rank means you can say it.',
            },
            {
              Icon: ExamIcon,
              title: 'Climb A1 → C2',
              body: 'Fifty lessons per level, and one strict exam that grades all four skills separately.',
            },
            {
              Icon: SpeakerIcon,
              title: 'Talk to Ping',
              body: 'Café orders, lost in town, hotel check-in: real moments, with a debrief after each call.',
            },
          ].map(({ Icon, title, body }, i) => (
            <motion.div
              key={title}
              {...rise(0.25 + i * 0.05)}
              className="rounded-card bg-surface/80 p-5 backdrop-blur-sm hairline"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/12 text-primary">
                <Icon size={19} />
              </span>
              <h2 className="mt-4 text-lead font-semibold">{title}</h2>
              <p className="mt-1 text-label text-fg-muted">{body}</p>
            </motion.div>
          ))}
        </section>
      </div>
    </div>
  );
}

/** A stacked preview of the product, made from its real visual language. */
function ProductPreview({ reduced }: { reduced: boolean }) {
  const bars = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.4, 0.8, 0.5, 0.3, 0.65, 0.45];
  return (
    <div className="relative pb-16 pt-6">
      {/* Lesson card */}
      <div className="glass-modal relative rounded-panel p-6 shadow-e3">
        <div className="flex items-center justify-between">
          <span className="rounded-pill bg-primary/12 px-2.5 py-1 text-micro font-semibold text-primary">
            Lesson 1 · Speaking
          </span>
          <span className="tnum text-micro font-semibold text-fg-subtle">4 / 12</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated hairline">
          <div className="h-full w-1/3 rounded-full bg-primary" />
        </div>
        <p className="mt-6 text-micro font-semibold uppercase tracking-widest text-fg-subtle">Say this out loud</p>
        <p className="mt-1 font-display text-[2.6rem] font-bold leading-none tracking-tight">guten Morgen</p>
        <p className="mt-1.5 font-mono text-micro text-fg-subtle">/ˈɡuːtn̩ ˈmɔʁɡn̩/ · good morning</p>

        <div className="mt-6 flex items-center gap-4 rounded-card bg-elevated/80 px-4 py-3 hairline">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
            <MicIcon size={20} />
          </span>
          <div className="flex h-9 flex-1 items-center gap-1">
            {bars.map((h, i) => (
              <motion.span
                key={i}
                className="w-full rounded-full bg-primary/70"
                style={{ height: `${h * 100}%` }}
                animate={reduced ? undefined : { scaleY: [1, 0.45, 1] }}
                transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.08, ease: 'easeInOut' }}
              />
            ))}
          </div>
          <span className="flex items-center gap-1 text-label font-bold text-mastery">
            <SparkIcon size={14} />
            +10 XP
          </span>
        </div>
      </div>

      {/* Ping, cheering from the corner */}
      <motion.div
        className="absolute -left-6 bottom-2 sm:-left-14"
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <PingCharacterArt action="celebrate" size={104} reduced={reduced} />
      </motion.div>

      {/* Student ID card */}
      <div
        className="absolute -bottom-2 right-0 w-[230px] rotate-[3deg] rounded-panel p-4 text-on-primary shadow-e3 sm:-right-6"
        style={{ background: 'linear-gradient(135deg, rgb(var(--primary)), rgb(var(--primary-hover)) 60%, rgb(var(--warn)))' }}
      >
        <div className="flex items-center justify-between text-micro font-bold uppercase tracking-widest opacity-90">
          <span>SpeakUp</span>
          <span>Student</span>
        </div>
        <p className="mt-3 font-display text-lead font-bold">Your name here</p>
        <p className="font-mono text-label font-semibold tracking-wider">SU-2026-······</p>
      </div>
    </div>
  );
}
