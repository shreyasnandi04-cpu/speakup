import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { LANGUAGES } from '../engine/content';
import { computeTower, rankFor, type Tower } from '../engine/tower';
import type { SkillState } from '../engine/mastery';
import { cn } from '../lib/cn';
import { SparkIcon } from './ui/Icons';

/**
 * Language collection — the roster view. Every card uses the same semantic
 * walnut/parchment tokens as the rest of the app, so the theme stays coherent.
 */

export function LanguageCollection({
  skills,
  passedTests,
  activeLang,
  onSelect,
}: {
  skills: Record<string, SkillState>;
  passedTests: string[];
  activeLang: string;
  onSelect: (lang: string) => void;
}) {
  const reduced = useReducedMotion();
  const [showAll, setShowAll] = useState(false);

  const { started, locked } = useMemo(() => {
    const all = LANGUAGES.map((l) => ({ lang: l, tower: computeTower(l.code, skills, passedTests) }));
    return {
      started: all
        .filter((x) => x.tower.started)
        .sort((a, b) => b.tower.built - a.tower.built),
      locked: all.filter((x) => !x.tower.started),
    };
  }, [skills, passedTests]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-3 flex items-baseline gap-2">
          <h3 className="font-display text-title">Languages</h3>
          <span className="tnum text-title font-bold text-primary">
            {started.length}
            <span className="text-fg-subtle">/{LANGUAGES.length}</span>
          </span>
        </div>

        {started.length === 0 ? (
          <p className="rounded-card bg-elevated px-4 py-6 text-center text-label text-fg-muted hairline">
            No tower started yet. Finish your first lesson and it appears here.
          </p>
        ) : (
          <motion.ul
            variants={staggerParent(started.length)}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          >
            {started.map(({ lang, tower }) => (
              <motion.li key={lang.code} variants={reduced ? staticVariants : riseIn}>
                <LanguageCard
                  code={lang.code}
                  name={lang.name}
                  nativeName={lang.nativeName}
                  tower={tower}
                  active={lang.code === activeLang}
                  onSelect={onSelect}
                />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>

      {locked.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <h4 className="text-micro font-bold uppercase tracking-widest text-fg-subtle">
              Not started
            </h4>
            <span className="h-px flex-1 bg-line" />
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(showAll ? locked : locked.slice(0, 8)).map(({ lang }) => (
              <li key={lang.code}>
                <LockedCard
                  code={lang.code}
                  name={lang.name}
                  nativeName={lang.nativeName}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
          {locked.length > 8 && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="cursor-pointer rounded-pill bg-elevated px-4 py-2 text-label font-semibold text-fg-muted transition-colors hairline hover:text-fg"
              >
                {showAll ? 'Show fewer' : `Show all ${locked.length} languages`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LanguageCard({
  code,
  name,
  nativeName,
  tower,
  active,
  onSelect,
}: {
  code: string;
  name: string;
  nativeName: string;
  tower: Tower;
  active: boolean;
  onSelect: (lang: string) => void;
}) {
  const pct = tower.height ? tower.built / tower.height : 0;

  return (
    <button
      onClick={() => onSelect(code)}
      className={cn(
        'group relative w-full overflow-hidden rounded-card text-left transition-transform',
        'hover:-translate-y-0.5 focus-visible:-translate-y-0.5',
        active ? 'ring-2 ring-primary' : '',
      )}
      aria-label={`${name}: floor ${tower.built} of ${tower.height}`}
    >
      {/* Portrait band — semantic lamplight, not per-language raw hues. */}
      <div
        className={cn(
          'relative flex h-24 items-end overflow-hidden bg-surface p-3 wood-grain',
          active ? 'bg-primary/18' : 'bg-surface',
        )}
      >
        <span className="absolute inset-x-0 top-0 h-px bg-primary/50" />
        <span className="absolute inset-x-0 bottom-0 h-6 bg-primary/10" />
        <span className="relative font-display text-lead font-bold leading-none text-fg drop-shadow">
          {nativeName}
        </span>

        {/* Floor badge, bottom-left over the seam. */}
        <span className="absolute -bottom-3 left-2 grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-primary text-micro font-bold text-on-primary">
          <span className="tnum">{tower.built}</span>
        </span>

        {tower.toppedOut && (
          <span className="absolute right-2 top-2 rounded-pill bg-mastery px-2 py-0.5 text-micro font-bold text-bg">
            MAX
          </span>
        )}
        {tower.retestDue > 0 && !tower.toppedOut && (
          <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-warn text-micro font-bold text-on-primary">
            <span className="tnum">{tower.retestDue}</span>
          </span>
        )}
      </div>

      {/* Stat strip */}
      <div className="bg-elevated px-3 pb-2.5 pt-4">
        <p className="truncate text-micro font-medium text-fg">{name}</p>
        <p className="mt-0.5 text-micro text-fg-subtle">{rankFor(tower.built, tower.height)}</p>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg">
          <div
            className={cn('h-full rounded-full', tower.toppedOut ? 'bg-mastery' : 'bg-primary')}
            style={{ width: `${Math.max(pct * 100, 2)}%` }}
          />
        </div>
        <p className="tnum mt-1 text-micro text-fg-subtle">
          {tower.built}/{tower.height} floors
        </p>
      </div>
    </button>
  );
}

function LockedCard({
  code,
  name,
  nativeName,
  onSelect,
}: {
  code: string;
  name: string;
  nativeName: string;
  onSelect: (lang: string) => void;
}) {
  return (
    <button
      onClick={() => onSelect(code)}
      className="group relative w-full overflow-hidden rounded-card text-left opacity-70 transition-opacity hover:opacity-100"
      aria-label={`${name}: not started`}
    >
      <div
        className="relative flex h-24 items-end overflow-hidden bg-surface/70 p-3 grayscale transition-all group-hover:bg-primary/12 group-hover:grayscale-0 wood-grain"
      >
        <span className="absolute inset-x-0 top-0 h-px bg-line-strong/40" />
        <span className="relative font-display text-lead font-bold leading-none text-fg-muted">
          {nativeName}
        </span>
      </div>
      <div className="flex items-center justify-between bg-elevated px-3 py-2.5">
        <span className="truncate text-micro font-medium text-fg-muted">{name}</span>
        <span className="flex items-center gap-1 text-micro font-semibold text-primary">
          <SparkIcon size={12} />
          Start
        </span>
      </div>
    </button>
  );
}
