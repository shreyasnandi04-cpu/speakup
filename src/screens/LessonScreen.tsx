import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LessonStoryStage } from '../components/LessonStoryStage';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  ArrowRightIcon,
  BrainIcon,
  CheckIcon,
  CloseIcon,
  CompassIcon,
  GemIcon,
  HeartIcon,
  LockIcon,
  SparkIcon,
  SpeakerIcon,
} from '../components/ui/Icons';
import { answerFeedback, popIn, riseIn, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { answerFor, buildLesson, type LessonStep } from '../engine/lesson';
import { lessonSceneFor, storyCueForStep, storyResultLine, type LessonScene } from '../engine/story';
import { CEFR_LABEL, LESSONS_PER_BAND, computeLessonTower, floorBand, type Floor } from '../engine/tower';
import { cn } from '../lib/cn';
import { speak, stopSpeaking } from '../lib/speech';
import { HEART_REFILL_GEMS, MAX_HEARTS, useHearts, useStore } from '../store';
import { announceSessionEnd } from '../lib/session';
import { PingCharacterArt } from '../components/PingCharacterArt';
import { Confetti } from '../components/ui/Confetti';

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

function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?¿¡;:]/g, '')
    .replace(/\s+/g, ' ');
}

const STORY_PHASES = [
  { label: 'Arrival', detail: 'Enter the scene', icon: CompassIcon },
  { label: 'Meet', detail: 'Hear the phrase', icon: SpeakerIcon },
  { label: 'Notice', detail: 'Understand the cue', icon: BrainIcon },
  { label: 'Reply', detail: 'Answer in context', icon: ArrowRightIcon },
  { label: 'Checkpoint', detail: 'Finish the moment', icon: LockIcon },
] as const;

function phaseForStep(kind: LessonStep['kind']): number {
  if (kind === 'teach') return 1;
  if (kind === 'produce') return 3;
  return 2;
}

