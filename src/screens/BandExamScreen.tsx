import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Confetti } from '../components/ui/Confetti';
import { CheckIcon, CloseIcon, SpeakerIcon } from '../components/ui/Icons';
import { duration, ease, popIn, riseIn, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { CEFR_LABEL } from '../engine/tower';
import type { CefrLevel } from '../engine/mastery';
import {
  BAND_MAX_ATTEMPTS,
  bandExamStatus,
  bandsWithContent,
  buildBandExam,
  levelsUpToBand,
} from '../engine/bandexam';
import { correctAnswer, promptFor, type Test, type TestQuestion } from '../engine/test';
import { cn } from '../lib/cn';
import { playFailure, playSuccess } from '../lib/audio';
import { speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';

/** Typed answers are checked leniently: fold umlauts, strip a leading article. */
function normalizeDe(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[.,!?;:]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|zum|zur|sich|ich)\s+/, '')
    .trim();
}

function gradeAnswer(q: TestQuestion, given: string | undefined): boolean {
  if (given == null) return false;
  if (q.kind === 'produce' && q.typed) return normalizeDe(given) === normalizeDe(correctAnswer(q));
  return given === correctAnswer(q);
}

/**
 * A CEFR band exam — cumulative and a bit harder. Passing it clears the whole
 * band (and everything below) in one go, so you never have to grind a test on
 * every single level. Reading, listening and writing here; speaking stays with
 * the per-level Gatekeepers.
 */
