import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RegistrationStoryGuide, type EntryGuideCopy } from '../components/EntryVillageGuide';
import { ExamParts } from '../components/ExamParts';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon, CheckIcon, CloseIcon, MicIcon, SpeakerIcon } from '../components/ui/Icons';
import { LogoMark } from '../components/ui/Logo';
import { PixelWorldBackdrop } from '../components/PixelWorldBackdrop';
import { duration, ease } from '../design/motion';

import { LANGUAGES, languageByCode, skillsForLang, vocabForLang, vocabForSkill } from '../engine/content';
import { CEFR_LABEL, CEFR_ORDER } from '../engine/tower';
import { bandsWithContent, levelsUpToBand } from '../engine/bandexam';
import {
  correctAnswer,
  EXAM_PARTS,
  PART_PASS_MARK,
  partFor,
  promptFor,
  SPOKEN_PASS_MARK,
  type ExamPartId,
  type TestQuestion,
} from '../engine/test';
import type { CefrLevel } from '../engine/mastery';
import { cn } from '../lib/cn';
import { similarity, speak, speechRecognitionSupported, stopSpeaking, useSpeechRecognition } from '../lib/speech';
import { useStore } from '../store';

type Step = 'register' | 'language' | 'goal' | 'placement' | 'result';
type EntryChoice = CefrLevel | 'none';

const GOALS = [
  { min: 5, label: '5 min', blurb: 'Casual', lessons: '≈ 1 lesson' },
  { min: 15, label: '15 min', blurb: 'Steady', lessons: '≈ 3 lessons' },
  { min: 30, label: '30 min', blurb: 'Serious', lessons: '≈ 6 lessons' },
  { min: 60, label: '60 min', blurb: 'Intense', lessons: '≈ 12 lessons' },
];

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

const PLACEMENT_QUESTION_COUNT = 12;
const PLACEMENT_PASS_MARK = 0.8;

