import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon, CheckIcon } from '../components/ui/Icons';
import { LogoMark } from '../components/ui/Logo';
import { duration, ease } from '../design/motion';

import { LANGUAGES, skillsForLang, vocabForLang, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { useStore } from '../store';

type Step = 'register' | 'language' | 'goal' | 'placement' | 'result';

const GOALS = [
  { min: 5, label: '5 min', blurb: 'Casual' },
  { min: 15, label: '15 min', blurb: 'Steady' },
  { min: 30, label: '30 min', blurb: 'Serious' },
  { min: 60, label: '60 min', blurb: 'Intense' },
];

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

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
  const [step, setStep] = useState<Step>('register');
  const [lang, setLang] = useState('es');
  const [goal, setGoal] = useState(15);
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  // Registration
  const [name, setName] = useState('');
  const [nativeLang, setNativeLang] = useState('en');
  const [studentClass, setStudentClass] = useState('');
  const [registered, setRegistered] = useState(false);

  const reduced = useReducedMotion();
  const setProfile = useStore((s) => s.setProfile);
  const startLanguage = useStore((s) => s.startLanguage);
  const ensureStudentId = useStore((s) => s.ensureStudentId);
  const studentId = useStore((s) => s.profile.studentId);

  const register = () => {
    if (!name.trim()) return;
    setProfile({ name: name.trim(), nativeLang, studentClass: studentClass.trim() });
    ensureStudentId(); // assigns the SU-YYYY-XXXXXX id the student keeps
    setRegistered(true);
  };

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
          <LogoMark size={40} />
          <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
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
            {step === 'register' && (
              <Panel
                title={registered ? "You're enrolled!" : 'Student registration'}
                subtitle={
                  registered
                    ? 'Keep your Student ID — it stays with you across every language you learn.'
                    : 'Enrol to get your SpeakUp Student ID. Takes ten seconds.'
                }
              >
                {!registered ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      register();
                    }}
                  >
                    <div className="flex flex-col gap-4">
                      <Field label="Full name">
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          autoFocus
                          placeholder="e.g. Alex Becker"
                          className={FIELD_CLS}
                        />
                      </Field>
                      <Field label="Native language">
                        <select
                          value={nativeLang}
                          onChange={(e) => setNativeLang(e.target.value)}
                          className={cn(FIELD_CLS, 'cursor-pointer')}
                        >
                          {LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Class or group (optional)">
                        <input
                          value={studentClass}
                          onChange={(e) => setStudentClass(e.target.value)}
                          placeholder="e.g. Class 10-B, or friends group"
                          className={FIELD_CLS}
                        />
                      </Field>
                    </div>
                    <Button
                      type="submit"
                      block
                      size="lg"
                      className="mt-6"
                      disabled={!name.trim()}
                      icon={<ArrowRightIcon size={18} />}
                    >
                      Register
                    </Button>
                  </form>
                ) : (
                  <>
                    <div className="rounded-card border border-primary/30 bg-primary/8 p-5 text-center">
                      <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                        Student ID
                      </p>
                      <p className="mt-1 font-display text-headline tracking-wide text-primary">
                        {studentId}
                      </p>
                      <p className="mt-3 text-label font-medium text-fg">{name.trim()}</p>
                      {studentClass.trim() && (
                        <p className="text-micro text-fg-subtle">{studentClass.trim()}</p>
                      )}
                    </div>
                    <p className="mt-4 text-center text-micro text-fg-subtle">
                      You can find this any time on your Profile.
                    </p>
                    <Button
                      block
                      size="lg"
                      className="mt-4"
                      onClick={() => setStep('language')}
                      icon={<ArrowRightIcon size={18} />}
                    >
                      Continue
                    </Button>
                  </>
                )}
              </Panel>
            )}

            {step === 'language' && (
              <Panel
                title="Which language are you here for?"
                subtitle="You can add more later — prior languages actually speed the next one up."
              >
                <Field label="Choose a language">
                  <select
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    className={cn(FIELD_CLS, 'cursor-pointer')}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeName} — {l.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <p className="mt-3 text-micro text-fg-subtle">
                  Spanish and German have the full multi-level course today.
                </p>
                <div className="mt-6 flex gap-3">
                  <Button variant="ghost" onClick={() => setStep('register')}>
                    Back
                  </Button>
                  <Button block onClick={() => setStep('goal')} icon={<ArrowRightIcon size={18} />}>
                    Continue
                  </Button>
                </div>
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
                <div className="mb-4 rounded-card bg-elevated px-4 py-3 hairline">
                  <p className="text-micro uppercase tracking-widest text-fg-subtle">Student ID</p>
                  <p className="font-display text-lead font-semibold text-primary">{studentId}</p>
                  <p className="text-micro text-fg-subtle">
                    {name.trim()}
                    {studentClass.trim() ? ` · ${studentClass.trim()}` : ''}
                  </p>
                </div>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">
        {label}
      </span>
      {children}
    </label>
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

const STEPS: Step[] = ['register', 'language', 'goal', 'placement', 'result'];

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
