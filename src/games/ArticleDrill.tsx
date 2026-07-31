import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { popIn, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { playClick, playFailure, playSuccess } from '../lib/audio';
import { useStore, useTaughtVocab, useTodaysMix } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, shuffle, type GameResult } from './shared';

const ARTICLES = ['der', 'die', 'das'] as const;
type Article = (typeof ARTICLES)[number];
const ROUNDS = 8;

type Noun = { item: VocabItem; article: Article; noun: string };

/** Pull the gendered nouns out of a vocab list — the ones written "der/die/das X".
 *  Exported so the games hub can hide this drill for languages that have none. */
export function articleNouns(vocab: VocabItem[]): Noun[] {
  const out: Noun[] = [];
  for (const item of vocab) {
    const m = /^(der|die|das)\s+(.+)$/.exec(item.term);
    if (m) out.push({ item, article: m[1] as Article, noun: m[2] });
  }
  return out;
}

/**
 * der, die or das? German gender is memorised noun-by-noun, so a fast tap drill
 * that surfaces the ones you keep missing is the most effective way to drill it.
 */
export function ArticleDrill({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const mix = useTodaysMix(ROUNDS);
  const taught = useTaughtVocab(targetLang);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Article | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const shownAtRef = useRef(Date.now());
  const tallyRef = useRef({ correct: 0, total: 0, skills: new Set<string>() });

  const mixRef = useRef(mix);
  mixRef.current = mix;

  const prompts = useMemo<Noun[]>(() => {
    const nouns = articleNouns(taught);
    const prioritized = new Set(mixRef.current.map((m) => m.skillId));
    const preferred = nouns.filter((n) => prioritized.has(n.item.skillId));
    const rest = nouns.filter((n) => !prioritized.has(n.item.skillId));
    return [...shuffle(preferred), ...shuffle(rest)].slice(0, ROUNDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taught, round]);

  useEffect(() => {
    tallyRef.current = { correct: 0, total: 0, skills: new Set() };
    setIndex(0);
    setPicked(null);
    shownAtRef.current = Date.now();
  }, [round]);

  if (!prompts.length) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="der · die · das" progress={1} onExit={onExit}>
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

  const current = prompts[index];
  const total = prompts.length;

  const pick = (article: Article) => {
    if (picked !== null) return;
    playClick();
    const ok = article === current.article;
    const latency = Date.now() - shownAtRef.current;

    tallyRef.current.total += 1;
    tallyRef.current.skills.add(current.item.skillId);
    if (ok) tallyRef.current.correct += 1;

    answer(current.item.skillId, ok, latency, 'choice');
    setPicked(article);
    void speak(current.item.term, { locale, rate: 0.9 });
    if (ok) playSuccess();
    else playFailure();

    window.setTimeout(
      () => {
        if (index + 1 >= total) {
          const { correct, total: t, skills } = tallyRef.current;
          setResult({ correct, total: t, xp: correct * 10, skillIds: [...skills] });
          return;
        }
        setIndex((i) => i + 1);
        setPicked(null);
        shownAtRef.current = Date.now();
      },
      reduced ? 250 : 950,
    );
  };

  return (
    <GameFrame
      title="der · die · das"
      hint="Pick the right article. It plays the full word aloud so the gender sticks with the sound."
      progress={index / total}
      onExit={onExit}
    >
      <motion.div
        key={`${round}-${index}`}
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center gap-7 py-8 text-center"
      >
        <div>
          <p className="text-display font-display">{current.noun}</p>
          <p className="mt-2 text-body text-fg-muted">{current.item.translation}</p>
        </div>

        <div className="grid w-full max-w-md grid-cols-3 gap-3">
          {ARTICLES.map((a) => {
            const isCorrect = a === current.article;
            const isPicked = picked === a;
            const reveal = picked !== null;
            return (
              <button
                key={a}
                onClick={() => pick(a)}
                disabled={reveal}
                className={cn(
                  'min-h-[64px] rounded-card px-4 py-3 text-lead font-display font-semibold transition-colors',
                  !reveal && 'bg-elevated hairline hover:border-line-strong',
                  reveal && isCorrect && 'border border-mastery bg-mastery/15 text-mastery',
                  reveal && isPicked && !isCorrect && 'border border-danger bg-danger/15 text-danger',
                  reveal && !isCorrect && !isPicked && 'bg-elevated opacity-45',
                )}
              >
                {a}
              </button>
            );
          })}
        </div>

        <p className="text-micro tnum text-fg-subtle">
          {index + 1} / {total}
        </p>
      </motion.div>
    </GameFrame>
  );
}
