import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { SpeakerIcon } from '../components/ui/Icons';
import { popIn, staticVariants } from '../design/motion';
import { languageByCode, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { playClick, playFailure, playSuccess } from '../lib/audio';
import { useStore, useTaughtVocab, useTodaysMix } from '../store';
import { EmptyGame, GameFrame, ResultsPanel, type GameResult } from './shared';
import { shuffle } from './utils';

const ROUNDS = 6;

/** German keyboards aren't universal — fold umlauts/ß to their ASCII digraphs
 *  so "gruen" is accepted for "grün", and strip a leading article so the drill
 *  scores the word itself (gender has its own game). */
function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[.,!?¿¡;:]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|el|la|los|las|un|una|le|les|il|lo)\s+/, '')
    .trim();
}

/**
 * Type-it: the app shows the meaning, you produce the word. Recall from a blank
 * page is far stickier than picking from tiles, so this is the strongest of the
 * practice modes — and it's the same for every language.
 */
export function TypeIt({ onExit }: { onExit: () => void }) {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const mix = useTodaysMix(ROUNDS);
  const taught = useTaughtVocab(targetLang);
  const locale = languageByCode(targetLang).locale;

  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState<null | boolean>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const shownAtRef = useRef(Date.now());
  const tallyRef = useRef({ correct: 0, total: 0, skills: new Set<string>() });

  const mixRef = useRef(mix);
  mixRef.current = mix;

  // Build a fresh set of prompts each round, favouring what the scheduler surfaced.
  const prompts = useMemo<VocabItem[]>(() => {
    const prioritized = new Set(mixRef.current.map((m) => m.skillId));
    const preferred = taught.filter((v) => prioritized.has(v.skillId));
    const rest = taught.filter((v) => !prioritized.has(v.skillId));
    return [...shuffle(preferred), ...shuffle(rest)].slice(0, ROUNDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taught, round]);

  useEffect(() => {
    tallyRef.current = { correct: 0, total: 0, skills: new Set() };
    setIndex(0);
    setValue('');
    setChecked(null);
    shownAtRef.current = Date.now();
  }, [round]);

  useEffect(() => {
    if (checked === null) inputRef.current?.focus();
  }, [index, checked]);

  if (!prompts.length) return <EmptyGame onExit={onExit} />;

  if (result) {
    return (
      <GameFrame title="Type it" progress={1} onExit={onExit}>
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

  const check = () => {
    if (checked !== null || !value.trim()) return;
    const ok = normalize(value) === normalize(current.term);
    const latency = Date.now() - shownAtRef.current;

    tallyRef.current.total += 1;
    tallyRef.current.skills.add(current.skillId);
    if (ok) tallyRef.current.correct += 1;

    answer(current.skillId, ok, latency, 'typed');
    setChecked(ok);
    if (ok) playSuccess();
    else playFailure();
  };

  const next = () => {
    playClick();
    if (index + 1 >= total) {
      const { correct, total: t, skills } = tallyRef.current;
      setResult({ correct, total: t, xp: correct * 12, skillIds: [...skills] });
      return;
    }
    setIndex((i) => i + 1);
    setValue('');
    setChecked(null);
    shownAtRef.current = Date.now();
  };

  return (
    <GameFrame
      title="Type it"
      hint="Read the meaning, then type the word. Umlauts can be typed as ae / oe / ue / ss."
      progress={index / total}
      onExit={onExit}
    >
      <motion.div
        key={`${round}-${index}`}
        variants={reduced ? staticVariants : popIn}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center gap-6 py-6 text-center"
      >
        <div>
          <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            Write in {languageByCode(targetLang).name}
          </p>
          <p className="mt-2 text-headline font-display">{current.translation}</p>
        </div>

        <div className="w-full max-w-sm">
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (checked === null) check();
                else next();
              }
            }}
            disabled={checked !== null}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Type your answer…"
            className={cn(
              'w-full rounded-card bg-elevated px-4 py-3 text-center text-lead text-fg outline-none hairline transition-colors placeholder:text-fg-subtle',
              checked === null && 'focus-visible:border-primary',
              checked === true && 'border-mastery bg-mastery/12',
              checked === false && 'border-danger bg-danger/12',
            )}
          />

          {checked !== null && (
            <motion.div
              variants={reduced ? staticVariants : popIn}
              initial="hidden"
              animate="show"
              className="mt-3 flex items-center justify-center gap-2 text-label"
            >
              {checked ? (
                <span className="font-medium text-mastery">Correct!</span>
              ) : (
                <span className="text-fg-muted">
                  Answer: <span className="font-display font-medium text-fg">{current.term}</span>
                </span>
              )}
              <button
                onClick={() => void speak(current.term, { locale, rate: 0.9 })}
                aria-label="Hear it"
                className="grid h-8 w-8 place-items-center rounded-pill text-fg-subtle transition-colors hover:bg-elevated hover:text-fg"
              >
                <SpeakerIcon size={15} />
              </button>
            </motion.div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {checked === null ? (
            <Button onClick={check} disabled={!value.trim()}>
              Check
            </Button>
          ) : (
            <Button onClick={next}>{index + 1 >= total ? 'Finish' : 'Next'}</Button>
          )}
        </div>

        <p className="text-micro tnum text-fg-subtle">
          {index + 1} / {total}
        </p>
      </motion.div>
    </GameFrame>
  );
}
