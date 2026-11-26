/*
  Adapted from page-mascot by Kamran Ahmed — https://github.com/nilbuild/page-mascot
  MIT License, Copyright (c) 2026 Kamran Ahmed. Full text: public/mascots/LICENSE.txt

  Note: on the shipped sheets the cell named 'wink' is drawn as star-eyes.

  SpeakUp changes: `zoom` fills the box, `reaction` forces an expression (moods like cheer/sad),
  `look` pins the gaze instead of following the pointer, `interactive={false}`
  renders a plain element so a mascot can sit inside another button or link,
  and sheets resolve against Vite's base URL for the /speakup/ subpath.
*/
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

const DIRECTIONS = ['up-left', 'up', 'up-right', 'left', 'center', 'right', 'down-left', 'down', 'down-right'] as const;

const REACTIONS = ['blink', 'heart', 'sparkle', 'surprised', 'wink', 'bashful', 'sleepy', 'dizzy', 'delighted'] as const;

export type Direction = (typeof DIRECTIONS)[number];
export type Reaction = (typeof REACTIONS)[number];

// Clockwise from the right, matching atan2 with y pointing down.
const CLOCKWISE: Direction[] = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'];
const SECTOR = (Math.PI * 2) / CLOCKWISE.length;
const HYSTERESIS = 0.12;
const DEAD_ZONE = 70;

const PAYOFFS: Reaction[] = ['heart', 'sparkle', 'delighted'];
const BOOP_PAYOFF = 120;
const BOOP_END = 560;
const SQUASH_MS = 420;
const DIZZY_AFTER = 4;
const DIZZY_WINDOW = 1600;
const DIZZY_END = 1100;

const SQUASH: Keyframe[] = [
  { transform: 'scale(1, 1)', easing: 'ease-in' },
  { transform: 'scale(1.10, 0.86)', offset: 0.18, easing: 'ease-out' },
  { transform: 'scale(0.95, 1.08)', offset: 0.45, easing: 'ease-in-out' },
  { transform: 'scale(1.03, 0.97)', offset: 0.72, easing: 'ease-in-out' },
  { transform: 'scale(1, 1)' },
];

// background-size 300% makes each cell a clean 0/50/100% step on both axes.
function cell(index: number): CSSProperties {
  return { backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%` };
}

function wrap(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

const layer: CSSProperties = {
  position: 'absolute',
  inset: 0,
  backgroundSize: '300% 300%',
  backgroundRepeat: 'no-repeat',
};

const SHEETS = `${import.meta.env.BASE_URL}mascots/`;

export type MascotProps = {
  /** Character name: loads `mascots/<name>-directions.webp` and `-reactions.webp`. */
  character: string;
  size?: number;
  className?: string;
  /** What a screen reader calls it. */
  label?: string;
  /** Show this expression instead of the face that follows the pointer. */
  reaction?: Reaction | null;
  /** Hold the gaze in one direction instead of following the pointer. */
  look?: Direction;
  /** Boop on click. Off when the mascot sits inside another control. */
  interactive?: boolean;
  /** Scale the drawing inside its box; the sheets leave a margin round each face. */
  zoom?: number;
};

export function Mascot({
  character,
  size = 140,
  className,
  label = 'mascot',
  reaction: forced = null,
  look,
  interactive = true,
  zoom = 1,
}: MascotProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const squashRef = useRef<HTMLSpanElement>(null);
  const timersRef = useRef<number[]>([]);
  const boopsRef = useRef({ count: 0, at: 0 });
  const [direction, setDirection] = useState<Direction>('center');
  const [booped, setBooped] = useState<Reaction | null>(null);

  useEffect(() => {
    if (look || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let sector = -1;
    let pointer: { x: number; y: number } | null = null;

    const aim = () => {
      const el = rootRef.current;
      if (!el || !pointer) return;
      const box = el.getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);
      if (Math.hypot(dx, dy) < DEAD_ZONE) {
        sector = -1;
        setDirection('center');
        return;
      }
      // Hold the current sector until the pointer is well past its edge.
      const angle = Math.atan2(dy, dx);
      if (sector !== -1 && Math.abs(wrap(angle - sector * SECTOR)) < SECTOR / 2 + HYSTERESIS) return;
      sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
      setDirection(CLOCKWISE[sector]);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      aim();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', aim, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', aim);
    };
  }, [look]);

  useEffect(() => () => timersRef.current.forEach(window.clearTimeout), []);

  const boop = () => {
    timersRef.current.forEach(window.clearTimeout);
    timersRef.current = [];
    const later = (ms: number, next: Reaction | null) => {
      timersRef.current.push(window.setTimeout(() => setBooped(next), ms));
    };

    const now = Date.now();
    const boops = boopsRef.current;
    boops.count = now - boops.at < DIZZY_WINDOW ? boops.count + 1 : 1;
    boops.at = now;

    if (boops.count >= DIZZY_AFTER) {
      boops.count = 0;
      setBooped('dizzy');
      later(DIZZY_END, null);
    } else {
      setBooped('blink');
      later(BOOP_PAYOFF, PAYOFFS[(boops.count - 1) % PAYOFFS.length]);
      later(BOOP_END, null);
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Per-keyframe easing with the effect itself linear: an easing on the effect
    // would reinterpret every offset and front-load the whole bounce.
    squashRef.current?.animate(SQUASH, { duration: SQUASH_MS, easing: 'linear' });
  };

  const reaction = booped ?? forced;
  const gaze = look ?? direction;
  const style: CSSProperties = {
    position: 'relative',
    display: 'block',
    flexShrink: 0,
    width: size,
    height: size,
    padding: 0,
    border: 0,
    background: 'transparent',
    appearance: 'none',
    cursor: interactive ? 'pointer' : 'inherit',
    userSelect: 'none',
  };

  const face = (
    <span
      ref={squashRef}
      style={{ position: 'relative', display: 'block', width: '100%', height: '100%', transformOrigin: '50% 78%' }}
    >
      <span style={{ position: 'absolute', inset: 0, transform: zoom === 1 ? undefined : `scale(${zoom})`, transformOrigin: '50% 70%' }}>
      <span
        style={{
          ...layer,
          backgroundImage: `url(${SHEETS}${character}-directions.webp)`,
          ...cell(DIRECTIONS.indexOf(gaze)),
          opacity: reaction ? 0 : 1,
        }}
      />
      {/* Always mounted so the sheet is fetched up front, never on the first click. */}
      <span
        style={{
          ...layer,
          backgroundImage: `url(${SHEETS}${character}-reactions.webp)`,
          ...cell(REACTIONS.indexOf(reaction ?? 'blink')),
          opacity: reaction ? 1 : 0,
        }}
      />
      </span>
    </span>
  );

  return interactive ? (
    <button
      ref={(el) => {
        rootRef.current = el;
      }}
      type="button"
      onClick={boop}
      aria-label={`Boop ${label}`}
      className={className}
      style={style}
    >
      {face}
    </button>
  ) : (
    <span
      ref={(el) => {
        rootRef.current = el;
      }}
      role="img"
      aria-label={label}
      className={className}
      style={style}
    >
      {face}
    </span>
  );
}