export function BandExamScreen() {
  const { band: bandParam } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const recordBandPass = useStore((s) => s.recordBandPass);
  const recordBandFail = useStore((s) => s.recordBandFail);
  const clearedBands = useStore((s) => s.clearedBands);
  const bandFails = useStore((s) => s.bandFails);
  const introduced = useStore((s) => s.introduced);
  const lang = languageByCode(targetLang);

  const band = (bandParam ?? '') as CefrLevel;
  const contentBands = useMemo(() => bandsWithContent(targetLang), [targetLang]);
  const status = bandExamStatus(targetLang, band, {
    contentBands,
    clearedBands,
    bandFails,
    introduced,
  }).status;

  // Freeze the exam once per (language, band) — never rebuild it on submit.
  const frozen = useRef<{ key: string; test: Test | null } | null>(null);
  const key = `${targetLang}.${band}`;
  if (!frozen.current || frozen.current.key !== key) {
    const valid = contentBands.includes(band) && (status === 'available');
    frozen.current = { key, test: valid ? buildBandExam(targetLang, band) : null };
  }
  const test = frozen.current.test;

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [draft, setDraft] = useState('');
  const scored = useRef(false);

  const q = test?.questions[index];

  // Pre-fill the typed box when moving between questions (e.g. tapping Back).
  useEffect(() => {
    setDraft(answers[test?.questions[index]?.id ?? ''] ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (q?.kind === 'listen') {
      const t = window.setTimeout(() => void speak(q.item.term, { locale: lang.locale, rate: 0.9 }), 300);
      return () => window.clearTimeout(t);
    }
  }, [index, q, lang.locale]);
  useEffect(() => () => stopSpeaking(), []);

  const results = useMemo(
    () =>
      (test?.questions ?? []).map((question) => ({
        question,
        given: answers[question.id],
        correct: gradeAnswer(question, answers[question.id]),
      })),
    [test, answers],
  );

  if (!test) {
    return (
      <Card>
        <div className="py-14 text-center">
          <p className="text-body text-fg-muted">
            {status === 'cleared'
              ? `You've already cleared the ${band} exam.`
              : status === 'locked-out'
                ? `The ${band} exam is locked after ${BAND_MAX_ATTEMPTS} misses. Finish the ${band} lessons to reopen it.`
                : status === 'coming-soon'
                  ? `${band} content is coming soon.`
                  : 'Clear a lower band first, or finish this band’s lessons to unlock its exam.'}
          </p>
          <Button size="sm" className="mt-4" onClick={() => navigate('/app/tests')}>
            Back to tests
          </Button>
        </div>
      </Card>
    );
  }

  const correctCount = results.filter((r) => r.correct).length;
  const score = test.questions.length ? correctCount / test.questions.length : 0;
  const passed = score >= test.passMark;
  const allAnswered = test.questions.every((question) => answers[question.id] !== undefined);

  const submit = () => {
    if (scored.current) return;
    scored.current = true;
    for (const r of results) {
      answer(r.question.item.skillId, r.correct, 5000, r.question.kind === 'produce' ? 'typed' : 'choice');
    }
    if (score >= test.passMark) {
      recordBandPass(targetLang, band, levelsUpToBand(targetLang, band));
      playSuccess();
    } else {
      recordBandFail(targetLang, band);
      playFailure();
    }
    setSubmitted(true);
  };

  if (submitted) {
    const clearedNow = levelsUpToBand(targetLang, band).length;
    return (
      <motion.div variants={reduced ? staticVariants : popIn} initial="hidden" animate="show" className="mx-auto w-full max-w-xl">
        <Card>
          {passed && <Confetti active />}
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <span className={cn('grid h-16 w-16 place-items-center rounded-full', passed ? 'bg-mastery/15 text-mastery' : 'bg-warn/15 text-warn')}>
              {passed ? <CheckIcon size={32} strokeWidth={2.5} /> : <CloseIcon size={30} />}
            </span>
            <h2 className="text-headline">
              {passed ? `${band} cleared!` : 'Not passed — yet'}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge tone={passed ? 'mastery' : 'warn'}>
                <span className="tnum">{Math.round(score * 100)}%</span>
              </Badge>
              <span className="text-label text-fg-muted">pass mark {Math.round(test.passMark * 100)}%</span>
            </div>
            <p className="max-w-sm text-label text-fg-muted">
              {passed
                ? `Test-out complete — ${clearedNow} level${clearedNow === 1 ? '' : 's'} up to ${band} are now cleared. Straight on to the next band.`
                : `The ${band} exam is cumulative and strict. Revise, then try again — you can also drop back and clear it level by level.`}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => navigate('/app/tests')}>Back to tests</Button>
            {passed && <Button variant="secondary" onClick={() => navigate('/app')}>See the path</Button>}
          </div>
        </Card>
      </motion.div>
    );
  }

  if (!q) return null;

  const choose = (option: string) => {
    setAnswers((a) => ({ ...a, [q.id]: option }));
    if (index + 1 < test.questions.length) {
      window.setTimeout(() => setIndex((i) => i + 1), reduced ? 0 : 200);
    }
  };

  const commitTyped = () => {
    if (!draft.trim()) return;
    setAnswers((a) => ({ ...a, [q.id]: draft.trim() }));
    if (index + 1 < test.questions.length) setIndex((i) => i + 1);
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/app/tests')}
          aria-label="Leave exam"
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
        <Badge tone="warn">
          {band} exam · {index + 1}/{test.questions.length}
        </Badge>
      </div>

      <Card>
        <AnimatePresence mode="wait">
          <motion.div key={index} variants={reduced ? staticVariants : riseIn} initial="hidden" animate="show" exit="exit">
            <p className="mb-4 text-label font-medium text-fg-muted">{promptFor(q)}</p>

            <div className="mb-6 flex flex-col items-center gap-2 rounded-card bg-elevated px-4 py-7 hairline">
              {q.kind === 'listen' ? (
                <button
                  onClick={() => void speak(q.item.term, { locale: lang.locale, rate: 0.9 })}
                  aria-label="Play audio again"
                  className="grid h-20 w-20 cursor-pointer place-items-center rounded-full bg-primary/15 text-primary hairline border-primary/30"
                >
                  <SpeakerIcon size={30} />
                </button>
              ) : (
                <p className="font-display text-headline">
                  {q.kind === 'produce' ? q.item.translation : q.item.term}
                </p>
              )}
            </div>

            {q.kind === 'produce' && q.typed ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitTyped();
                }}
                className="flex flex-col items-center gap-3"
              >
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type the word…"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="w-full max-w-sm rounded-card bg-elevated px-4 py-3 text-center text-lead text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary"
                />
                <p className="text-micro text-fg-subtle">No options — write it. Umlauts: ae / oe / ue / ss.</p>
                <Button type="submit" disabled={!draft.trim()}>
                  {index + 1 < test.questions.length ? 'Next' : 'Done'}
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
                        'flex min-h-[56px] items-center rounded-card px-4 text-left text-body transition-colors duration-200 cursor-pointer',
                        chosen ? 'border border-primary bg-primary/15' : 'bg-elevated hairline hover:border-line-strong',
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

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
          Back
        </Button>
        {index + 1 < test.questions.length ? (
          <Button size="sm" variant="secondary" onClick={() => setIndex((i) => Math.min(test.questions.length - 1, i + 1))}>
            Skip
          </Button>
        ) : (
          <Button size="sm" onClick={submit} disabled={!allAnswered}>
            {allAnswered ? 'Submit exam' : 'Answer all to submit'}
          </Button>
        )}
      </div>

      <p className="text-center text-micro text-fg-subtle">
        {CEFR_LABEL[band]} · cumulative exam — covers this band and everything below it.
      </p>
    </div>
  );
}
