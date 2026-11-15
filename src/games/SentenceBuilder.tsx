import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { CheckIcon, CloseIcon, SpeakerIcon } from '../components/ui/Icons';
import { answerFeedback, popIn, spring, staticVariants } from '../design/motion';
import { getSkill, languageByCode, sentencesForLang } from '../engine/content';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { useStore } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { rotateByNonce, shuffle } from './utils';
import { playClick } from '../lib/audio';

const ROUNDS = 5;

/**
 * Build the target sentence from a tile pool seeded with plausible distractors.
 * Tiles animate between the pool and the answer line via shared layout ids, so
 * a tap reads as the same object moving rather than two elements swapping.
 */
export function SentenceBuilder({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [seed, setSeed] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const tally = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const startedAt = useRef(Date.now());

  const sentences = useMemo(
    () => shuffle(rotateByNonce(sentencesForLang(targetLang), seed)).slice(0, ROUNDS),
    [targetLang, seed],
  );
  const current = sentences[round];

  // Tile ids keep duplicates distinguishable ("la" appearing twice, etc.).
  const pool = useMemo(() => {
    if (!current) return [] as Array<{ id: string; word: string }>;
    const words = [...current.words, ...current.distractors];
    return shuffle(words.map((word, i) => ({ id: `${word}-${i}`, word })));
  }, [current]);

  useEffect(() => {
    setPlaced([]);
    setChecked(null);
    startedAt.current = Date.now();
  }, [round, seed]);

  if (!sentences.length) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Sentence builder" progress={1} onExit={onExit}>
        <ResultsPanel
          result={result}
          onReplay={() => {
            setResult(null);
            setRound(0);
            tally.current = { correct: 0, total: 0, skills: new Set() };
            setSeed((s) => s + 1);
          }}
          onDone={onExit}
        />
      </GameFrame>
    );
  }

  if (!current) return <EmptyGame onExit={onExit} />;

  const placedWords = placed.map((id) => pool.find((p) => p.id === id)?.word ?? '');
  const skill = getSkill(current.skillId);

  const check = () => {
    const isCorrect =
      placedWords.length === current.words.length &&
      placedWords.every((w, i) => w === current.words[i]);

    tally.current.total += 1;
    tally.current.skills.add(current.skillId);
    if (isCorrect) tally.current.correct += 1;

    answer(current.skillId, isCorrect, Date.now() - startedAt.current, 'typed');
    setChecked(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) void speak(current.words.join(' '), { locale, rate: 0.95 });
  };

  const next = () => {
    if (round + 1 >= sentences.length) {
      const { correct, total, skills } = tally.current;
      setResult({ correct, total, xp: correct * 15, skillIds: [...skills] });
    } else {
      setRound((r) => r + 1);
    }
  };

  return (
    <GameFrame
      title="Sentence builder"
      hint={skill ? `${skill.label} · ${skill.cefr}` : undefined}
      progress={round / sentences.length}
      onExit={onExit}
    >
      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-1.5 text-label text-fg-muted">Translate this</p>
          <p className="font-display text-title">{current.translation}</p>
        </div>

        {/* Answer line */}
        <motion.div
          variants={reduced ? staticVariants : answerFeedback}
          animate={checked === 'wrong' ? 'wrong' : checked === 'correct' ? 'correct' : 'idle'}
          className={cn(
            'flex min-h-[92px] flex-wrap content-start items-start gap-2 rounded-card p-3',
            'border-2 border-dashed transition-colors duration-200',
            checked === 'correct' && 'border-mastery/60 bg-mastery/8',
            checked === 'wrong' && 'border-danger/60 bg-danger/8',
            !checked && 'border-line bg-elevated/40',
          )}
        >
          {placed.length === 0 && (
            <span className="px-1 py-2 text-label text-fg-subtle">
              Tap words below to build the sentence
            </span>
          )}
          {placed.map((id) => {
            const word = pool.find((p) => p.id === id)?.word ?? '';
            return (
              <motion.button
                key={id}
                layoutId={reduced ? undefined : id}
                transition={spring.soft}
                onClick={() => {
                  if (!checked) {
                    playClick();
                    setPlaced((p) => p.filter((x) => x !== id));
                  }
                }}
                disabled={!!checked}
                className="min-h-[44px] cursor-pointer rounded-lg bg-primary/15 px-3 text-body font-medium text-fg hairline border-primary/35 disabled:cursor-default"
              >
                {word}
              </motion.button>
            );
          })}
        </motion.div>

        {/* Tile pool */}
        <div className="flex flex-wrap gap-2">
          {pool
            .filter((p) => !placed.includes(p.id))
            .map((p) => (
              <motion.button
                key={p.id}
                layoutId={reduced ? undefined : p.id}
                transition={spring.soft}
                onClick={() => {
                  if (!checked) {
                    playClick();
                    setPlaced((prev) => [...prev, p.id]);
                  }
                }}
                disabled={!!checked}
                className="min-h-[44px] cursor-pointer rounded-lg bg-elevated px-3 text-body hairline transition-colors hover:border-line-strong disabled:cursor-default disabled:opacity-40"
              >
                {p.word}
              </motion.button>
            ))}
        </div>

        <AnimatePresence mode="wait">
          {checked && (
            <motion.div
              key={checked}
              variants={reduced ? staticVariants : popIn}
              initial="hidden"
              animate="show"
              exit="exit"
              className={cn(
                'flex items-start gap-3 rounded-card p-4 hairline',
                checked === 'correct'
                  ? 'border-mastery/35 bg-mastery/10'
                  : 'border-danger/35 bg-danger/10',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-full',
                  checked === 'correct' ? 'bg-mastery/20 text-mastery' : 'bg-danger/20 text-danger',
                )}
              >
                {checked === 'correct' ? <CheckIcon size={17} /> : <CloseIcon size={16} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body font-medium">
                  {checked === 'correct' ? 'Exactly right' : 'Not quite'}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <p className="font-display text-body">{current.words.join(' ')}</p>
                  <button
                    onClick={() => void speak(current.words.join(' '), { locale, rate: 0.9 })}
                    aria-label="Play the correct sentence"
                    className="grid h-11 w-11 place-items-center rounded-pill text-fg-muted hover:bg-elevated hover:text-fg cursor-pointer"
                  >
                    <SpeakerIcon size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 flex gap-2.5">
        {!checked ? (
          <Button block size="lg" onClick={() => { playClick(); check(); }} disabled={placed.length === 0}>
            Check
          </Button>
        ) : (
          <Button block size="lg" onClick={() => { playClick(); next(); }}>
            {round + 1 >= sentences.length ? 'See results' : 'Next sentence'}
          </Button>
        )}
      </div>
    </GameFrame>
  );
}
