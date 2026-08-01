import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckIcon, CloseIcon, SparkIcon, SpeakerIcon } from '../components/ui/Icons';
import { answerFeedback, duration, ease, popIn, riseIn, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { answerFor, buildLesson, promptFor, type LessonStep } from '../engine/lesson';
import { computeTower } from '../engine/tower';
import { cn } from '../lib/cn';
import { speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';

/**
 * A lesson: teach, then test.
 *
 * Every new word is presented — spelling, meaning, pronunciation, audio —
 * before any question can reference it. A hint is available on every question,
 * because a learner who is stuck should be able to look the answer up rather
 * than guess blindly; guessing teaches nothing and poisons the mastery signal.
 */

/**
 * Blank the word the learner must produce out of an example sentence, so the
 * hint is a context clue rather than the answer written out. Strips leading
 * articles/pronouns to find the content word, then blanks it (any casing).
 */
function maskExample(text: string, term: string): string {
  const core = term.replace(/^(der|die|das|den|dem|ein|eine|einen|ich|sich|zum|zur)\s+/i, '').trim();
  let out = text;
  for (const w of core.split(/\s+/)) {
    if (w.length < 3) continue;
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(esc, 'gi'), '____');
  }
  return out;
}

export function LessonScreen() {
  const { level } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const introduced = useStore((s) => s.introduced);
  const markIntroduced = useStore((s) => s.markIntroduced);
  const answer = useStore((s) => s.answer);
  const lang = languageByCode(targetLang);

  const passedTests = useStore((s) => s.passedTests);
  const tower = useMemo(() => computeTower(targetLang, skills, passedTests), [targetLang, skills, passedTests]);
  const floor = useMemo(
    () => tower.floors.find((f) => f.level === Number(level)) ?? tower.floors[0],
    [tower.floors, level],
  );

  // Built once per lesson so options do not reshuffle under the learner.
  const lesson = useMemo(
    () => (floor ? buildLesson(floor, introduced) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floor?.level],
  );

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [tally, setTally] = useState({ correct: 0, total: 0 });
  const [done, setDone] = useState(false);
  const shownAt = useRef(Date.now());
  const usedHint = useRef(false);

  const step: LessonStep | undefined = lesson?.steps[index];

  useEffect(() => {
    setPicked(null);
    setHintOpen(false);
    usedHint.current = false;
    shownAt.current = Date.now();

    // Teach, listen and recall all play the word — a lesson should be heard, not
    // just read. Produce is left silent: hearing the word would give the answer.
    if (step && (step.kind === 'teach' || step.kind === 'listen' || step.kind === 'recall')) {
      const t = window.setTimeout(
        () => void speak(step.item.term, { locale: lang.locale, rate: 0.85 }),
        step.kind === 'teach' ? 420 : 320,
      );
      return () => window.clearTimeout(t);
    }
  }, [index, step, lang.locale]);

  useEffect(() => () => stopSpeaking(), []);

  /*
    Mark words "introduced" only when the lesson is actually finished — not the
    instant a teach card is dismissed. Otherwise leaving a lesson early would
    permanently flag words as taught (with zero practice), and every later visit
    would skip re-teaching them. markIntroduced dedupes, so this is idempotent.
  */
  useEffect(() => {
    if (done && lesson) markIntroduced(lesson.newWords.map((w) => w.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (!lesson || !floor) {
    return (
      <Card>
        <p className="py-14 text-center text-body text-fg-muted">
          No lesson available for this level yet.
        </p>
      </Card>
    );
  }

  // Strict gate holds even against a typed URL: a locked level's lesson is shut
  // until the level below is passed.
  if (floor.locked) {
    return (
      <Card>
        <div className="py-14 text-center">
          <p className="text-body text-fg-muted">
            Level {floor.level} is locked. Pass the level below to unlock it.
          </p>
          <Button size="sm" className="mt-4" onClick={() => navigate('/app')}>
            Back to the path
          </Button>
        </div>
      </Card>
    );
  }

  const progress = lesson.steps.length ? index / lesson.steps.length : 0;

  const advance = () => {
    if (index + 1 >= lesson.steps.length) setDone(true);
    else setIndex((i) => i + 1);
  };

  const onTeachNext = () => {
    advance();
  };

  const choose = (option: string) => {
    if (picked || !step || step.kind === 'teach') return;
    setPicked(option);

    const correct = option === answerFor(step);
    setTally((t) => ({ correct: t.correct + (correct ? 1 : 0), total: t.total + 1 }));

    /*
      A hinted answer is recorded as a miss. The mastery model is meant to track
      recall, and "I read the answer off the screen" is not recall — counting it
      as success would inflate the model and push the item out of review.
    */
    const credited = correct && !usedHint.current;
    answer(
      step.item.skillId,
      credited,
      Date.now() - shownAt.current,
      step.kind === 'produce' ? 'typed' : 'choice',
    );

    window.setTimeout(advance, reduced ? 250 : 1050);
  };

  if (done) {
    const accuracy = tally.total ? tally.correct / tally.total : 1;
    return (
      <motion.div variants={reduced ? staticVariants : popIn} initial="hidden" animate="show">
        <Card>
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-mastery/15 text-mastery">
              <CheckIcon size={32} strokeWidth={2.5} />
            </span>
            <h2 className="text-headline">Level {floor.level} complete</h2>
            <p className="max-w-sm text-body text-fg-muted">
              <span className="tnum">{tally.correct}</span> of{' '}
              <span className="tnum">{tally.total}</span> correct
              {lesson.newWords.length > 0 && (
                <>
                  {' · '}
                  <span className="tnum">{lesson.newWords.length}</span> new word
                  {lesson.newWords.length === 1 ? '' : 's'} learned
                </>
              )}
            </p>
            <Badge tone={accuracy >= 0.8 ? 'mastery' : 'primary'}>
              {Math.round(accuracy * 100)}% accuracy
            </Badge>
            <div className="mt-2 flex flex-wrap justify-center gap-2.5">
              {/* The test is the natural next step: you have just learned the
                  level, now certify it under exam conditions. */}
              <Button onClick={() => navigate(`/app/test/${floor.level}`)}>
                Take the level test
              </Button>
              <Button variant="secondary" onClick={() => navigate('/app')}>
                Back to the path
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    );
  }

  if (!step) return null;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {/* Header: progress and exit */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/app')}
          aria-label="Leave lesson"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
        >
          <CloseIcon size={18} />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-elevated">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: duration.base, ease: ease.out }}
          />
        </div>
        <Badge tone="primary">L{floor.level}</Badge>
      </div>

      <Card>
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            variants={reduced ? staticVariants : riseIn}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            <p className="mb-4 text-label font-medium text-fg-muted">{promptFor(step)}</p>

            {step.kind === 'teach' ? (
              <TeachCard step={step} locale={lang.locale} onNext={onTeachNext} />
            ) : (
              <>
                {/* Prompt */}
                <div className="mb-6 flex flex-col items-center gap-2 rounded-card bg-elevated px-4 py-7 hairline">
                  {step.kind === 'listen' ? (
                    <button
                      onClick={() => void speak(step.item.term, { locale: lang.locale, rate: 0.85 })}
                      aria-label="Play audio again"
                      className="grid h-20 w-20 cursor-pointer place-items-center rounded-full bg-primary/15 text-primary hairline border-primary/30"
                    >
                      <SpeakerIcon size={30} />
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <p className="font-display text-headline">
                          {step.kind === 'produce' ? step.item.translation : step.item.term}
                        </p>
                        {step.kind === 'recall' && (
                          <button
                            onClick={() =>
                              void speak(step.item.term, { locale: lang.locale, rate: 0.85 })
                            }
                            aria-label="Hear it"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-pill text-fg-subtle transition-colors hover:bg-bg hover:text-fg cursor-pointer"
                          >
                            <SpeakerIcon size={16} />
                          </button>
                        )}
                      </div>
                      {step.kind === 'recall' && (
                        <p className="font-mono text-micro text-fg-subtle">/{step.item.ipa}/</p>
                      )}
                    </>
                  )}
                </div>

                {/*
                  Hint — a clue, not the answer. It shows the word used in an
                  example sentence (hearable), never the direct translation. On
                  a "produce" question the target word is blanked so the sentence
                  can't just be copied. Still counted as needing review.
                */}
                <div className="mb-4">
                  {hintOpen ? (
                    <motion.div
                      initial={reduced ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-card border border-warn/35 bg-warn/10 px-3.5 py-2.5"
                    >
                      {step.item.example ? (
                        <>
                          <div className="flex items-start gap-2.5">
                            <button
                              onClick={() =>
                                void speak(step.item.example!.text, { locale: lang.locale, rate: 0.85 })
                              }
                              aria-label="Hear the example"
                              className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-pill bg-warn/20 text-warn cursor-pointer"
                            >
                              <SpeakerIcon size={14} />
                            </button>
                            <p className="font-display text-label text-fg">
                              {step.kind === 'produce'
                                ? maskExample(step.item.example.text, step.item.term)
                                : step.item.example.text}
                            </p>
                          </div>
                          <p className="mt-1.5 text-micro text-fg-subtle">
                            An example to jog it — no direct answer. Counted as needing review.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-label">
                            <span className="font-medium">{step.item.term}</span>
                            <span className="mx-2 text-fg-subtle">→</span>
                            {step.item.translation}
                          </p>
                          <p className="mt-1 text-micro text-fg-subtle">
                            Counted as needing review, so it comes back sooner.
                          </p>
                        </>
                      )}
                    </motion.div>
                  ) : (
                    <button
                      onClick={() => {
                        setHintOpen(true);
                        usedHint.current = true;
                      }}
                      className="flex min-h-[44px] items-center gap-2 rounded-pill px-3.5 text-label text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
                    >
                      <SparkIcon size={15} />
                      Need a hint?
                    </button>
                  )}
                </div>

                {/* Options */}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {step.options.map((opt) => {
                    const isAnswer = opt === answerFor(step);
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
                      <motion.button
                        key={opt}
                        variants={reduced ? staticVariants : answerFeedback}
                        animate={
                          state === 'wrong' ? 'wrong' : state === 'correct' ? 'correct' : 'idle'
                        }
                        onClick={() => choose(opt)}
                        disabled={!!picked}
                        className={cn(
                          'flex min-h-[56px] items-center justify-between gap-2 rounded-card px-4 text-left',
                          'transition-colors duration-200 cursor-pointer disabled:cursor-default',
                          state === 'idle' && 'bg-elevated hairline hover:border-line-strong',
                          state === 'correct' && 'border border-mastery/50 bg-mastery/15',
                          state === 'wrong' && 'border border-danger/50 bg-danger/15',
                          state === 'reveal' && 'border border-mastery/35 bg-mastery/10',
                          state === 'dim' && 'bg-elevated hairline opacity-45',
                        )}
                      >
                        <span className="text-body">{opt}</span>
                        {(state === 'correct' || state === 'reveal') && (
                          <CheckIcon size={17} className="shrink-0 text-mastery" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
  );
}

/** Presentation card for a brand-new word: everything needed to learn it. */
function TeachCard({
  step,
  locale,
  onNext,
}: {
  step: Extract<LessonStep, { kind: 'teach' }>;
  locale: string;
  onNext: () => void;
}) {
  const { item } = step;
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <Badge tone="primary" icon={<SparkIcon size={13} />}>
        New
      </Badge>

      <div>
        <p className="font-display text-display leading-tight">{item.term}</p>
        <p className="mt-1.5 font-mono text-label text-fg-muted">/{item.ipa}/</p>
      </div>

      <div className="w-full rounded-card bg-elevated px-4 py-3 hairline">
        <p className="text-micro uppercase tracking-widest text-fg-subtle">Means</p>
        <p className="mt-1 text-title">{item.translation}</p>
      </div>

      {/* The word in a real sentence — meaning learned in context, and hearable. */}
      {item.example && (
        <button
          onClick={() => void speak(item.example!.text, { locale, rate: 0.85 })}
          className="w-full rounded-card border border-primary/25 bg-primary/8 px-4 py-3 text-left transition-colors hover:border-primary/40 cursor-pointer"
        >
          <p className="flex items-center gap-2 text-micro uppercase tracking-widest text-fg-subtle">
            <SpeakerIcon size={13} /> In a sentence
          </p>
          <p className="mt-1 font-display text-lead text-fg">{item.example.text}</p>
          <p className="mt-0.5 text-label text-fg-muted">{item.example.translation}</p>
        </button>
      )}

      <Button
        variant="secondary"
        onClick={() => void speak(item.term, { locale, rate: 0.7 })}
        icon={<SpeakerIcon size={17} />}
      >
        Hear it slowly
      </Button>

      <Button size="lg" block onClick={onNext}>
        Got it
      </Button>
    </div>
  );
}
