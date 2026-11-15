import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { BrainIcon, CheckIcon, ClockIcon } from '../components/ui/Icons';
import { popIn, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { playClick, playFailure, playSuccess } from '../lib/audio';
import { speak } from '../lib/speech';
import { useStore, useTaughtVocab, useTodaysMix } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { rotateByNonce, shuffle } from './utils';

const BOARD_SIZE = 6;
const ROUNDS = 5;
const PREVIEW_SECONDS = 3;

type Phase = 'preview' | 'play' | 'feedback';

/** Hold a small word board in working memory, then find the matching card. */
export function MemoryGrid({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const mix = useTodaysMix(BOARD_SIZE);
  const taught = useTaughtVocab(targetLang);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('preview');
  const [previewSeconds, setPreviewSeconds] = useState(PREVIEW_SECONDS);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [previewUsed, setPreviewUsed] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const startedAt = useRef(Date.now());
  const tally = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const mixRef = useRef(mix);
  mixRef.current = mix;

  const board = useMemo(() => {
    const prioritized = new Set(mixRef.current.map((m) => m.skillId));
    const preferred = taught.filter((item) => prioritized.has(item.skillId));
    const rest = taught.filter((item) => !prioritized.has(item.skillId));
    return shuffle([...rotateByNonce(preferred, round), ...shuffle(rest)]).slice(0, BOARD_SIZE);
    // A board must stay fixed while mastery updates underneath it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taught, targetLang, round]);

  const prompts = useMemo(() => shuffle(board).slice(0, Math.min(ROUNDS, board.length)), [board]);
  const current = prompts[index];

  useEffect(() => {
    tally.current = { correct: 0, total: 0, skills: new Set() };
    setIndex(0);
    setPhase('preview');
    setPreviewSeconds(PREVIEW_SECONDS);
    setSelectedIndex(null);
    setPreviewUsed(false);
    startedAt.current = Date.now();
  }, [round]);

  useEffect(() => {
    if (phase !== 'preview') return;
    const timer = window.setInterval(() => {
      setPreviewSeconds((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setPhase('play');
          startedAt.current = Date.now();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'feedback' || selectedIndex === null || !current) return;
    const timer = window.setTimeout(() => {
      if (index + 1 >= prompts.length) {
        const { correct, total, skills } = tally.current;
        setResult({ correct, total, xp: 0, skillIds: [...skills] });
      } else {
        setIndex((value) => value + 1);
        setPhase('play');
        setSelectedIndex(null);
        startedAt.current = Date.now();
      }
    }, reduced ? 0 : 760);
    return () => window.clearTimeout(timer);
  }, [current, index, phase, prompts.length, reduced, selectedIndex]);

  if (!board.length || !current) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Memory grid" progress={1} onExit={onExit}>
        <ResultsPanel
          result={result}
          onReplay={() => {
            setResult(null);
            setRound((value) => value + 1);
          }}
          onDone={onExit}
        />
      </GameFrame>
    );
  }

  const pick = (card: VocabItem, cardIndex: number) => {
    if (phase !== 'play') return;

    playClick();
    const correct = card.id === current.id;
    tally.current.total += 1;
    tally.current.skills.add(current.skillId);
    if (correct) tally.current.correct += 1;
    answer(current.skillId, correct, Date.now() - startedAt.current, 'choice');
    setSelectedIndex(cardIndex);
    setPhase('feedback');

    if (correct) {
      playSuccess();
      void speak(card.term, { locale, rate: 0.88 });
    } else {
      playFailure();
    }
  };

  const replayPreview = () => {
    if (phase !== 'play' || previewUsed) return;
    playClick();
    setPreviewUsed(true);
    setPreviewSeconds(2);
    setPhase('preview');
  };

  const isFaceUp = (card: VocabItem, cardIndex: number) =>
    phase === 'preview' || (phase === 'feedback' && (cardIndex === selectedIndex || card.id === current.id));

  return (
    <GameFrame
      title="Memory grid"
      hint="Hold the board in your head, then find the card that matches the meaning."
      progress={index / prompts.length}
      onExit={onExit}
    >
      <motion.div
        key={`${round}-${index}-${phase}`}
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            <BrainIcon size={15} className="text-info" />
            <span>{phase === 'preview' ? 'Study the board' : 'Find the match'}</span>
          </div>
          {phase === 'preview' ? (
            <span className="flex items-center gap-1.5 text-label text-info">
              <ClockIcon size={15} />
              <span className="tnum font-semibold">{previewSeconds}s</span>
            </span>
          ) : (
            <span className="text-label text-fg-muted">
              Card <span className="tnum font-semibold text-fg">{index + 1}</span> of{' '}
              <span className="tnum font-semibold text-fg">{prompts.length}</span>
            </span>
          )}
        </div>

        <div className="rounded-panel border border-info/25 bg-info/8 p-5 text-center sm:p-6">
          <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            {phase === 'preview' ? 'Memorise the words' : 'Which card means'}
          </p>
          <p className="mt-2 font-display text-headline text-fg">
            {phase === 'preview' ? 'Three seconds. Make it count.' : current.translation}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {board.map((card, cardIndex) => {
            const faceUp = isFaceUp(card, cardIndex);
            const isTarget = phase === 'feedback' && card.id === current.id;
            const isSelected = phase === 'feedback' && selectedIndex === cardIndex;
            return (
              <motion.button
                key={card.id}
                onClick={() => pick(card, cardIndex)}
                disabled={phase !== 'play'}
                whileHover={phase === 'play' && !reduced ? { y: -3 } : undefined}
                whileTap={phase === 'play' && !reduced ? { scale: 0.97 } : undefined}
                animate={isSelected && !isTarget ? { x: [0, -5, 5, -3, 0] } : { x: 0 }}
                transition={{ duration: 0.32 }}
                aria-label={faceUp ? card.term : `Memory card ${cardIndex + 1}`}
                className={cn(
                  'relative min-h-[92px] overflow-hidden rounded-card border p-3 text-center transition-colors duration-200',
                  faceUp ? 'border-info/45 bg-info/12' : 'border-line bg-elevated hover:border-line-strong',
                  isTarget && 'border-mastery/60 bg-mastery/12',
                  isSelected && !isTarget && 'border-danger/60 bg-danger/12',
                  phase !== 'play' && 'cursor-default',
                )}
              >
                <motion.span
                  animate={{ opacity: faceUp ? 1 : 0, y: faceUp ? 0 : 4 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                  className="flex min-h-[64px] items-center justify-center font-display text-body font-medium"
                >
                  {faceUp ? card.term : '?'}
                </motion.span>
                {!faceUp && <span className="absolute inset-0 grid place-items-center text-title text-fg-subtle">?</span>}
                {isTarget && <CheckIcon size={16} className="absolute right-2 top-2 text-mastery" />}
                {isSelected && !isTarget && <span className="absolute right-2 top-2 text-micro font-bold text-danger">Miss</span>}
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-elevated/60 px-3.5 py-3 hairline">
          <p className="text-micro text-fg-subtle">
            The board stays still while you search. Trust your first recall.
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={replayPreview}
            disabled={phase !== 'play' || previewUsed}
            icon={<BrainIcon size={15} />}
          >
            Review · {previewUsed ? 'used' : '1'}
          </Button>
        </div>
      </motion.div>
    </GameFrame>
  );
}
