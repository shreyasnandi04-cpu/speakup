import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CheckIcon, SpeakerIcon } from '../components/ui/Icons';
import { answerFeedback, spring, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { speak, stopSpeaking } from '../lib/speech';
import { useStore, useTaughtVocab } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { rotateByNonce, shuffle } from './utils';
import { playClick } from '../lib/audio';

const ROUNDS = 6;

/**
 * Audio-first recall: the term is only ever heard, never shown, until after the
 * answer. Replay is free but slowed replay is tracked — leaning on it keeps the
 * item in rotation longer.
 */
export function ListeningDrill({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const locale = languageByCode(targetLang).locale;
  const taught = useTaughtVocab(targetLang);

  const [seed, setSeed] = useState(0);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [replays, setReplays] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const tally = useRef({ correct: 0, total: 0, skills: new Set<string>() });
  const startedAt = useRef(Date.now());

  const items = useMemo(
    () => shuffle(rotateByNonce(taught, seed)).slice(0, ROUNDS),
    [taught, seed],
  );
  const current: VocabItem | undefined = items[round];

  const options = useMemo(() => {
    if (!current) return [];
    const wrong = shuffle(taught.filter((v) => v.id !== current.id))
      .slice(0, 3)
      .map((v) => v.translation);
    return shuffle([current.translation, ...wrong]);
  }, [current, taught]);

  const play = useCallback(
    (rate: number) => {
      if (!current) return;
      setSpeaking(true);
      void speak(current.term, { locale, rate, onEnd: () => setSpeaking(false) });
    },
    [current, locale],
  );

  useEffect(() => {
    if (!current) return;
    setPicked(null);
    setReplays(0);
    startedAt.current = Date.now();
    // Small delay so the screen settles before audio starts.
    const t = window.setTimeout(() => play(0.9), 350);
    return () => {
      window.clearTimeout(t);
      stopSpeaking();
    };
  }, [current, play]);

  useEffect(() => () => stopSpeaking(), []);

  if (!items.length) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Listening drill" progress={1} onExit={onExit}>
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

  const choose = (option: string) => {
    if (picked) return;
    setPicked(option);
    stopSpeaking();

    const isCorrect = option === current.translation;
    tally.current.total += 1;
    tally.current.skills.add(current.skillId);
    if (isCorrect) tally.current.correct += 1;

    // Replays count as hesitation — they inflate effective latency.
    const latency = Date.now() - startedAt.current + replays * 1200;
    answer(current.skillId, isCorrect, latency, 'listening');

    window.setTimeout(
      () => {
        if (round + 1 >= items.length) {
          const { correct, total, skills } = tally.current;
          setResult({ correct, total, xp: correct * 12, skillIds: [...skills] });
        } else {
          setRound((r) => r + 1);
        }
      },
      reduced ? 200 : 1100,
    );
  };

  return (
    <GameFrame
      title="Listening drill"
      hint="Audio only — the spelling appears after you answer."
      progress={round / items.length}
      onExit={onExit}
    >
      <div className="flex flex-col items-center gap-6">
        <motion.button
          onClick={() => {
            playClick();
            setReplays((r) => r + 1);
            play(0.9);
          }}
          whileTap={reduced ? undefined : { scale: 0.95 }}
          transition={spring.crisp}
          aria-label="Replay audio"
          className="relative grid h-28 w-28 cursor-pointer place-items-center rounded-full bg-primary/12 text-primary hairline border-primary/30"
        >
          {/* Pulse rings only while audio is actually playing. */}
          {speaking && !reduced && (
            <>
              <motion.span
                className="absolute inset-0 rounded-full border border-primary/40"
                animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              />
              <motion.span
                className="absolute inset-0 rounded-full border border-primary/40"
                animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut', delay: 0.7 }}
              />
            </>
          )}
          <SpeakerIcon size={34} />
        </motion.button>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => { playClick(); setReplays((r) => r + 1); play(0.6); }}>
            Slower
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { playClick(); setReplays((r) => r + 1); play(0.9); }}>
            Replay
          </Button>
        </div>

        {picked && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-1"
          >
            <p className="font-display text-title">{current.term}</p>
            <p className="font-mono text-micro text-fg-subtle">/{current.ipa}/</p>
          </motion.div>
        )}

        <div className="grid w-full gap-2.5 sm:grid-cols-2">
          {options.map((opt) => {
            const isAnswer = opt === current.translation;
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
                animate={state === 'wrong' ? 'wrong' : state === 'correct' ? 'correct' : 'idle'}
                onClick={() => {
                  playClick();
                  choose(opt);
                }}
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

        {replays > 1 && !picked && (
          <Badge tone="neutral">
            {replays} replays — this one will come back sooner
          </Badge>
        )}
      </div>
    </GameFrame>
  );
}
