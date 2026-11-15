import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { duration, ease } from '../design/motion';
import type { Floor, Tower } from '../engine/tower';
import { cn } from '../lib/cn';
import { CheckIcon, SparkIcon } from './ui/Icons';
import { SKILL_ICONS } from './skillIcons';

/**
 * The road map.
 *
 * A winding vertical path of level nodes — the same floors as the tower, laid
 * out as a climb rather than a building. Nodes snake left and right on a sine
 * so the eye has to travel, which is what makes a long list feel like a journey
 * instead of a backlog.
 */

const ROW_H = 96;
const NODE = 68;
const AMPLITUDE = 84;

/** Horizontal offset for a node, in px from centre. */
function offsetFor(index: number): number {
  return Math.sin(index * 0.82) * AMPLITUDE;
}

export function PathMap({
  tower,
  onSelect,
}: {
  tower: Tower;
  onSelect?: (floor: Floor) => void;
}) {
  // The slice's last node closes the unit: it is the unit check.
  const reduced = useReducedMotion();
  const floors = tower.floors;

  /** Connector polyline through every node centre, drawn behind the nodes. */
  const connector = useMemo(() => {
    return floors
      .map((_, i) => `${offsetFor(i).toFixed(1)},${(i * ROW_H + ROW_H / 2).toFixed(1)}`)
      .join(' ');
  }, [floors]);

  /** Leading run of finished floors in this slice. */
  const completedInSlice = useMemo(() => {
    let n = 0;
    for (const f of floors) {
      if (!f.complete) break;
      n++;
    }
    return n;
  }, [floors]);

  const totalH = floors.length * ROW_H;

  return (
    <div className="relative mx-auto w-full max-w-md" style={{ height: totalH }}>
      {/* Path line */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`${-AMPLITUDE - NODE} 0 ${(AMPLITUDE + NODE) * 2} ${totalH}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          points={connector}
          fill="none"
          stroke="rgb(var(--line-strong))"
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="2 22"
          opacity={0.5}
        />
        {/*
          Completed stretch, measured within THIS slice. Using the tower-wide
          built count would be wrong for any unit after the first — unit 2 would
          light its own first N nodes instead of the ones actually finished.
        */}
        {completedInSlice > 0 && (
          <motion.polyline
            points={floors
              .slice(0, completedInSlice)
              .map((_, i) => `${offsetFor(i).toFixed(1)},${(i * ROW_H + ROW_H / 2).toFixed(1)}`)
              .join(' ')}
            fill="none"
            stroke="rgb(var(--primary))"
            strokeWidth={10}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="2 22"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 1.1, ease: ease.out }}
          />
        )}
      </svg>

      {floors.map((floor, i) => {
        const isCurrent = floor.level === tower.built + 1;
        const x = offsetFor(i);
        const isMilestone = i === floors.length - 1;
        const FocusIcon = SKILL_ICONS[floor.focus];
        // Caption sits on the side with more room: opposite the node's swing.
        const captionLeft = x > 0;

        return (
          <div
            key={floor.level}
            className="absolute left-1/2 flex flex-col items-center"
            style={{
              top: i * ROW_H + (ROW_H - NODE) / 2,
              transform: `translateX(calc(-50% + ${x}px))`,
            }}
          >
            {isCurrent && (
              <motion.span
                className="absolute -top-7 whitespace-nowrap rounded-pill bg-primary px-2.5 py-1 text-micro font-bold uppercase tracking-wider text-on-primary shadow-e2"
                animate={reduced ? undefined : { y: [0, -3, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                Start
              </motion.span>
            )}
            {isCurrent && (
              <span
                className={cn(
                  'absolute top-1/2 hidden w-40 -translate-y-1/2 rounded-card bg-surface px-3 py-2 shadow-e2 hairline sm:block',
                  captionLeft ? 'right-[calc(100%+14px)] text-right' : 'left-[calc(100%+14px)]',
                )}
                style={{ marginTop: -6 }}
              >
                <span className="block text-micro font-semibold uppercase tracking-widest text-primary">
                  {floor.focus}
                </span>
                <span className="mt-0.5 block text-label font-semibold leading-snug text-fg">{floor.title}</span>
              </span>
            )}

            <motion.button
              onClick={() => onSelect?.(floor)}
              disabled={floor.locked}
              initial={reduced ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: duration.base, ease: ease.out, delay: Math.min(i * 0.03, 0.6) }
              }
              whileTap={floor.locked || reduced ? undefined : { scale: 0.93 }}
              aria-label={
                floor.locked
                  ? `Lesson ${floor.level}: ${floor.title}, locked`
                  : `Lesson ${floor.level}: ${floor.title}, ${floor.focus}${floor.complete ? ', complete' : ''}`
              }
              className={cn(
                'relative grid place-items-center rounded-full transition-colors',
                'disabled:cursor-not-allowed',
                floor.locked ? 'cursor-not-allowed' : 'cursor-pointer',
              )}
              style={{ width: NODE, height: NODE }}
            >
              {/* Solid drop-shadow plate underneath — the chunky game look. */}
              <span
                className={cn(
                  'absolute inset-0 translate-y-1.5 rounded-full',
                  floor.complete
                    ? 'bg-mastery/40'
                    : isCurrent
                      ? 'bg-primary/40'
                      : 'bg-line-strong/40',
                )}
              />

              <span
                className={cn(
                  'absolute inset-0 grid place-items-center rounded-full border-4',
                  floor.complete
                    ? 'border-mastery/70 bg-mastery text-bg'
                    : isCurrent
                      ? 'border-primary/70 bg-primary text-on-primary'
                      : floor.locked
                        ? 'border-line bg-elevated text-fg-subtle'
                        : 'border-line-strong bg-elevated text-fg-muted',
                )}
              >
                {floor.complete ? (
                  <CheckIcon size={26} strokeWidth={3} />
                ) : isMilestone ? (
                  <SparkIcon size={24} />
                ) : (
                  <span className="tnum font-display text-lead font-bold">{floor.level}</span>
                )}
              </span>

              {/* Progress ring around a partially-done node. */}
              {/* Only lessons you've actually begun: the mastery prior alone is ~30%. */}
              {!floor.complete && floor.started && floor.progress > 0.02 && (
                <svg className="absolute -inset-1.5" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="rgb(var(--primary))"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 46}
                    strokeDashoffset={2 * Math.PI * 46 * (1 - floor.progress)}
                    transform="rotate(-90 50 50)"
                  />
                </svg>
              )}

              {/* Lapsed certification marker. */}
              {floor.needsRetest && (
                <motion.span
                  className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-warn text-micro font-bold text-on-primary"
                  animate={reduced ? undefined : { scale: [1, 1.12, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  !
                </motion.span>
              )}
              {/* Which of the four skills this lesson trains. */}
              {!isMilestone && (
                <span
                  className={cn(
                    'absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-surface',
                    floor.complete ? 'bg-mastery text-bg' : isCurrent ? 'bg-surface text-primary' : 'bg-surface text-fg-subtle',
                  )}
                  aria-hidden
                >
                  <FocusIcon size={12} />
                </span>
              )}
            </motion.button>

            {/* Cleared levels read from the green check + the band header's
                "Cleared" tag — a label under every node just stacked up as a wall
                of repeated text. Only milestones keep a caption. */}
            {isMilestone && (
              <span
                className={cn(
                  'mt-1 whitespace-nowrap text-micro font-semibold',
                  floor.complete ? 'text-mastery' : 'text-warn',
                )}
              >
                Unit check
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Section banner between blocks of levels, like a unit header. */
export function PathSection({
  title,
  subtitle,
  tone = 'primary',
}: {
  title: string;
  subtitle?: string;
  tone?: 'primary' | 'mastery';
}) {
  return (
    <div
      className={cn(
        'sticky top-2 z-10 mb-4 rounded-card px-4 py-3 shadow-e2',
        tone === 'mastery' ? 'bg-mastery' : 'bg-primary',
      )}
    >
      <p className="text-micro font-bold uppercase tracking-widest text-on-primary/80">
        {subtitle}
      </p>
      <p className="font-display text-lead font-bold text-on-primary">{title}</p>
    </div>
  );
}
