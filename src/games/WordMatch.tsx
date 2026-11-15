import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SpeakerIcon } from '../components/ui/Icons';
import { answerFeedback, spring, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { useStore, useTaughtVocab, useTodaysMix } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { shuffle } from './utils';
import { playClick } from '../lib/audio';

type Tile = {
  key: string;
  itemId: string;
  skillId: string;
  text: string;
  side: 'term' | 'translation';
};

const PAIRS = 6;

/**
 * Tap a term, then its translation. Wrong pairs shake and stay on the board —
 * the miss is what makes the skill's next review sooner.
 */
export function WordMatch({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const mix = useTodaysMix(PAIRS);
  // Practice only replays words the course has already taught.
  const taught = useTaughtVocab(targetLang);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const attemptsRef = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const shownAtRef = useRef(Date.now());

  /*
    The scheduler's mix is read through a ref, not as an effect dependency:
    every recorded attempt updates skill state, which recomputes the mix. As a
    dependency it would reshuffle the board mid-round after each match.
  */
  const mixRef = useRef(mix);
  mixRef.current = mix;

  useEffect(() => {
    const prioritized = new Set(mixRef.current.map((m) => m.skillId));
    const all = taught;
    // Prefer vocabulary from the skills the scheduler surfaced.
    const preferred = all.filter((v) => prioritized.has(v.skillId));
    const rest = all.filter((v) => !prioritized.has(v.skillId));
    const pool = [...shuffle(preferred), ...shuffle(rest)];

    const chosen = pool.slice(0, PAIRS);
    const built: Tile[] = chosen.flatMap((v) => [
      { key: `${v.id}-t`, itemId: v.id, skillId: v.skillId, text: v.term, side: 'term' as const },
      {
        key: `${v.id}-x`,
        itemId: v.id,
        skillId: v.skillId,
        text: v.translation,
        side: 'translation' as const,
      },
    ]);
    setTiles(shuffle(built));
    setMatched(new Set());
    setSelected(null);
    attemptsRef.current = { correct: 0, total: 0, skills: new Set() };
    shownAtRef.current = Date.now();
  }, [targetLang, round, taught]);

  const pairCount = tiles.length / 2;

  useEffect(() => {
    if (pairCount > 0 && matched.size === pairCount) {
      const { correct, total, skills } = attemptsRef.current;
      // Small delay lets the final match animation land before the panel swaps in.
      const t = window.setTimeout(
        () =>
          setResult({
            correct,
            total,
            xp: correct * 10,
            skillIds: [...skills],
          }),
        reduced ? 0 : 420,
      );
      return () => window.clearTimeout(t);
    }
  }, [matched, pairCount, reduced]);

  if (!tiles.length) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Word match" progress={1} onExit={onExit}>
        <ResultsPanel
          result={result}
          onReplay={() => {
            setResult(null);
            setRound((r) => r + 1);
          }}
          onDone={onExit}
        />
      </GameFrame>
    );
  }

  const handleTap = (tile: Tile) => {
    if (matched.has(tile.itemId)) return;

    playClick();

    if (tile.side === 'term') {
      void speak(tile.text, { locale, rate: 0.92 });
    }

    if (!selected) {
      setSelected(tile);
      shownAtRef.current = Date.now();
      return;
    }

    if (selected.key === tile.key) {
      setSelected(null);
      return;
    }

    // Two tiles from the same column is not an attempt — just move the selection.
    if (selected.side === tile.side) {
      setSelected(tile);
      return;
    }

    const isMatch = selected.itemId === tile.itemId;
    const latency = Date.now() - shownAtRef.current;

    attemptsRef.current.total += 1;
    attemptsRef.current.skills.add(tile.skillId);
    if (isMatch) attemptsRef.current.correct += 1;

    answer(isMatch ? tile.skillId : selected.skillId, isMatch, latency, 'choice');

    if (isMatch) {
      setMatched((prev) => new Set(prev).add(tile.itemId));
      setSelected(null);
    } else {
      setWrongKeys([selected.key, tile.key]);
      window.setTimeout(() => setWrongKeys([]), reduced ? 60 : 420);
      setSelected(null);
    }
  };

  return (
    <GameFrame
      title="Word match"
      hint="Tap a word, then its meaning. Tapping the target language plays it aloud."
      progress={pairCount ? matched.size / pairCount : 0}
      onExit={onExit}
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {tiles.map((tile) => {
          const isMatched = matched.has(tile.itemId);
          const isSelected = selected?.key === tile.key;
          const isWrong = wrongKeys.includes(tile.key);

          return (
            <motion.button
              key={tile.key}
              layout={!reduced}
              variants={reduced ? staticVariants : answerFeedback}
              animate={isWrong ? 'wrong' : 'idle'}
              transition={spring.soft}
              onClick={() => handleTap(tile)}
              disabled={isMatched}
              aria-pressed={isSelected}
              className={cn(
                'relative flex min-h-[76px] cursor-pointer items-center justify-center gap-1.5',
                'rounded-card px-3 py-3 text-center transition-colors duration-200',
                'disabled:cursor-default',
                isMatched && 'border border-mastery/40 bg-mastery/12 opacity-45',
                !isMatched && isSelected && 'border border-primary bg-primary/15',
                !isMatched && isWrong && 'border border-danger bg-danger/15',
                !isMatched && !isSelected && !isWrong && 'bg-elevated hairline hover:border-line-strong',
              )}
            >
              <span
                className={cn(
                  'text-label font-medium leading-snug',
                  tile.side === 'term' ? 'font-display' : 'text-fg-muted',
                )}
              >
                {tile.text}
              </span>
              {tile.side === 'term' && !isMatched && (
                <SpeakerIcon size={13} className="absolute right-2 top-2 text-fg-subtle" />
              )}
            </motion.button>
          );
        })}
      </div>
    </GameFrame>
  );
}