function onboardingGuide({
  registered,
  learnerName,
}: {
  registered: boolean;
  learnerName: string;
}): EntryGuideCopy {
  const firstName = learnerName.trim().split(/\s+/)[0] || 'friend';

  if (!registered) {
    return {
      chapter: 'Tutorial 1: Meet Ping',
      eyebrow: 'First guide',
      title: learnerName.trim() ? `${firstName}, welcome to SpeakUp village.` : 'Welcome to SpeakUp village.',
      body: 'Ping opens the training path for new learners first. Watch the village wake up, meet your guide, then create the Student ID that keeps your progress safe.',
      dialogue: `Welcome, ${firstName}. I will guide you through the first quest, then you can register at the village gate.`,
      quest: 'Reach the registration gate.',
      reward: 'Student ID forge unlocked',
      action: 'wave',
      badges: ['Register', 'Choose course', 'Start lesson'],
      cta: 'Start registration',
      storyCards: [
        {
          label: 'Scene 1',
          title: 'The village wakes up',
          body: 'A new learner arrives. Houses light up, the big tree marks the training ground, and Ping comes to meet you.',
          tone: 'primary',
          icon: 'village',
        },
        {
          label: 'Scene 2',
          title: 'Meet your guide',
          body: 'Ping explains the first path: make an ID, choose a course, set your goal, and begin at the right level.',
          tone: 'info',
          icon: 'guide',
        },
        {
          label: 'Scene 3',
          title: 'Open the gate',
          body: 'Register your name at the gate. SpeakUp will forge a Student ID so this device remembers your journey.',
          tone: 'mastery',
          icon: 'gate',
        },
      ],
    };
  }

  return {
    chapter: 'Tutorial 2: Enter the Village',
    eyebrow: 'New member',
    title: `${firstName}, the village gate is open.`,
    body: 'Your Student ID is ready. Ping now walks you into SpeakUp village and shows the first places you will use to start learning.',
    dialogue: 'Great. The gate knows your ID now. Follow me into the village, then we will choose your first training path.',
    quest: 'Enter SpeakUp village.',
    reward: 'First training path unlocked',
    action: 'celebrate',
    badges: ['ID saved', 'Choose language', 'Begin path'],
    cta: 'Enter village',
    storyCards: [
      {
        label: 'Gate opened',
        title: 'Your ID becomes the key',
        body: 'This Student ID brings you back to your saved progress on this device.',
        tone: 'primary',
        icon: 'gate',
      },
      {
        label: 'Village map',
        title: 'Ping marks the first path',
        body: 'The village starts simple: choose a language, pick a daily rhythm, and unlock the right starting level.',
        tone: 'info',
        icon: 'guide',
      },
      {
        label: 'First quest',
        title: 'Training begins next',
        body: 'After this guide, you choose your first course and Ping prepares your opening lesson path.',
        tone: 'mastery',
        icon: 'village',
      },
    ],
  };
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function optionsFor(item: TestQuestion['item'], pool: TestQuestion['item'][]): string[] {
  const options = new Set([item.translation]);
  for (const candidate of shuffle(pool)) {
    if (candidate.id !== item.id) options.add(candidate.translation);
    if (options.size === 4) break;
  }
  return shuffle([...options]);
}

/** Build a strict entry exam from the selected language's claimed CEFR band. */
function buildPlacement(lang: string, band: CefrLevel): TestQuestion[] {
  const targetIndex = CEFR_ORDER.indexOf(band);
  const languageSkills = skillsForLang(lang);
  const exactSkills = languageSkills.filter((skill) => skill.cefr === band);
  const fallbackSkills = languageSkills
    .filter((skill) => CEFR_ORDER.indexOf(skill.cefr) <= targetIndex)
    .sort((a, b) => CEFR_ORDER.indexOf(b.cefr) - CEFR_ORDER.indexOf(a.cefr));
  const skillPool = exactSkills.length ? exactSkills : fallbackSkills;
  const pool = skillPool.flatMap((skill) => vocabForSkill(skill.id));
  const words = shuffle(pool.length ? pool : vocabForLang(lang));
  const kinds = ['recall', 'listen', 'produce', 'speak'] as const;

  return Array.from({ length: PLACEMENT_QUESTION_COUNT }, (_, i) => {
    const item = words[i % Math.max(words.length, 1)] ?? vocabForLang(lang)[0];
    const kind = kinds[i % kinds.length];
    if (!item) throw new Error(`No placement content for ${lang}`);
    if (kind === 'speak') return { id: `entry-${i}-${item.id}`, kind, item, options: [] };
    if (kind === 'produce') {
      return { id: `entry-${i}-${item.id}`, kind, item, options: [], typed: true };
    }
    return { id: `entry-${i}-${item.id}`, kind, item, options: optionsFor(item, words) };
  });
}

function emptyPartScores(): Record<ExamPartId, number> {
  return { reading: 0, listening: 0, writing: 0, speaking: 0 };
}

function normalizeTyped(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:]/g, '')
    .replace(/\s+/g, ' ');
}

