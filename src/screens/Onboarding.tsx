import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon, CheckIcon, SparkIcon } from '../components/ui/Icons';
import { duration, ease, riseIn, staggerParent, staticVariants } from '../design/motion';

import { LANGUAGES, skillsForLang, vocabForLang, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { useStore } from '../store';

type Step = 'language' | 'goal' | 'placement' | 'result';

const GOALS = [
  { min: 5, label: '5 min', blurb: 'Casual' },
  { min: 15, label: '15 min', blurb: 'Steady' },
  { min: 30, label: '30 min', blurb: 'Serious' },
  { min: 60, label: '60 min', blurb: 'Intense' },
];

/** Placement questions are drawn across CEFR bands so the test can locate a
 *  learner anywhere on the scale in ~6 items rather than walking up from A1. */
function buildPlacement(lang: string): Array<{ item: VocabItem; options: string[] }> {
  const pool = vocabForLang(lang);
  const chosen = pool.slice(0, 6);
  return chosen.map((item) => {
    const wrong = pool
      .filter((v) => v.id !== item.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((v) => v.translation);
    return {
      item,
      options: [item.translation, ...wrong].sort(() => Math.random() - 0.5),
    };
  });
}

export function Onboarding() {
  const [step, setStep] = useState<Step>('language');
  const [lang, setLang] = useState('es');
  const [goal, setGoal] = useState(15);
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const reduced = useReducedMotion();
  const setProfile = useStore((s) => s.setProfile);
  const startLanguage = useStore((s) => s.startLanguage);

  const questions = useMemo(() => buildPlacement(lang), [lang]);
  const accuracy = questions.length ? correctCount / questions.length : 0;

  const finish = () => {
    // Placement accuracy seeds BKT priors — a strong test means the learner does
    // not start every skill from zero (the point of adaptive placement).
    const seed: Record<string, number> = {};
    const base = 0.1 + accuracy * 0.55;
    for (const skill of skillsForLang(lang)) {
      const bandPenalty = { A1: 0, A2: 0.08, B1: 0.18, B2: 0.3, C1: 0.42, C2: 0.5 }[skill.cefr];
      seed[skill.id] = Math.max(0.05, base - bandPenalty);
    }
    startLanguage(lang, seed);
    setProfile({ targetLang: lang, dailyGoalMin: goal, onboarded: true });
  };

  const answerQuestion = (option: string) => {
    if (picked) return;
    setPicked(option);
    const isRight = option === questions[qIndex].item.translation;
    if (isRight) setCorrectCount((c) => c + 1);

    window.setTimeout(
      () => {
        setPicked(null);
        if (qIndex + 1 >= questions.length) setStep('result');
        else setQIndex((i) => i + 1);
      },
      reduced ? 120 : 620,
    );
  };

  return (
    <div className="ambient-field grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-xl">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: duration.slow, ease: ease.out }}
          className="mb-8 flex items-center gap-2.5"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-on-primary">
            <SparkIcon size={22} />
          </span>
          <span className="font-display text-title font-bold tracking-tight">SpeakUp</span>
        </motion.div>

        <StepDots step={step} />

        {/* Explicit objects, not variant labels — a label here would propagate
            into the nested staggered grids and deadlock the exit under
            mode="wait" (the step would change but never become visible). */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={
              reduced ? { duration: 0 } : { duration: duration.base, ease: ease.out }
            }
          >
            {step === 'language' && (
              <Panel
                title="Which language are you here for?"
                subtitle="You can add more later — prior languages actually speed the next one up."
              >
                <motion.div
                  variants={staggerParent(LANGUAGES.length)}
                  initial="hidden"
                  animate="show"
                  className="grid grid-cols-2 gap-3"
                >
                  {LANGUAGES.map((l) => (
                    <motion.button
                      key={l.code}
                      variants={reduced ? staticVariants : riseIn}
                      onClick={() => setLang(l.code)}
                      aria-pressed={lang === l.code}
                      className={cn(
                        'flex min-h-[88px] cursor-pointer flex-col items-start justify-center gap-1',
                        'rounded-card px-4 text-left transition-colors duration-200',
                        lang === l.code
                          ? 'bg-primary/12 border border-primary/40'
                          : 'bg-surface hairline hover:border-line-strong',
                      )}
                    >
                      <span className="font-display text-lead font-semibold">{l.nativeName}</span>
                      <span className="text-label text-fg-muted">{l.name}</span>
                    </motion.button>
                  ))}
                </motion.div>
                <Button block size="lg" className="mt-6" onClick={() => setStep('goal')} icon={<ArrowRightIcon size={18} />}>
                  Continue
                </Button>
              </Panel>
            )}

            {step === 'goal' && (
              <Panel
                title="How much time per day?"
                subtitle="This sets your daily mix size. Honest beats ambitious — you can change it anytime."
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {GOALS.map((g) => (
                    <button
                      key={g.min}
                      onClick={() => setGoal(g.min)}
                      aria-pressed={goal === g.min}
                      className={cn(
                        'flex min-h-[80px] cursor-pointer flex-col items-center justify-center gap-0.5',
                        'rounded-card transition-colors duration-200',
                        goal === g.min
                          ? 'bg-primary/12 border border-primary/40'
                          : 'bg-surface hairline hover:border-line-strong',
                      )}
                    >
                      <span className="tnum font-display text-lead font-semibold">{g.label}</span>
                      <span className="text-micro text-fg-muted">{g.blurb}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <Button variant="ghost" onClick={() => setStep('language')}>
                    Back
                  </Button>
                  <Button block onClick={() => setStep('placement')} icon={<ArrowRightIcon size={18} />}>
                    Take the placement test
                  </Button>
                </div>
              </Panel>
            )}

            {step === 'placement' && (
              <Panel
                title="Quick placement"
                subtitle={`Question ${qIndex + 1} of ${questions.length} — guessing is fine, it calibrates either way.`}
              >
                <div className="mb-5 h-1 w-full overflow-hidden rounded-full bg-elevated">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    animate={{ width: `${((qIndex + (picked ? 1 : 0)) / questions.length) * 100}%` }}
                    transition={{ duration: duration.base, ease: ease.out }}
                  />
                </div>

                <p className="mb-1 text-label text-fg-muted">What does this mean?</p>
                <p className="mb-5 font-display text-headline">{questions[qIndex].item.term}</p>

                <div className="grid gap-2.5">
                  {questions[qIndex].options.map((opt) => {
                    const isAnswer = opt === questions[qIndex].item.translation;
                    const state = !picked
                      ? 'idle'
                      : opt === picked
                        ? isAnswer
                          ? 'correct'
                          : 'wrong'
                        : isAnswer
                          ? 'reveal'
                          : 'dim';
                    return (
                      <button
                        key={opt}
                        onClick={() => answerQuestion(opt)}
                        disabled={!!picked}
                        className={cn(
                          'flex min-h-[52px] items-center justify-between rounded-card px-4 text-left',
                          'transition-colors duration-200 cursor-pointer disabled:cursor-default',
                          state === 'idle' && 'bg-surface hairline hover:border-line-strong',
                          state === 'correct' && 'bg-mastery/15 border border-mastery/50',
                          state === 'wrong' && 'bg-danger/15 border border-danger/50',
                          state === 'reveal' && 'bg-mastery/10 border border-mastery/35',
                          state === 'dim' && 'bg-surface hairline opacity-45',
                        )}
                      >
                        <span>{opt}</span>
                        {(state === 'correct' || state === 'reveal') && (
                          <CheckIcon size={18} className="text-mastery" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </Panel>
            )}

            {step === 'result' && (
              <Panel
                title="Your starting point"
                subtitle="Nothing here is fixed — the path re-sequences itself after every session."
              >
                <div className="mb-6 flex flex-wrap items-center gap-2">
                  <Badge tone="primary">
                    {accuracy >= 0.8 ? 'B1 range' : accuracy >= 0.5 ? 'A2 range' : 'A1 range'}
                  </Badge>
                  <Badge tone="mastery">
                    {correctCount}/{questions.length} correct
                  </Badge>
                  <Badge>{goal} min/day</Badge>
                </div>
                <p className="mb-6 text-body text-fg-muted">
                  We have seeded {skillsForLang(lang).length} skills with priors from your test
                  rather than starting you at zero. The first session will probe the edges of
                  what you showed us.
                </p>
                <Button block size="lg" onClick={finish} icon={<ArrowRightIcon size={18} />}>
                  Start learning
                </Button>
              </Panel>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-panel bg-surface/80 p-6 hairline shadow-e2 backdrop-blur-sm sm:p-8">
      <h2 className="text-title">{title}</h2>
      <p className="mb-6 mt-1.5 text-label text-fg-muted">{subtitle}</p>
      {children}
    </div>
  );
}

const STEPS: Step[] = ['language', 'goal', 'placement', 'result'];

function StepDots({ step }: { step: Step }) {
  const idx = STEPS.indexOf(step);
  return (
    <ol className="mb-4 flex items-center gap-2" aria-label="Setup progress">
      {STEPS.map((s, i) => (
        <li
          key={s}
          aria-current={i === idx ? 'step' : undefined}
          className={cn(
            'h-1 flex-1 rounded-full transition-colors duration-300',
            i <= idx ? 'bg-primary' : 'bg-elevated',
          )}
        />
      ))}
    </ol>
  );
}
