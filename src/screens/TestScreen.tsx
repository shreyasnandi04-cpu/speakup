import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExamParts } from '../components/ExamParts';
import { Confetti } from '../components/ui/Confetti';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckIcon, CloseIcon, MicIcon, SpeakerIcon } from '../components/ui/Icons';
import { duration, ease, popIn, riseIn, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { computeTower } from '../engine/tower';
import { fogAt } from '../engine/fog';
import {
  buildTest,
  correctAnswer,
  EXAM_PARTS,
  PART_PASS_MARK,
  partFor,
  promptFor,
  SPOKEN_PASS_MARK,
  TEST_PASS_MARK,
  type Test,
  type TestQuestion,
} from '../engine/test';
import { cn } from '../lib/cn';
import { playFailure, playSuccess } from '../lib/audio';
import { recordWhile, saveClip } from '../lib/portfolio';
import { similarity, speak, speechRecognitionSupported, stopSpeaking, useSpeechRecognition } from '../lib/speech';
import { useStore } from '../store';

/**
 * A level test — an exam, not a lesson.
 *
 * No hints, no per-question reveal: you complete the floor's skill test, then get graded. Every
 * answer feeds the mastery model under exam conditions (choice params, no help),
 * so passing the test is genuinely what pushes the floor over the certification
 * line rather than a cosmetic pass/fail laid on top.
 */
export function TestScreen() {
  const { level } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const answer = useStore((s) => s.answer);
  const recordTestPass = useStore((s) => s.recordTestPass);
  const lang = languageByCode(targetLang);

  const passedTests = useStore((s) => s.passedTests);
  const tower = useMemo(() => computeTower(targetLang, skills, passedTests), [targetLang, skills, passedTests]);
  const floor = useMemo(
    () => tower.floors.find((f) => f.level === Number(level)),
    [tower.floors, level],
  );

  /*
    An exam must not change once it has begun.

    `floor` is recomputed whenever `skills` changes — and submitting answers
    changes `skills` — so a useMemo keyed on `floor` rebuilt the entire test
    (new random questions) the instant you pressed Submit. Every stored answer
    was keyed to a question id that no longer existed, so a correct paper graded
    as all-wrong. Freeze the built test once per (language, level) instead: the
    same ten questions you sat are the ten that get graded.
  */
  const frozen = useRef<{ key: string; test: Test | null } | null>(null);
  const testKey = `${targetLang}.${level}`;
  if (!frozen.current || frozen.current.key !== testKey) {
    frozen.current = { key: testKey, test: floor ? buildTest(floor, targetLang) : null };
  }
  const test = frozen.current.test;

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const shownAt = useRef(Date.now());
  const scored = useRef(false);

  const q: TestQuestion | undefined = test?.questions[index];

  // The Fog: the higher the floor, the faster the prompt is spoken.
  const fog = useMemo(
    () => fogAt(floor?.level ?? 1, tower.height),
    [floor?.level, tower.height],
  );

  const recognition = useSpeechRecognition(lang.locale);
  const [listening, setListening] = useState(false);
  const recStop = useRef<{ stop: boolean } | null>(null);
  const recTake = useRef<Promise<Blob | null> | null>(null);
  const [best, setBest] = useState<{ blob: Blob | null; transcript: string; score: number } | null>(null);

  /*
    Repair — the dimension nothing else measures.

    Being misunderstood is a conversational event, not a failure: the NPC says
    "…huh?" and you rephrase, exactly as a real listener would. Recovering from
    that is the single most useful real-world speaking skill, so a first miss
    costs nothing and a successful second attempt is counted and celebrated
    rather than quietly forgiven.
  */
  const [huh, setHuh] = useState(false);
  const [repairs, setRepairs] = useState(0);
  /** Real time-to-answer per question, for the latency dimension. */
  const latencies = useRef(new Map<string, number>());

  useEffect(() => {
    shownAt.current = Date.now();
    setHuh(false);
    if (q?.kind === 'listen') {
      const t = window.setTimeout(
        () => void speak(q.item.term, { locale: lang.locale, rate: fog.rate }),
        300,
      );
      return () => window.clearTimeout(t);
    }
  }, [index, q, lang.locale, fog.rate]);

  useEffect(() => {
    setDraft(q ? answers[q.id] ?? '' : '');
    // Reset only when the question changes, not while the learner is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => () => stopSpeaking(), []);

  // All hooks run unconditionally (rules of hooks); the empty-test guard is below.
  const results = useMemo(
    () =>
      (test?.questions ?? []).map((question) => {
        const given = answers[question.id];
        // Spoken answers are graded on being understood, not on matching a
        // string — anything above the intelligibility bar counts.
        const correct =
          question.kind === 'speak'
            ? Boolean(given) && similarity(given, correctAnswer(question)) >= SPOKEN_PASS_MARK
            : given === correctAnswer(question);
        return { question, given, correct };
      }),
    [test, answers],
  );

  // The test is a gate, not a shortcut: it opens only for an unlocked level
  // whose lesson has been worked (or a completed level being re-tested). This
  // holds even against a directly-typed /app/test/N URL.
  const notStarted = !!floor && !floor.started && !floor.complete;
  if (!test || !floor || floor.locked || notStarted) {
    return (
      <Card>
        <div className="py-14 text-center">
          <p className="text-body text-fg-muted">
            {floor?.locked
              ? 'This level is locked. Pass the level below to unlock its test.'
              : notStarted
                ? "Work this level's lesson first — the test opens once you have."
                : 'No test available for this level.'}
          </p>
          <Button size="sm" className="mt-4" onClick={() => navigate('/app')}>
            Back to the path
          </Button>
        </div>
      </Card>
    );
  }

  const correctCount = results.filter((r) => r.correct).length;
  const score = test.questions.length ? correctCount / test.questions.length : 0;
  const partScores = EXAM_PARTS.map((part) => {
    const partResults = results.filter((result) => partFor(result.question.kind) === part.id);
    const correct = partResults.filter((result) => result.correct).length;
    return { ...part, correct, total: partResults.length, score: partResults.length ? correct / partResults.length : 0 };
  });
  const testedPartScores = partScores.filter((part) => part.total > 0);
  const passed = score >= test.passMark && testedPartScores.every((part) => part.score >= PART_PASS_MARK);
  const allAnswered = test.questions.every((question) => answers[question.id] !== undefined);

  // Record every answer to the mastery model, once, at submit. On a pass, the
  // level is recorded in the gate ledger — that is what unlocks the next level.
  const kindOf = (k: TestQuestion['kind']) =>
    k === 'speak' ? 'speech' : k === 'produce' ? 'typed' : k === 'listen' ? 'listening' : 'choice';

  const submit = () => {
    if (scored.current) return;
    scored.current = true;
    for (const r of results) {
      // Real time-to-answer, not a constant — latency is a scored dimension,
      // and the pacing model was being fed the same 5s for every question.
      const ms = latencies.current.get(r.question.id) ?? 5000;
      answer(r.question.item.skillId, r.correct, ms, kindOf(r.question.kind));
    }
    if (passed) {
      recordTestPass(targetLang, floor.level);
      playSuccess();
      // Pin the best take of a cleared Gatekeeper to this floor, forever.
      if (test.isGatekeeper && best?.blob) {
        void saveClip({
          id: `${targetLang}.${floor.level}`,
          lang: targetLang,
          level: floor.level,
          blob: best.blob,
          transcript: best.transcript,
          score: best.score,
          at: Date.now(),
        });
      }
    } else {
      playFailure();
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <motion.div
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
        className="mx-auto w-full max-w-xl"
      >
        <Card>
          {passed && <Confetti active />}
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <span
              className={cn(
                'grid h-16 w-16 place-items-center rounded-full',
                passed ? 'bg-mastery/15 text-mastery' : 'bg-warn/15 text-warn',
              )}
            >
              {passed ? <CheckIcon size={32} strokeWidth={2.5} /> : <CloseIcon size={30} />}
            </span>
            <h2 className="text-headline">
              {passed
                ? test.isGatekeeper
                  ? `Floor ${floor.level} anchored`
                  : `Level ${floor.level} certified`
                : 'Not passed — yet'}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge tone={passed ? 'mastery' : 'warn'}>
                <span className="tnum">{Math.round(score * 100)}%</span>
              </Badge>
              {/* Repair is a result worth showing, not a mistake to hide. */}
              {repairs > 0 && (
                <Badge tone="info">
                  <span className="tnum">{repairs}</span> repair{repairs === 1 ? '' : 's'}
                </Badge>
              )}
              <span className="text-label text-fg-muted">
                pass mark {Math.round(TEST_PASS_MARK * 100)}%
              </span>
            </div>
            <div className="grid w-full max-w-md grid-cols-1 gap-2 text-left sm:grid-cols-2">
              {testedPartScores.map((part) => (
                <div key={part.id} className={cn('rounded-card px-2.5 py-2 hairline', part.score >= PART_PASS_MARK ? 'border-mastery/30 bg-mastery/8' : 'border-danger/30 bg-danger/8')}>
                  <p className="text-micro text-fg-subtle">{part.label}</p>
                  <p className={cn('mt-1 font-display text-label font-semibold', part.score >= PART_PASS_MARK ? 'text-mastery' : 'text-danger')}>
                    {Math.round(part.score * 100)}%
                  </p>
                </div>
              ))}
            </div>
            <p className="max-w-sm text-label text-fg-muted">
              {passed
                ? `${floor.title} was completed under strict scoring. That floor is now certified.`
                : 'The ones you missed have been pushed up your review queue. Practise, then retake.'}
            </p>
          </div>

          {/* Answer review — an exam should show what you got wrong. */}
          <ul className="mt-2 flex flex-col gap-2">
            {results.map((r) => (
              <li
                key={r.question.id}
                className={cn(
                  'flex items-center gap-3 rounded-card px-3.5 py-2.5 hairline',
                  r.correct ? 'border-mastery/30 bg-mastery/8' : 'border-danger/30 bg-danger/8',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full',
                    r.correct ? 'bg-mastery/20 text-mastery' : 'bg-danger/20 text-danger',
                  )}
                >
                  {r.correct ? <CheckIcon size={15} strokeWidth={2.5} /> : <CloseIcon size={14} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-label">
                  <span className="font-medium">{r.question.item.term}</span>
                  <span className="mx-2 text-fg-subtle">→</span>
                  {r.question.item.translation}
                </span>
                {!r.correct && r.given && (
                  <span className="shrink-0 text-micro text-danger line-through">{r.given}</span>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => navigate('/app')}>Back to the path</Button>
            {!passed && (
              <Button
                variant="secondary"
                onClick={() => {
                  scored.current = false;
                  setAnswers({});
                  setSubmitted(false);
                  setIndex(0);
                }}
              >
                Retake
              </Button>
            )}
          </div>
        </Card>
      </motion.div>
    );
  }

  if (!q) return null;

  const choose = (option: string) => {
    setAnswers((a) => ({ ...a, [q.id]: option }));
    // Auto-advance, but the last question waits so it does not skip the submit.
    if (index + 1 < test.questions.length) {
      window.setTimeout(() => setIndex((i) => i + 1), reduced ? 0 : 200);
    }
  };

  const commitTyped = () => {
    if (!draft.trim()) return;
    setAnswers((a) => ({ ...a, [q.id]: draft.trim() }));
    if (index + 1 < test.questions.length) setIndex((i) => i + 1);
  };

  const startSpeaking = () => {
    setListening(true);
    recognition.start();
    const signal = { stop: false };
    recStop.current = signal;
    recTake.current = recordWhile(signal);
  };

  const stopSpeakingTurn = async () => {
    setListening(false);
    recognition.stop();
    const heard = (recognition.transcript || recognition.interim).trim();

    if (recStop.current) recStop.current.stop = true;
    const blob = await (recTake.current ?? Promise.resolve(null));
    recStop.current = null;
    recTake.current = null;
    recognition.setTranscript('');

    // Keep the strongest take for the portfolio — one clip per floor.
    const s = heard ? similarity(heard, correctAnswer(q)) : 0;
    setBest((prev) => (prev && prev.score >= s ? prev : { blob, transcript: heard, score: s }));

    // First miss buys a rephrase instead of a mark against you.
    if (s < SPOKEN_PASS_MARK && !huh) {
      setHuh(true);
      return;
    }

    if (huh && s >= SPOKEN_PASS_MARK) setRepairs((r) => r + 1);
    setHuh(false);
    latencies.current.set(q.id, Date.now() - shownAt.current);
    setAnswers((a) => ({ ...a, [q.id]: heard }));

    if (index + 1 < test.questions.length) {
      window.setTimeout(() => setIndex((i) => i + 1), reduced ? 0 : 300);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {/* Exam header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/app')}
          aria-label="Leave test"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
        >
          <CloseIcon size={18} />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-elevated">
          <motion.div
            className="h-full rounded-full bg-primary"
            animate={{ width: `${((index + (answers[q.id] ? 1 : 0)) / test.questions.length) * 100}%` }}
            transition={{ duration: duration.base, ease: ease.out }}
          />
        </div>
        <Badge tone={test.isGatekeeper ? 'danger' : 'warn'}>
          {test.isGatekeeper ? 'Gatekeeper' : 'Exam'} · {index + 1}/{test.questions.length}
        </Badge>
      </div>

      <ExamParts active={partFor(q?.kind ?? 'recall')} />

      <Card>
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            variants={reduced ? staticVariants : riseIn}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            <p className="mb-4 text-label font-medium text-fg-muted">{promptFor(q)}</p>

            {/* Prompt — no hint control anywhere; this is an exam. */}
            <div className="mb-6 flex flex-col items-center gap-2 rounded-card bg-elevated px-4 py-7 hairline">
              {q.kind === 'listen' ? (
                <button
                  onClick={() => void speak(q.item.term, { locale: lang.locale, rate: fog.rate })}
                  aria-label="Play audio again"
                  className="grid h-20 w-20 cursor-pointer place-items-center rounded-full bg-primary/15 text-primary hairline border-primary/30"
                >
                  <SpeakerIcon size={30} />
                </button>
              ) : q.kind === 'speak' ? (
                <>
                  <p className="font-display text-headline">{q.item.term}</p>
                  {/* Captions fade with altitude — at the top you get the meaning only. */}
                  <p
                    className="text-label text-fg-muted transition-opacity"
                    style={{ opacity: Math.max(0.15, fog.captions) }}
                  >
                    {q.item.translation}
                  </p>
                </>
              ) : (
                <p className="font-display text-headline">
                  {q.kind === 'produce' ? q.item.translation : q.item.term}
                </p>
              )}
            </div>

            {q.kind === 'speak' ? (
              <div className="flex flex-col items-center gap-3">
                {!speechRecognitionSupported() ? (
                  <p className="text-center text-label text-fg-muted">
                    This speaking section needs speech recognition — open SpeakUp in Chrome or Edge
                    to complete the exam.
                  </p>
                ) : (
                  <>
                    <button
                      onClick={() => (listening ? void stopSpeakingTurn() : startSpeaking())}
                      aria-label={listening ? 'Stop and submit answer' : 'Start speaking'}
                      className={cn(
                        'grid h-24 w-24 cursor-pointer place-items-center rounded-full transition-colors',
                        listening
                          ? 'bg-danger/20 text-danger border border-danger/40'
                          : 'bg-primary/15 text-primary hairline border-primary/30',
                      )}
                    >
                      <MicIcon size={34} />
                    </button>
                    <p
                      className={cn(
                        'min-h-[1.5rem] text-center text-label',
                        huh && !listening ? 'text-warn' : 'text-fg-muted',
                      )}
                    >
                      {listening
                        ? recognition.transcript || recognition.interim || 'Listening…'
                        : huh
                          ? '…huh? Say that again, differently.'
                          : answers[q.id]
                            ? `Heard: ${answers[q.id]}`
                            : 'Tap the mic and say it'}
                    </p>
                  </>
                )}
              </div>
            ) : q.kind === 'produce' && q.typed ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  commitTyped();
                }}
                className="flex flex-col items-center gap-3"
              >
                <input
                  autoFocus
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Write the answer…"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="w-full max-w-sm rounded-card bg-elevated px-4 py-3 text-center text-lead text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary"
                />
                <p className="text-micro text-fg-subtle">Writing is typed in every exam. No options.</p>
                <Button type="submit" disabled={!draft.trim()}>
                  {index + 1 < test.questions.length ? 'Continue' : 'Finish answers'}
                </Button>
              </form>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const chosen = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => choose(opt)}
                      className={cn(
                        'flex min-h-[56px] items-center rounded-card px-4 text-left text-body',
                        'transition-colors duration-200 cursor-pointer',
                        chosen
                          ? 'border border-primary bg-primary/15'
                          : 'bg-elevated hairline hover:border-line-strong',
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </Card>

      {/* Navigation between questions, and submit once all answered. */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          Back
        </Button>

        {/* No skip: every question in this floor skill must be completed. */}
        {index + 1 < test.questions.length ? (
          <span className="text-micro text-fg-subtle">Complete this floor to continue</span>
        ) : (
          <Button size="sm" onClick={submit} disabled={!allAnswered}>
            {allAnswered ? 'Submit test' : 'Answer all to submit'}
          </Button>
        )}
      </div>
    </div>
  );
}