export function Onboarding() {
  const profile = useStore((s) => s.profile);
  const [step, setStep] = useState<Step>('register');
  const [lang, setLang] = useState(profile.targetLang || 'es');
  const [entryLevel, setEntryLevel] = useState<EntryChoice>(
    // The store defaults entryLevel to 'A1' for everyone, so only a verified
    // placement counts as a prior choice; new learners start at "New".
    profile.placementStatus === 'passed' && profile.entryLevel ? profile.entryLevel : 'none',
  );
  const [goal, setGoal] = useState(profile.dailyGoalMin || 15);
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [partCorrect, setPartCorrect] = useState<Record<ExamPartId, number>>(emptyPartScores);
  const [listening, setListening] = useState(false);

  // Registration
  const [name, setName] = useState(profile.name || '');
  const [nativeLang, setNativeLang] = useState(profile.nativeLang || 'en');
  const [studentClass, setStudentClass] = useState(profile.studentClass || '');
  const [registered, setRegistered] = useState(Boolean(profile.studentId && profile.name));
  const [registrationGuideSeen, setRegistrationGuideSeen] = useState(Boolean(profile.studentId && profile.name));
  const [villageArrivalGuideSeen, setVillageArrivalGuideSeen] = useState(Boolean(profile.studentId && profile.name));

  const reduced = useReducedMotion();
  const setProfile = useStore((s) => s.setProfile);
  const startLanguage = useStore((s) => s.startLanguage);
  const ensureStudentId = useStore((s) => s.ensureStudentId);
  const recordBandPass = useStore((s) => s.recordBandPass);
  const studentId = profile.studentId;
  const langMeta = languageByCode(lang);
  const recognition = useSpeechRecognition(langMeta.locale);

  const register = () => {
    if (!name.trim()) return;
    setProfile({ name: name.trim(), nativeLang, studentClass: studentClass.trim() });
    ensureStudentId(); // assigns the SU-YYYY-XXXXXX id the student keeps
    setRegistered(true);
  };

  const availableBands = useMemo(() => bandsWithContent(lang), [lang]);
  const questions = useMemo(
    () => (entryLevel === 'none' ? [] : buildPlacement(lang, entryLevel)),
    [lang, entryLevel],
  );
  const accuracy = questions.length ? correctCount / questions.length : 0;
  const partScores = EXAM_PARTS.map((part) => ({
    ...part,
    correct: partCorrect[part.id],
    total: questions.filter((question) => partFor(question.kind) === part.id).length,
  })).map((part) => ({
    ...part,
    score: part.total ? part.correct / part.total : 0,
  }));
  const placementPassed =
    entryLevel !== 'none' && accuracy >= PLACEMENT_PASS_MARK && partScores.every((part) => part.score >= PART_PASS_MARK);

  useEffect(() => {
    setDraft('');
    setPicked(null);
    setListening(false);
    if (step !== 'placement' || !questions[qIndex] || questions[qIndex].kind !== 'listen') return;
    const id = window.setTimeout(
      () => void speak(questions[qIndex].item.term, { locale: langMeta.locale, rate: 0.9 }),
      reduced ? 0 : 260,
    );
    return () => window.clearTimeout(id);
  }, [entryLevel, langMeta.locale, qIndex, questions, reduced, step]);

  useEffect(() => () => stopSpeaking(), []);

  const finish = () => {
    if (entryLevel === 'none') {
      startLanguage(lang);
      setProfile({
        targetLang: lang,
        dailyGoalMin: goal,
        onboarded: true,
        entryLevel: 'A1',
        placementStatus: 'started-at-zero',
      });
      return;
    }

    if (placementPassed) {
      // Credit only bands below the verified entry point. The first floor in
      // the claimed band remains the learner's real starting point.
      const contentBands = bandsWithContent(lang);
      const entryIndex = contentBands.indexOf(entryLevel);
      const previousBand = entryIndex > 0 ? contentBands[entryIndex - 1] : undefined;
      if (previousBand) recordBandPass(lang, previousBand, levelsUpToBand(lang, previousBand));

      const seed: Record<string, number> = {};
      const base = 0.1 + accuracy * 0.55;
      const entryIndexInOrder = CEFR_ORDER.indexOf(entryLevel);
      for (const skill of skillsForLang(lang)) {
        const bandPenalty = { A1: 0, A2: 0.08, B1: 0.18, B2: 0.3, C1: 0.42, C2: 0.5 }[skill.cefr];
        seed[skill.id] = CEFR_ORDER.indexOf(skill.cefr) <= entryIndexInOrder
          ? Math.max(0.05, base - bandPenalty)
          : 0.12;
      }
      startLanguage(lang, seed);
      setProfile({
        targetLang: lang,
        dailyGoalMin: goal,
        onboarded: true,
        entryLevel,
        placementStatus: 'passed',
      });
      return;
    }

    // A failed claim never unlocks a higher band. The student keeps the same
    // identity, but the course begins with the language's A1 foundation.
    startLanguage(lang);
    setProfile({
      targetLang: lang,
      dailyGoalMin: goal,
      onboarded: true,
      entryLevel: 'A1',
      placementStatus: 'started-at-zero',
    });
  };

  const advance = () => {
    window.setTimeout(
      () => {
        setPicked(null);
        setDraft('');
        if (qIndex + 1 >= questions.length) setStep('result');
        else setQIndex((i) => i + 1);
      },
      reduced ? 120 : 620,
    );
  };

  const submitAnswer = (value: string, correct: boolean) => {
    if (picked) return;
    setPicked(value || 'No answer');
    if (correct) {
      setCorrectCount((c) => c + 1);
      const part = partFor(questions[qIndex].kind);
      setPartCorrect((scores) => ({ ...scores, [part]: scores[part] + 1 }));
    }
    advance();
  };

  const answerQuestion = (option: string) => {
    if (picked) return;
    const question = questions[qIndex];
    submitAnswer(option, option === question.item.translation);
  };

  const commitWriting = () => {
    const question = questions[qIndex];
    if (question.kind !== 'produce' || !draft.trim()) return;
    submitAnswer(draft.trim(), normalizeTyped(draft) === normalizeTyped(correctAnswer(question)));
  };

  const startSpeaking = () => {
    if (picked) return;
    setListening(true);
    recognition.start();
  };

  const stopSpeakingTurn = () => {
    const question = questions[qIndex];
    recognition.stop();
    setListening(false);
    const heard = (recognition.transcript || recognition.interim).trim();
    recognition.setTranscript('');
    submitAnswer(heard, Boolean(heard) && similarity(heard, correctAnswer(question)) >= SPOKEN_PASS_MARK);
  };

  const question = questions[qIndex];
  const guide = onboardingGuide({
    registered,
    learnerName: name,
  });
  const showRegistrationIntro = step === 'register' && !registered && !registrationGuideSeen;
  const showVillageArrivalGuide = step === 'register' && registered && !villageArrivalGuideSeen;
  const showStoryGuide = showRegistrationIntro || showVillageArrivalGuide;

  return (
    <div className="ambient-field grain-overlay relative min-h-dvh overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <PixelWorldBackdrop />
      <div
        className={cn(
          'relative z-10 mx-auto flex min-h-[calc(100dvh-3rem)] w-full flex-col justify-center',
          showStoryGuide ? 'max-w-5xl' : 'max-w-xl',
        )}
      >
        <div className="w-full">
          <SetupHeader reduced={!!reduced} />

          {showStoryGuide ? (
            <RegistrationStoryGuide
              guide={guide}
              learnerName={name}
              studentId={studentId}
              onStart={() => {
                if (showRegistrationIntro) {
                  setRegistrationGuideSeen(true);
                  return;
                }
                setVillageArrivalGuideSeen(true);
                setStep('language');
              }}
            />
          ) : (
            <>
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
                eyebrow="Step 1 · Student ID"
                title={registered ? 'Student ID unlocked' : 'Create your Student ID'}
                subtitle={
                  registered
                    ? 'Keep your Student ID — it stays with you across every language you learn.'
                    : 'Ping has opened the gate. Register your name to save this journey on your device.'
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
                      Forge Student ID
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
                eyebrow="Step 2 · Language"
                title="Which language are you here for?"
                subtitle="Pick the course you want to speak. You can add more later."
              >
                <LanguagePicker value={lang} onChange={setLang} />
                <p className="mb-2 mt-6 text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                  Where are you starting?
                </p>
                <LevelPicker value={entryLevel} bands={availableBands} onChange={setEntryLevel} />
                <p className="mt-3 rounded-card bg-elevated/70 px-3.5 py-2.5 text-micro text-fg-muted hairline">
                  {entryLevel === 'none'
                    ? `No test needed. Your ${langMeta.name} course starts at the A1 foundation.`
                    : `Claiming ${entryLevel} starts a short entry exam (12 questions, all four skills). Pass it to begin there; otherwise you start at A1.`}
                </p>
                <div className="mt-6 flex gap-3">
                  <Button variant="ghost" onClick={() => setStep('register')}>
                    Back
                  </Button>
                  <Button block onClick={() => setStep('goal')} icon={<ArrowRightIcon size={18} />}>
                    Continue with {langMeta.name}
                  </Button>
                </div>
              </Panel>
            )}

              {step === 'goal' && (
              <Panel
                eyebrow="Step 3 · Daily goal"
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
                        'flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-0.5',
                        'rounded-card transition-colors duration-200',
                        goal === g.min
                          ? 'bg-primary/12 border border-primary/40'
                          : 'bg-surface hairline hover:border-line-strong',
                      )}
                    >
                      <span className="tnum font-display text-lead font-semibold">{g.label}</span>
                      <span className="text-micro font-medium text-fg-muted">{g.blurb}</span>
                      <span className="text-micro text-fg-subtle">{g.lessons}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <Button variant="ghost" onClick={() => setStep('language')}>
                    Back
                  </Button>
                  <Button
                    block
                    onClick={() => {
                      setQIndex(0);
                      setCorrectCount(0);
                      setPartCorrect(emptyPartScores());
                      setPicked(null);
                      setDraft('');
                      setStep(entryLevel === 'none' ? 'result' : 'placement');
                    }}
                    icon={<ArrowRightIcon size={18} />}
                  >
                    {entryLevel === 'none' ? 'Start from A1' : 'Take the placement test'}
                  </Button>
                </div>
              </Panel>
            )}

              {step === 'placement' && question && (
              <Panel
                eyebrow={`Step 4 · ${entryLevel} entry exam`}
                title={promptFor(question)}
                subtitle={`Question ${qIndex + 1} of ${questions.length} · no hints, every skill graded separately`}
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated hairline">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={false}
                      animate={{ width: `${((qIndex + (picked ? 1 : 0)) / questions.length) * 100}%` }}
                      transition={{ duration: duration.base, ease: ease.out }}
                    />
                  </div>
                  <span className="tnum text-micro font-semibold text-fg-muted">
                    {qIndex + 1}/{questions.length}
                  </span>
                </div>
                <div className="mb-4">
                  <ExamParts active={partFor(question.kind)} />
                </div>

                <div className="mb-5 flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-card bg-elevated px-4 py-5 text-center hairline">
                  {question.kind === 'listen' ? (
                    <button
                      type="button"
                      onClick={() => void speak(question.item.term, { locale: langMeta.locale, rate: 0.9 })}
                      aria-label="Play the language prompt again"
                      className="grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-primary/15 text-primary hairline"
                    >
                      <SpeakerIcon size={24} />
                    </button>
                  ) : (
                    <p className="font-display text-headline">
                      {question.kind === 'produce' ? question.item.translation : question.item.term}
                    </p>
                  )}
                </div>

                {question.kind === 'speak' ? (
                  <div className="flex flex-col items-center gap-3">
                    {speechRecognitionSupported() && (
                      <>
                        <button
                          type="button"
                          onClick={() => (listening ? stopSpeakingTurn() : startSpeaking())}
                          disabled={!!picked}
                          aria-label={listening ? 'Stop and submit speaking answer' : 'Start speaking answer'}
                          className={cn(
                            'grid h-20 w-20 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-default',
                            listening ? 'bg-danger/20 text-danger border border-danger/40' : 'bg-primary/15 text-primary hairline',
                          )}
                        >
                          <MicIcon size={30} />
                        </button>
                        <p className="min-h-[1.5rem] text-center text-label text-fg-muted">
                          {listening ? recognition.transcript || recognition.interim || 'Listening… tap again when done' : picked ? `Heard: ${picked}` : 'Tap the mic and say it'}
                        </p>
                      </>
                    )}
                    {!speechRecognitionSupported() && (
                      <p className="text-center text-label text-fg-muted">
                        This browser can’t hear you. Chrome or Edge can, so open SpeakUp there for the speaking part.
                      </p>
                    )}
                    {!picked && !listening && (
                      <button
                        type="button"
                        onClick={() => submitAnswer('', false)}
                        className="cursor-pointer text-micro font-medium text-fg-subtle underline-offset-4 hover:text-fg hover:underline"
                      >
                        Can’t speak right now? Skip (counts as missed)
                      </button>
                    )}
                  </div>
                ) : question.kind === 'produce' ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      commitWriting();
                    }}
                    className="flex flex-col gap-2.5"
                  >
                    <input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      autoFocus
                      placeholder="Type your answer"
                      aria-label="Written placement answer"
                      disabled={!!picked}
                      className={FIELD_CLS}
                    />
                    <Button type="submit" block size="sm" disabled={!draft.trim() || !!picked} icon={<ArrowRightIcon size={16} />}>
                      Submit answer
                    </Button>
                  </form>
                ) : (
                  <div className="grid gap-2.5">
                    {question.options.map((opt) => {
                      const isAnswer = opt === question.item.translation;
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
                          type="button"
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
                )}
              </Panel>
            )}

              {step === 'result' && (
              <Panel
                eyebrow="Step 5 · Ready"
                title={
                  entryLevel === 'none'
                    ? 'Start from the A1 foundation'
                    : placementPassed
                      ? `${entryLevel} entry approved`
                      : 'Start from the A1 foundation'
                }
                subtitle={
                  entryLevel === 'none'
                    ? `You chose to begin ${langMeta.name} from zero, so no placement exam was required.`
                    : placementPassed
                      ? `Your ${langMeta.name} placement exam cleared the ${entryLevel} gate.`
                      : `The ${entryLevel} claim was not cleared, so your ${langMeta.name} course begins at A1.`
                }
              >
                <div className="mb-4 flex items-center gap-3 rounded-card bg-elevated px-4 py-3 hairline">
                  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', placementPassed ? 'bg-mastery/15 text-mastery' : entryLevel === 'none' ? 'bg-primary/15 text-primary' : 'bg-warn/15 text-warn')}>
                    {placementPassed || entryLevel === 'none' ? <CheckIcon size={20} /> : <CloseIcon size={19} />}
                  </span>
                  <div className="min-w-0">
                  <p className="text-micro uppercase tracking-widest text-fg-subtle">Student ID</p>
                  <p className="font-display text-lead font-semibold text-primary">{studentId}</p>
                  <p className="text-micro text-fg-subtle">
                    {name.trim()}
                    {studentClass.trim() ? ` · ${studentClass.trim()}` : ''}
                  </p>
                  </div>
                </div>
                <div className="mb-6 flex flex-wrap items-center gap-2">
                  <Badge tone={placementPassed ? 'mastery' : entryLevel === 'none' ? 'neutral' : 'warn'}>
                    {placementPassed ? `${entryLevel} verified` : entryLevel === 'none' ? 'No test needed' : 'A1 starting point'}
                  </Badge>
                  <Badge tone={placementPassed ? 'mastery' : 'neutral'}>
                    {entryLevel === 'none' ? 'Placement skipped' : `${correctCount}/${questions.length} correct`}
                  </Badge>
                  <Badge>{goal} min/day</Badge>
                </div>
                {entryLevel !== 'none' && (
                  <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {partScores.map((part) => (
                      <div key={part.id} className={cn('rounded-card px-2.5 py-2 hairline', part.score >= PART_PASS_MARK ? 'border-mastery/30 bg-mastery/8' : 'border-danger/30 bg-danger/8')}>
                        <p className="text-micro text-fg-subtle">{part.label}</p>
                        <p className={cn('mt-1 font-display text-label font-semibold', part.score >= PART_PASS_MARK ? 'text-mastery' : 'text-danger')}>
                          {Math.round(part.score * 100)}%
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mb-6 text-body text-fg-muted">
                  {entryLevel === 'none'
                    ? `Your ${langMeta.name} course starts at A1. Build the foundation lesson by lesson, then earn each next level through its strict exam.`
                    : placementPassed
                      ? `Your lower ${langMeta.name} bands are credited, and the first ${entryLevel} lesson is now your starting point.`
                      : 'The higher claim stays locked. Start with the A1 lessons, build your foundation, and earn each next level through its strict exam.'}
                </p>
                <Button block size="lg" onClick={finish} icon={<ArrowRightIcon size={18} />}>
                  Start learning
                </Button>
              </Panel>
            )}
            </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SetupHeader({ reduced }: { reduced: boolean }) {
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.slow, ease: ease.out }}
      className="mb-5 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5">
        <LogoMark size={40} />
        <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
      </div>
      <Link
        to="/login"
        className="rounded-pill bg-elevated/80 px-3.5 py-2 text-label font-medium text-fg-muted hairline transition-colors hover:border-line-strong hover:text-fg"
      >
        Log in
      </Link>
    </motion.div>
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
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-modal rounded-panel p-6 sm:p-8">
      {eyebrow && (
        <p className="mb-2 text-micro font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
      )}
      <h2 className="text-title tracking-tight">{title}</h2>
      <p className="mb-6 mt-1.5 text-label text-fg-muted">{subtitle}</p>
      {children}
    </div>
  );
}

const FULL_COURSE_WORDS = 100;

/** Full courses first as cards; every other language stays one dropdown away. */
function LanguagePicker({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const ranked = useMemo(
    () =>
      LANGUAGES.map((l) => ({ ...l, words: vocabForLang(l.code).length })).sort((a, b) => b.words - a.words),
    [],
  );
  const featured = ranked.filter((l) => l.words >= FULL_COURSE_WORDS);
  const others = ranked.filter((l) => l.words < FULL_COURSE_WORDS);
  const otherSelected = others.some((l) => l.code === value);
  return (
    <div>
      <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Full courses">
        {featured.map((l) => {
          const active = l.code === value;
          return (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(l.code)}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-card px-4 py-3.5 text-left transition-colors duration-200',
                active ? 'border border-primary/50 bg-primary/10' : 'bg-surface hairline hover:border-line-strong',
              )}
            >
              <span
                className={cn(
                  'grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-label font-bold uppercase',
                  active ? 'bg-primary text-on-primary' : 'bg-elevated text-fg-muted hairline',
                )}
              >
                {l.code}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lead font-semibold leading-tight">{l.nativeName}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-fg-muted">
                  {l.name} · {l.words} words
                  <Badge tone="mastery">Full course A1–C2</Badge>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <label className="mt-2.5 block">
        <span className="sr-only">Other languages</span>
        <select
          value={otherSelected ? value : ''}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className={cn(FIELD_CLS, 'cursor-pointer text-label', otherSelected && 'border-primary/50')}
        >
          <option value="">More languages — starter courses, ~50 words each ({others.length})</option>
          {others.map((l) => (
            <option key={l.code} value={l.code}>
              {l.nativeName} — {l.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function LevelPicker({
  value,
  bands,
  onChange,
}: {
  value: EntryChoice;
  bands: CefrLevel[];
  onChange: (v: EntryChoice) => void;
}) {
  const choices: { id: EntryChoice; code: string; label: string }[] = [
    { id: 'none', code: 'New', label: 'Start from zero' },
    ...bands.map((b) => ({ id: b as EntryChoice, code: b, label: CEFR_LABEL[b] })),
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Your current level">
      {choices.map((c) => {
        const active = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(c.id)}
            className={cn(
              'flex min-h-[64px] cursor-pointer flex-col items-start justify-center rounded-card px-3 py-2 text-left transition-colors duration-200',
              active ? 'border border-primary/50 bg-primary/10' : 'bg-surface hairline hover:border-line-strong',
            )}
          >
            <span className={cn('font-display text-label font-bold', active ? 'text-primary' : 'text-fg')}>{c.code}</span>
            <span className="text-micro leading-tight text-fg-muted">{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const STEPS: Step[] = ['register', 'language', 'goal', 'placement', 'result'];
const STEP_LABEL: Record<Step, string> = {
  register: 'Student ID',
  language: 'Language',
  goal: 'Goal',
  placement: 'Check',
  result: 'Ready',
};

function StepDots({ step }: { step: Step }) {
  const idx = STEPS.indexOf(step);
  return (
    <ol className="mb-4 flex items-start gap-2" aria-label="Setup progress">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === idx ? 'step' : undefined} className="flex flex-1 flex-col gap-1.5">
          <span
            className={cn(
              'h-1 rounded-full transition-colors duration-300',
              i <= idx ? 'bg-primary' : 'bg-elevated',
            )}
          />
          <span
            className={cn(
              'hidden text-micro font-medium sm:block',
              i === idx ? 'text-fg' : i < idx ? 'text-fg-muted' : 'text-fg-subtle',
            )}
          >
            {STEP_LABEL[s]}
          </span>
        </li>
      ))}
    </ol>
  );
}