export function LessonScreen() {
  const { level } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const introduced = useStore((s) => s.introduced);
  const markIntroduced = useStore((s) => s.markIntroduced);
  const completeLesson = useStore((s) => s.completeLesson);
  const answer = useStore((s) => s.answer);
  const loseHeart = useStore((s) => s.loseHeart);
  const incrementGems = useStore((s) => s.incrementGems);
  const { hearts } = useHearts();
  const lang = languageByCode(targetLang);

  const completedLessons = useStore((s) => s.completedLessons);
  const tower = useMemo(
    () => computeLessonTower(targetLang, skills, completedLessons),
    [targetLang, skills, completedLessons],
  );
  const floor = useMemo(
    () => tower.floors.find((f) => f.level === Number(level)) ?? tower.floors[0],
    [tower.floors, level],
  );
  const scene = useMemo(
    () => (floor ? lessonSceneFor(floor, lang.name) : null),
    [floor, lang.name],
  );

  // Built once per lesson so options do not reshuffle under the learner.
  const lesson = useMemo(
    () => (floor ? buildLesson(floor, introduced) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floor?.level],
  );

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedCorrect, setPickedCorrect] = useState<boolean | null>(null);
  const [produceDraft, setProduceDraft] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [tally, setTally] = useState({ correct: 0, total: 0 });
  const [done, setDone] = useState(false);
  const [tool, setTool] = useState<'outline' | 'words' | 'notes' | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  // Each new step brings the question card into view, under the sticky bar.
  // The first step starts at the top so the scene title is read first.
  useEffect(() => {
    if (index === 0) {
      window.scrollTo({ top: 0 });
      return;
    }
    questionRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [index, reduced]);
  const [notes, setNotes] = useState('');
  const shownAt = useRef(Date.now());
  const usedHint = useRef(false);
  const startedAt = useRef(Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);
  const perfectPaid = useRef(false);
  const [confetti, setConfetti] = useState(false);

  const step: LessonStep | undefined = lesson?.steps[index];

  useEffect(() => {
    setPicked(null);
    setPickedCorrect(null);
    setProduceDraft('');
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
    const checkpointPassed = tally.total > 0 && tally.correct / tally.total >= 0.8;
    if (done) {
      setElapsedMs(Date.now() - startedAt.current);
      announceSessionEnd();
    }
    if (done && lesson && floor && checkpointPassed) {
      markIntroduced(lesson.newWords.map((w) => w.id));
      completeLesson(targetLang, floor.level);
      setConfetti(true);
      // Perfect-lesson bonus, paid once per run.
      if (tally.correct === tally.total && !perfectPaid.current) {
        perfectPaid.current = true;
        incrementGems(10);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, floor?.level, targetLang, tally.correct, tally.total]);

  const wordBank = useMemo(() => {
    if (!lesson) return [];
    const unique = new Map<string, VocabItem>();
    lesson.steps.forEach((item) => unique.set(item.item.id, item.item));
    return [...unique.values()];
  }, [lesson]);

  if (!lesson || !floor || !scene) {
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
  const activePhase = done ? 4 : step ? phaseForStep(step.kind) : 4;
  const accuracy = tally.total ? tally.correct / tally.total : 1;
  const checkpointPassed = tally.total > 0 && accuracy >= 0.8;

  const openTool = (next: 'outline' | 'words' | 'notes') => {
    if (tool === next) {
      setTool(null);
      return;
    }
    if (next === 'words' && step && step.kind !== 'teach') usedHint.current = true;
    setTool(next);
  };


  const restartScene = () => {
    setIndex(0);
    setPicked(null);
    setPickedCorrect(null);
    setProduceDraft('');
    setHintOpen(false);
    setTally({ correct: 0, total: 0 });
    setDone(false);
    setTool('outline');
    usedHint.current = false;
    shownAt.current = Date.now();
    startedAt.current = Date.now();
    perfectPaid.current = false;
  };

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
    setPickedCorrect(correct);
    const credited = correct && !usedHint.current;
    setTally((t) => ({ correct: t.correct + (credited ? 1 : 0), total: t.total + 1 }));

    /*
      A hinted answer is recorded as a miss. The mastery model is meant to track
      recall, and "I read the answer off the screen" is not recall — counting it
      as success would inflate the model and push the item out of review.
    */
    answer(
      step.item.skillId,
      credited,
      Date.now() - shownAt.current,
      step.kind === 'produce' ? 'typed' : step.kind === 'listen' ? 'listening' : 'choice',
    );

    if (correct) window.setTimeout(advance, reduced ? 250 : 1050);
    else loseHeart();
  };

  const submitProduce = () => {
    if (picked || !step || step.kind !== 'produce' || !produceDraft.trim()) return;
    const response = produceDraft.trim();
    const correct = normalizeAnswer(response) === normalizeAnswer(answerFor(step));
    setPicked(response);
    setPickedCorrect(correct);
    const credited = correct && !usedHint.current;
    setTally((t) => ({ correct: t.correct + (credited ? 1 : 0), total: t.total + 1 }));
    answer(step.item.skillId, credited, Date.now() - shownAt.current, 'typed');
    if (correct) window.setTimeout(advance, reduced ? 250 : 1050);
    else loseHeart();
  };

  if (done) {
    return (
      <motion.div
        className="mx-auto grid w-full max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_272px]"
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
      >
        <Card>
          <Confetti active={confetti} onComplete={() => setConfetti(false)} />
          <div className="flex flex-col items-center gap-4 py-8 text-center sm:py-10">
            {checkpointPassed ? (
              <motion.div
                initial={reduced ? false : { scale: 0, y: 40 }}
                animate={reduced ? undefined : { scale: [0, 1.2, 0.95, 1], y: [40, -12, 0, 0] }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              >
                <motion.div
                  animate={reduced ? undefined : { y: [0, -10, 0] }}
                  transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 0.6, ease: 'easeOut' }}
                >
                  <PingCharacterArt action="celebrate" size={128} boosted reduced={!!reduced} />
                </motion.div>
              </motion.div>
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full bg-danger/15 text-danger">
                <LockIcon size={30} />
              </span>
            )}
            <div>
              <Badge tone={checkpointPassed ? 'mastery' : 'danger'}>
                {checkpointPassed ? 'Scene cleared' : 'Scene not cleared'}
              </Badge>
              <h2 className="mt-3 text-headline">
                {checkpointPassed ? `Scene ${floor.level} complete` : 'One more pass required'}
              </h2>
            </div>
            <p className="max-w-md text-body text-fg-muted">
              <span className="tnum">{tally.correct}</span> of{' '}
              <span className="tnum">{tally.total}</span> correct
              {lesson.newWords.length > 0 && (
                <>
                  {' · '}
                  <span className="tnum">{lesson.newWords.length}</span> new word
                  {lesson.newWords.length === 1 ? '' : 's'} covered
                </>
              )}
            </p>
            {checkpointPassed && tally.correct === tally.total && (
              <motion.div
                initial={reduced ? false : { scale: 0, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 12, delay: 0.5 }}
              >
                <Badge tone="warn" icon={<GemIcon size={13} />}>
                  Perfect lesson · +10 bonus gems
                </Badge>
              </motion.div>
            )}
            <div className="grid w-full max-w-md grid-cols-3 gap-2.5 text-left">
              {[
                { label: 'Accuracy', value: `${Math.round(accuracy * 100)}%`, tone: checkpointPassed ? 'text-mastery' : 'text-danger' },
                { label: 'Required', value: '80%', tone: 'text-primary' },
                {
                  label: 'Time',
                  value: `${Math.floor(elapsedMs / 60000)}:${String(Math.floor((elapsedMs % 60000) / 1000)).padStart(2, '0')}`,
                  tone: 'text-info',
                },
              ].map((t, i) => (
                <motion.div
                  key={t.label}
                  className="rounded-card bg-elevated px-3.5 py-3 hairline"
                  initial={reduced ? false : { opacity: 0, y: 24, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 20, delay: reduced ? 0 : 0.35 + i * 0.12 }}
                >
                  <p className="text-micro text-fg-subtle">{t.label}</p>
                  <p className={cn('tnum mt-1 font-display text-title font-semibold', t.tone)}>{t.value}</p>
                </motion.div>
              ))}
            </div>
            <p className="max-w-md text-label text-fg-muted">
              {checkpointPassed
                ? floor.level % LESSONS_PER_BAND === 0
                  ? `You completed the ${floor.band} chapter. The four-part ${floor.band} exam is ready.`
                  : storyResultLine(scene, true)
                : storyResultLine(scene, false)}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2.5">
              {checkpointPassed ? (
                <Button
                  onClick={() => navigate(floor.level % LESSONS_PER_BAND === 0 ? `/app/exam/${floor.band}` : `/app/lesson/${floor.level + 1}`)}
                  icon={<ArrowRightIcon size={17} />}
                >
                  {floor.level % LESSONS_PER_BAND === 0 ? `Open ${floor.band} exam` : 'Next scene'}
                </Button>
              ) : (
                <Button onClick={restartScene} icon={<BrainIcon size={17} />}>
                  Retry scene
                </Button>
              )}
              <Button variant="secondary" onClick={() => navigate('/app')}>
                Back to the path
              </Button>
            </div>
          </div>
        </Card>
        <StoryRail
          floor={floor}
          scene={scene}
          langName={lang.name}
          wordCount={wordBank.length}
          activePhase={4}
          stepCount={lesson.steps.length}
          strict
        />
      </motion.div>
    );
  }

  if (!step) return null;

  if (hearts <= 0) {
    return <OutOfHearts onLeave={() => navigate('/app')} onPractice={() => navigate('/app/play')} />;
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <LessonTopBar
        progress={progress}
        index={index}
        total={lesson.steps.length}
        hearts={hearts}
        onClose={() => navigate('/app')}
      />
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_272px]">
      <div className="min-w-0 space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">Lesson {floor.level}</Badge>
            <Badge tone="info">{scene.label}</Badge>
            <span className="text-micro text-fg-subtle">{floorBand(floor)} · {CEFR_LABEL[floorBand(floor)]}</span>
          </div>
          <h1 className="mt-2 text-title font-bold tracking-tight sm:text-headline">{scene.title}</h1>
          <p className="mt-1 max-w-2xl text-label text-fg-muted">{scene.opening}</p>
        </div>

        <LessonStoryStage
          scene={scene}
          step={step}
          progress={progress}
          activePhaseLabel={STORY_PHASES[activePhase].label}
          stepIndex={index}
          stepCount={lesson.steps.length}
        />

        <div ref={questionRef} className="scroll-mt-24">
        <Card>
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              variants={reduced ? staticVariants : riseIn}
              initial="hidden"
              animate="show"
              exit="exit"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-micro uppercase tracking-widest text-fg-subtle">{STORY_PHASES[activePhase].label}</p>
                  <p className="mt-1 text-label font-medium text-fg-muted">{storyCueForStep(scene, step)}</p>
                </div>
                <Badge tone="neutral">{step.kind === 'teach' ? scene.partner : 'Your turn'}</Badge>
              </div>

              {step.kind === 'teach' ? (
                <TeachCard step={step} locale={lang.locale} scene={scene} onNext={onTeachNext} />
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
                              onClick={() => void speak(step.item.term, { locale: lang.locale, rate: 0.85 })}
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

                  {/* A hint is allowed, but strict mode records it as assisted recall. */}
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
                                onClick={() => void speak(step.item.example!.text, { locale: lang.locale, rate: 0.85 })}
                                aria-label="Hear the example"
                                className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-pill bg-warn/20 text-warn cursor-pointer"
                              >
                                <SpeakerIcon size={14} />
                              </button>
                              <p className="font-display text-label text-fg">
                                {step.kind === 'produce' ? maskExample(step.item.example.text, step.item.term) : step.item.example.text}
                              </p>
                            </div>
                            <p className="mt-1.5 text-micro text-fg-subtle">Example clue only. This attempt will be reviewed sooner.</p>
                          </>
                        ) : (
                          <>
                            <p className="text-label"><span className="font-medium">{step.item.term}</span><span className="mx-2 text-fg-subtle">→</span>{step.item.translation}</p>
                            <p className="mt-1 text-micro text-fg-subtle">Answer revealed. This attempt is assisted.</p>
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

                  {step.kind === 'produce' ? (
                    <form
                      className="flex flex-col gap-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        submitProduce();
                      }}
                    >
                      <label htmlFor="lesson-produce-answer" className="text-label font-medium text-fg-muted">
                        Type the target-language answer
                      </label>
                      <input
                        id="lesson-produce-answer"
                        value={produceDraft}
                        onChange={(event) => setProduceDraft(event.target.value)}
                        disabled={!!picked}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="Write what you remember"
                        className={cn(
                          'min-h-[56px] w-full rounded-card bg-elevated px-4 text-body text-fg outline-none hairline placeholder:text-fg-subtle focus-visible:border-primary',
                          pickedCorrect === true && 'border-mastery bg-mastery/12',
                          pickedCorrect === false && 'border-danger bg-danger/12',
                        )}
                      />
                      <Button type="submit" disabled={!produceDraft.trim() || !!picked}>
                        Check answer
                      </Button>
                    </form>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {step.options.map((opt) => {
                      const isAnswer = opt === answerFor(step);
                      const state = !picked
                        ? 'idle'
                        : opt === picked
                          ? isAnswer ? 'correct' : 'wrong'
                          : isAnswer ? 'reveal' : 'dim';
                      return (
                        <motion.button
                          key={opt}
                          variants={reduced ? staticVariants : answerFeedback}
                          animate={state === 'wrong' ? 'wrong' : state === 'correct' ? 'correct' : 'idle'}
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
                          {(state === 'correct' || state === 'reveal') && <CheckIcon size={17} className="shrink-0 text-mastery" />}
                        </motion.button>
                      );
                      })}
                    </div>
                  )}

                  {picked && pickedCorrect === false && (
                    <motion.div
                      initial={reduced ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-danger/10 px-3.5 py-3"
                      role="alert"
                    >
                      <div>
                        <p className="text-label font-medium text-fg">Not yet. This step stays locked.</p>
                        <p className="mt-0.5 text-micro text-fg-muted">Try again until the answer is recalled correctly.</p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => { setPicked(null); setPickedCorrect(null); }} icon={<BrainIcon size={15} />}>
                        Try again
                      </Button>
                    </motion.div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </Card>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant={tool === 'outline' ? 'secondary' : 'ghost'} icon={<CompassIcon size={15} />} onClick={() => openTool('outline')}>
            Scene
          </Button>
          <Button size="sm" variant={tool === 'words' ? 'secondary' : 'ghost'} icon={<BrainIcon size={15} />} onClick={() => openTool('words')}>
            Word bank
          </Button>
          <Button size="sm" variant={tool === 'notes' ? 'secondary' : 'ghost'} icon={<SparkIcon size={15} />} onClick={() => openTool('notes')}>
            Notes
          </Button>
        </div>

        {tool === 'outline' && (
          <Card className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-title">{scene.location}</h2>
                <p className="mt-1 max-w-2xl text-label text-fg-muted">{scene.mission}</p>
              </div>
              <Badge tone="primary">{scene.role}</Badge>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-card bg-elevated px-3.5 py-3 hairline">
                <p className="text-micro text-fg-subtle">Partner</p>
                <p className="mt-1 text-label font-semibold text-fg">{scene.partner}</p>
              </div>
              {scene.beatLabels.map((beat, beatIndex) => (
                <div key={beat} className="rounded-card bg-elevated px-3.5 py-3 hairline">
                  <p className="text-micro text-fg-subtle">Beat {beatIndex + 1}</p>
                  <p className="mt-1 text-label font-semibold text-fg">{beat}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tool === 'words' && (
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title">Scene word bank</h2>
                <p className="mt-1 text-label text-fg-muted">These are the words the scene can ask from you.</p>
              </div>
              <Badge tone="neutral">{wordBank.length} words</Badge>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {wordBank.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-card bg-elevated px-3 py-2.5 hairline">
                  <div className="min-w-0">
                    <p className="font-display text-label text-fg">{item.term}</p>
                    <p className="mt-0.5 text-micro text-fg-muted">{item.translation}</p>
                  </div>
                  <button
                    onClick={() => void speak(item.term, { locale: lang.locale, rate: 0.85 })}
                    aria-label={`Hear ${item.term}`}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-pill text-fg-subtle transition-colors hover:bg-bg hover:text-fg cursor-pointer"
                  >
                    <SpeakerIcon size={15} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tool === 'notes' && (
          <Card className="p-4">
            <label htmlFor="scene-notes" className="text-title font-medium text-fg">Story notes</label>
            <p className="mt-1 text-label text-fg-muted">Write one useful phrase or rule from this scene.</p>
            <textarea
              id="scene-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Example: use this phrase when..."
              rows={4}
              className="mt-3 w-full resize-y rounded-card bg-elevated px-3.5 py-3 text-label text-fg outline-none hairline placeholder:text-fg-subtle focus-visible:border-primary"
            />
          </Card>
        )}

      </div>
      <StoryRail
        floor={floor}
        scene={scene}
        langName={lang.name}
        wordCount={wordBank.length}
        activePhase={activePhase}
        stepCount={lesson.steps.length}
        strict
      />
      </div>
    </div>
  );
}

function LessonTopBar({
  progress,
  index,
  total,
  hearts,
  onClose,
}: {
  progress: number;
  index: number;
  total: number;
  hearts: number;
  onClose: () => void;
}) {
  return (
    <div className="glass-nav sticky top-3 z-20 flex items-center gap-3 rounded-pill px-2 py-1.5 sm:gap-4">
      <button
        onClick={onClose}
        aria-label="Leave lesson"
        className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-fg-muted transition-colors hover:bg-elevated hover:text-fg"
      >
        <CloseIcon size={18} />
      </button>
      <div
        className="h-3 flex-1 overflow-hidden rounded-full bg-elevated hairline"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index}
        aria-label="Lesson progress"
      >
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={false}
          animate={{ width: `${Math.max(progress * 100, 2)}%` }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <span className="tnum hidden text-micro font-semibold text-fg-muted sm:inline">
        {index}/{total}
      </span>
      <HeartsRow hearts={hearts} />
    </div>
  );
}

function StoryRail({
  floor,
  scene,
  langName,
  wordCount,
  activePhase,
  stepCount,
  strict,
}: {
  floor: Floor;
  scene: LessonScene;
  langName: string;
  wordCount: number;
  activePhase: number;
  stepCount: number;
  strict: boolean;
}) {
  return (
    <aside className="hidden lg:sticky lg:top-24 lg:block">
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-micro uppercase tracking-widest text-fg-subtle">Story map</p>
            <Badge tone="info" icon={<LockIcon size={11} />}>{floorBand(floor)} track</Badge>
          </div>
          <h2 className="mt-2 text-title">{langName} · {scene.location}</h2>
          <p className="mt-1 text-label text-fg-muted">{scene.role} with {scene.partner}</p>
          <p className="mt-0.5 text-micro text-fg-subtle">{wordCount} words · {stepCount} steps</p>
        </div>

        <div className="divide-y divide-line/70">
          {STORY_PHASES.map((phase, phaseIndex) => {
            const complete = phaseIndex < activePhase;
            const active = phaseIndex === activePhase;
            const Icon = phase.icon;
            return (
              <div
                key={phase.label}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 transition-colors',
                  active && 'bg-primary/8',
                  complete && 'text-fg',
                  !active && !complete && 'text-fg-subtle',
                )}
              >
                <span
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-lg hairline',
                    complete && 'bg-mastery/12 text-mastery border-mastery/25',
                    active && 'bg-primary/12 text-primary border-primary/30',
                    !active && !complete && 'bg-elevated text-fg-subtle',
                  )}
                >
                  {complete ? <CheckIcon size={15} strokeWidth={2.5} /> : <Icon size={15} />}
                </span>
                <div className="min-w-0">
                  <p className={cn('text-label font-medium', active && 'text-fg')}>{phase.label}</p>
                  <p className="mt-0.5 text-micro text-fg-subtle">{phase.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-line bg-elevated/40 px-4 py-4">
          <div className="flex items-center gap-2 text-label font-medium text-fg">
            <BrainIcon size={15} className="text-primary" />
            Story skills
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {['Read', 'Write', 'Listen', 'Speak'].map((skill) => (
              <span key={skill} className="rounded-lg bg-bg/45 px-2 py-2 text-center text-micro text-fg-muted hairline">
                {skill}
              </span>
            ))}
          </div>
          <p className="mt-3 text-micro leading-relaxed text-fg-subtle">
            {strict
              ? 'Hints count as assisted recall. Clear the 80% checkpoint before the exam opens.'
              : 'Every skill contributes to your final course result.'}
          </p>
        </div>
      </Card>
    </aside>
  );
}

/** Presentation card for a brand-new word: everything needed to learn it. */
function TeachCard({
  step,
  locale,
  scene,
  onNext,
}: {
  step: Extract<LessonStep, { kind: 'teach' }>;
  locale: string;
  scene: LessonScene;
  onNext: () => void;
}) {
  const { item } = step;
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <Badge tone="primary" icon={<SparkIcon size={13} />}>
        Scene phrase
      </Badge>

      <div>
        <p className="font-display text-display leading-tight">{item.term}</p>
        <p className="mt-1.5 font-mono text-label text-fg-muted">/{item.ipa}/</p>
        <p className="mt-2 text-label text-fg-muted">
          {scene.partner} uses this at the {scene.location.toLocaleLowerCase()}.
        </p>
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

/** Five hearts; a lost one shrinks, spins and turns grey. */
function HeartsRow({ hearts }: { hearts: number }) {
  const reduced = useReducedMotion();
  return (
    <div className="flex shrink-0 items-center gap-0.5 pr-2" aria-label={`${hearts} of ${MAX_HEARTS} hearts`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => {
        const full = i < hearts;
        return (
          <motion.span
            key={i}
            animate={reduced ? undefined : full ? { scale: 1, rotate: 0 } : { scale: [1, 1.5, 0.8], rotate: [0, -20, 0] }}
            transition={{ duration: 0.45 }}
            className={full ? 'text-danger' : 'text-fg-subtle/40'}
          >
            <HeartIcon size={18} filled={full} />
          </motion.span>
        );
      })}
    </div>
  );
}

function formatWait(ms: number) {
  const m = Math.ceil(ms / 60000);
  return m <= 1 ? 'less than a minute' : `${m} minutes`;
}

/** Duolingo's "out of hearts" wall: wait, refill with gems, or practise. */
function OutOfHearts({ onLeave, onPractice }: { onLeave: () => void; onPractice: () => void }) {
  const reduced = useReducedMotion();
  const gems = useStore((s) => s.gems);
  const refillHearts = useStore((s) => s.refillHearts);
  const { nextInMs } = useHearts();
  const canAfford = gems >= HEART_REFILL_GEMS;

  return (
    <Card className="mx-auto w-full max-w-lg">
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <motion.div
          className="text-danger"
          initial={reduced ? false : { scale: 0.4, rotate: -20 }}
          animate={reduced ? undefined : { scale: [0.4, 1.2, 1], rotate: [-20, 10, 0] }}
          transition={{ duration: 0.7 }}
        >
          <motion.div
            animate={reduced ? undefined : { scale: [1, 0.92, 1] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            <HeartIcon size={84} strokeWidth={1.4} />
          </motion.div>
        </motion.div>
        <div>
          <h2 className="text-headline">You ran out of hearts</h2>
          <p className="mt-2 text-body text-fg-muted">
            Mistakes in lessons cost a heart. {nextInMs !== null && `Next heart in ${formatWait(nextInMs)}.`}
          </p>
        </div>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-2.5">
          <Button onClick={() => refillHearts()} disabled={!canAfford} icon={<GemIcon size={16} />}>
            Refill for {HEART_REFILL_GEMS} gems
          </Button>
          <Button variant="secondary" onClick={onPractice}>
            Practise to earn a heart
          </Button>
          <Button variant="ghost" onClick={onLeave}>
            Back to the path
          </Button>
        </div>
        {!canAfford && (
          <p className="text-micro text-fg-subtle">You have {gems} gems. Practice games earn gems too.</p>
        )}
      </div>
    </Card>
  );
}
