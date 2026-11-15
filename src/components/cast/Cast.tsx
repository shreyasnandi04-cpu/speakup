import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { CAST, type CastId, type Mood } from './castData';

/*
  The SpeakUp cast: original characters, each with one job in the app.
  Drawn as inline SVG on a shared rig (body, head, eyes, mouth, arms, feet),
  so every character supports the same moods and animations:

    idle   gentle bob + blink
    talk   mouth flaps
    cheer  jump, arms up, happy eyes
    sad    droop, frown
    think  head tilt, eyes up

  Ping (the pixel dwarf guide) is drawn separately in PingCharacterArt.
*/

/* Palettes are part of each character's identity, so they are fixed colours,
   not theme tokens, and read well on both light and dark surfaces. */
const PAL: Record<CastId, { body: string; belly: string; dark: string; accent: string; accent2: string }> = {
  bruno: { body: '#9A6237', belly: '#E9C9A0', dark: '#5B3416', accent: '#FFFFFF', accent2: '#E8A33D' },
  kiki: { body: '#E9772E', belly: '#FFF4E6', dark: '#7A3410', accent: '#2F7D6B', accent2: '#F4C04E' },
  tortle: { body: '#7FAE5A', belly: '#E8E3B8', dark: '#3D5E2A', accent: '#8A5A2B', accent2: '#2B2B2B' },
  nova: { body: '#C9D2D6', belly: '#EEF2F3', dark: '#4B5A61', accent: '#33D1A0', accent2: '#F59E0B' },
  rook: { body: '#8F8F96', belly: '#D9D9DE', dark: '#2E2E35', accent: '#8B5CF6', accent2: '#F2F2F2' },
};

const INK = '#2A1A10';

export function CastCharacter({
  id,
  mood = 'idle',
  size = 96,
  className,
}: {
  id: CastId;
  mood?: Mood;
  size?: number;
  className?: string;
}) {
  const reduced = !!useReducedMotion();
  const p = PAL[id];
  const isRobot = id === 'nova';

  // Whole-body motion per mood.
  const bodyAnim = reduced
    ? undefined
    : mood === 'cheer'
      ? { y: [0, -14, 0, -6, 0], rotate: [0, -4, 4, 0, 0] }
      : mood === 'sad'
        ? { y: [2, 3, 2], rotate: 0 }
        : mood === 'think'
          ? { rotate: [0, -5, -5, 0], y: 0 }
          : mood === 'talk'
            ? { y: [0, -2, 0] }
            : { y: [0, -3, 0] };
  const bodyT =
    mood === 'cheer'
      ? { duration: 0.9, repeat: Infinity, repeatDelay: 0.25, ease: 'easeOut' as const }
      : mood === 'talk'
        ? { duration: 0.45, repeat: Infinity }
        : { duration: mood === 'think' ? 2.4 : 2.6, repeat: Infinity, ease: 'easeInOut' as const };

  const armUp = mood === 'cheer';

  return (
    <svg
      width={size}
      height={size * 1.2}
      viewBox="0 0 100 120"
      className={className}
      role="img"
      aria-label={`${CAST[id].name}, ${CAST[id].species.toLowerCase()}`}
    >
      {/* Ground shadow */}
      <motion.ellipse
        cx="50"
        cy="114"
        rx="24"
        ry="4"
        fill="#000"
        opacity={0.14}
        initial={{ rx: 24, opacity: 0.14 }}
        animate={reduced || mood !== 'cheer' ? { rx: 24, opacity: 0.14 } : { rx: [24, 16, 24, 20, 24], opacity: [0.14, 0.07, 0.14, 0.1, 0.14] }}
        transition={reduced || mood !== 'cheer' ? { duration: 0.2 } : bodyT}
      />

      <motion.g animate={bodyAnim} transition={bodyT} style={{ transformOrigin: '50px 110px' }}>
        {/* Tails sit behind the body */}
        {id === 'kiki' && <KikiTail p={p} reduced={reduced} />}
        {id === 'rook' && <RookTail p={p} reduced={reduced} />}

        {/* Feet */}
        <ellipse cx="39" cy="108" rx="8" ry="5" fill={p.dark} />
        <ellipse cx="61" cy="108" rx="8" ry="5" fill={p.dark} />

        {/* Arms (behind body edge so they read as attached) */}
        <Arm side="left" color={id === 'tortle' ? p.body : p.body} up={armUp} reduced={reduced} wave={mood === 'talk'} />
        <Arm side="right" color={p.body} up={armUp} reduced={reduced} wave={false} />

        {/* Body */}
        {id === 'tortle' ? (
          <TortleShell p={p} />
        ) : isRobot ? (
          <g>
            <rect x="27" y="66" width="46" height="42" rx="12" fill={p.body} stroke={p.dark} strokeWidth="2" />
            <rect x="35" y="76" width="30" height="20" rx="5" fill={p.dark} />
            <motion.path
              d="M38 86 L42 86 L44 80 L48 92 L52 78 L56 90 L58 86 L62 86"
              fill="none"
              stroke={p.accent}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={reduced ? undefined : { opacity: mood === 'talk' || mood === 'cheer' ? [0.4, 1, 0.4] : [0.8, 1, 0.8] }}
              transition={{ duration: 0.6, repeat: Infinity }}
            />
          </g>
        ) : (
          <g>
            <ellipse cx="50" cy="88" rx="25" ry="22" fill={p.body} />
            <ellipse cx="50" cy="92" rx="15" ry="14" fill={p.belly} />
          </g>
        )}

        {/* Outfit pieces on the body */}
        {id === 'bruno' && (
          <path d="M36 80 Q50 76 64 80 L62 104 Q50 108 38 104 Z" fill={p.accent} stroke="#E4D8C8" strokeWidth="1" />
        )}
        {id === 'kiki' && (
          <g>
            <path d="M30 72 L66 102" stroke={p.accent} strokeWidth="4" strokeLinecap="round" />
            <rect x="60" y="94" width="14" height="11" rx="3" fill={p.accent} />
            <rect x="63" y="97" width="8" height="2" rx="1" fill={p.accent2} />
          </g>
        )}
        {id === 'rook' && (
          <path d="M28 82 Q50 74 72 82 L72 96 Q50 102 28 96 Z" fill={p.accent} opacity={0.95} />
        )}

        {/* Head group (tilts when thinking) */}
        <motion.g
          animate={reduced ? undefined : mood === 'think' ? { rotate: [0, -8, -8, 0] } : mood === 'sad' ? { rotate: 0, y: 3 } : { rotate: 0, y: 0 }}
          transition={{ duration: 2.4, repeat: mood === 'think' ? Infinity : 0 }}
          style={{ transformOrigin: '50px 66px' }}
        >
          <Head id={id} p={p} />
          <Eyes id={id} p={p} mood={mood} reduced={reduced} />
          <Mouth id={id} p={p} mood={mood} reduced={reduced} />
          <HeadTop id={id} p={p} reduced={reduced} mood={mood} />
        </motion.g>
      </motion.g>

      {/* Mood effects */}
      {mood === 'cheer' && !reduced && <Sparkles />}
      {mood === 'think' && <ThinkDots reduced={reduced} />}
      {mood === 'sad' && <SweatDrop reduced={reduced} />}
    </svg>
  );
}

/* ───────────────────────── Rig parts ───────────────────────── */

function Arm({ side, color, up, reduced, wave }: { side: 'left' | 'right'; color: string; up: boolean; reduced: boolean; wave: boolean }) {
  const x = side === 'left' ? 26 : 74;
  const restRot = side === 'left' ? 20 : -20;
  const upRot = side === 'left' ? 150 : -150;
  return (
    <motion.g
      style={{ transformOrigin: `${x}px 76px` }}
      initial={false}
      animate={
        reduced
          ? { rotate: up ? upRot : restRot }
          : up
            ? { rotate: [upRot - 15, upRot + 10, upRot - 15] }
            : wave
              ? { rotate: [restRot, restRot + (side === 'left' ? 40 : -40), restRot] }
              : { rotate: restRot }
      }
      transition={up || wave ? { duration: 0.5, repeat: Infinity } : { duration: 0.3 }}
    >
      <rect x={x - 5} y="74" width="10" height="24" rx="5" fill={color} />
    </motion.g>
  );
}

function Head({ id, p }: { id: CastId; p: (typeof PAL)[CastId] }) {
  if (id === 'nova') {
    return (
      <g>
        <rect x="24" y="24" width="52" height="44" rx="14" fill={p.body} stroke={p.dark} strokeWidth="2" />
        <rect x="30" y="30" width="40" height="32" rx="9" fill={p.dark} />
        <rect x="18" y="40" width="6" height="14" rx="3" fill={p.dark} />
        <rect x="76" y="40" width="6" height="14" rx="3" fill={p.dark} />
      </g>
    );
  }
  if (id === 'tortle') {
    return (
      <g>
        <ellipse cx="50" cy="50" rx="21" ry="20" fill={p.body} />
        <ellipse cx="50" cy="58" rx="12" ry="7" fill={p.belly} opacity={0.6} />
      </g>
    );
  }
  return (
    <g>
      {/* Ears */}
      {id === 'bruno' && (
        <g>
          <circle cx="30" cy="30" r="8" fill={p.body} />
          <circle cx="30" cy="30" r="4" fill={p.belly} />
          <circle cx="70" cy="30" r="8" fill={p.body} />
          <circle cx="70" cy="30" r="4" fill={p.belly} />
        </g>
      )}
      {id === 'kiki' && (
        <g>
          <path d="M27 36 L30 12 L44 28 Z" fill={p.body} />
          <path d="M31 31 L32 19 L40 28 Z" fill={p.dark} />
          <path d="M73 36 L70 12 L56 28 Z" fill={p.body} />
          <path d="M69 31 L68 19 L60 28 Z" fill={p.dark} />
        </g>
      )}
      {id === 'rook' && (
        <g>
          <path d="M28 34 L30 18 L42 28 Z" fill={p.body} />
          <path d="M72 34 L70 18 L58 28 Z" fill={p.body} />
          <path d="M31 30 L32 22 L38 28 Z" fill={p.belly} />
          <path d="M69 30 L68 22 L62 28 Z" fill={p.belly} />
        </g>
      )}
      <circle cx="50" cy="48" r="24" fill={p.body} />
      {/* Muzzles */}
      {id === 'bruno' && <ellipse cx="50" cy="57" rx="11" ry="8" fill={p.belly} />}
      {id === 'kiki' && <path d="M32 50 Q50 76 68 50 Q60 58 50 58 Q40 58 32 50 Z" fill={p.belly} />}
      {id === 'rook' && (
        <g>
          <ellipse cx="50" cy="58" rx="10" ry="7" fill={p.belly} />
          {/* bandit mask */}
          <path d="M28 44 Q38 38 50 44 Q62 38 72 44 Q70 54 60 52 Q50 50 40 52 Q30 54 28 44 Z" fill={p.dark} />
        </g>
      )}
    </g>
  );
}

function Eyes({ id, p, mood, reduced }: { id: CastId; p: (typeof PAL)[CastId]; mood: Mood; reduced: boolean }) {
  const y = id === 'nova' ? 44 : 46;
  const lx = 41;
  const rx = 59;
  const eyeColor = id === 'nova' ? p.accent : id === 'rook' ? '#FFFFFF' : INK;

  if (mood === 'cheer') {
    // Happy closed arcs
    return (
      <g fill="none" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M${lx - 4} ${y + 1} Q${lx} ${y - 4} ${lx + 4} ${y + 1}`} />
        <path d={`M${rx - 4} ${y + 1} Q${rx} ${y - 4} ${rx + 4} ${y + 1}`} />
        {id === 'tortle' && <Glasses lx={lx} rx={rx} y={y} />}
      </g>
    );
  }

  const lookUp = mood === 'think' ? -2 : 0;
  return (
    <g>
      <motion.g
        animate={reduced ? undefined : { scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 3.6, times: [0, 0.92, 0.96, 1], repeat: Infinity, delay: id.length * 0.3 }}
        style={{ transformOrigin: `50px ${y}px` }}
      >
        {id === 'nova' ? (
          <>
            <rect x={lx - 4} y={y - 4 + lookUp} width="8" height="9" rx="2" fill={eyeColor} />
            <rect x={rx - 4} y={y - 4 + lookUp} width="8" height="9" rx="2" fill={eyeColor} />
          </>
        ) : (
          <>
            <circle cx={lx} cy={y + lookUp} r="3.6" fill={eyeColor} />
            <circle cx={rx} cy={y + lookUp} r="3.6" fill={eyeColor} />
            {id === 'rook' && (
              <>
                <circle cx={lx} cy={y + lookUp} r="1.8" fill={INK} />
                <circle cx={rx} cy={y + lookUp} r="1.8" fill={INK} />
              </>
            )}
            <circle cx={lx + 1.2} cy={y - 1.2 + lookUp} r="1.1" fill="#fff" />
            <circle cx={rx + 1.2} cy={y - 1.2 + lookUp} r="1.1" fill="#fff" />
          </>
        )}
      </motion.g>
      {mood === 'sad' && (
        <g stroke={id === 'nova' ? p.accent : INK} strokeWidth="2" strokeLinecap="round">
          <path d={`M${lx - 5} ${y - 6} L${lx + 3} ${y - 8}`} />
          <path d={`M${rx + 5} ${y - 6} L${rx - 3} ${y - 8}`} />
        </g>
      )}
      {id === 'rook' && mood === 'idle' && (
        // Rook's signature smug eyebrow
        <path d={`M${rx - 4} ${y - 8} L${rx + 5} ${y - 6}`} stroke={INK} strokeWidth="2" strokeLinecap="round" />
      )}
      {id === 'tortle' && (
        <g fill="none" stroke={p.accent2} strokeWidth="1.8">
          <Glasses lx={lx} rx={rx} y={y + lookUp} />
        </g>
      )}
    </g>
  );
}

function Glasses({ lx, rx, y }: { lx: number; rx: number; y: number }) {
  return (
    <>
      <circle cx={lx} cy={y} r="6.5" />
      <circle cx={rx} cy={y} r="6.5" />
      <path d={`M${lx + 6.5} ${y} L${rx - 6.5} ${y}`} />
    </>
  );
}

function Mouth({ id, p, mood, reduced }: { id: CastId; p: (typeof PAL)[CastId]; mood: Mood; reduced: boolean }) {
  const y = id === 'nova' ? 55 : id === 'tortle' ? 58 : 59;
  const stroke = id === 'nova' ? p.accent : INK;

  // Noses first
  const nose =
    id === 'bruno' || id === 'rook' ? (
      <ellipse cx="50" cy={y - 5} rx="4" ry="3" fill={INK} />
    ) : id === 'kiki' ? (
      <ellipse cx="50" cy={y - 5} rx="3" ry="2.4" fill={INK} />
    ) : null;

  let mouth: ReactNode;
  if (mood === 'talk') {
    mouth = (
      <motion.ellipse
        cx="50"
        cy={y + 1}
        rx="4"
        ry="2"
        initial={{ ry: 2 }}
        fill={id === 'nova' ? p.accent : '#7A2E1E'}
        animate={reduced ? { ry: 2.5 } : { ry: [1, 4, 1.5, 3.5, 1] }}
        transition={{ duration: 0.5, repeat: Infinity }}
      />
    );
  } else if (mood === 'cheer') {
    mouth = <path d={`M43 ${y - 1} Q50 ${y + 9} 57 ${y - 1} Z`} fill={id === 'nova' ? p.accent : '#7A2E1E'} />;
  } else if (mood === 'sad') {
    mouth = <path d={`M44 ${y + 3} Q50 ${y - 2} 56 ${y + 3}`} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />;
  } else if (mood === 'think') {
    mouth = <path d={`M46 ${y + 1} L54 ${y}`} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />;
  } else if (id === 'rook') {
    // smirk
    mouth = <path d={`M44 ${y} Q52 ${y + 4} 57 ${y - 2}`} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />;
  } else {
    mouth = <path d={`M44 ${y} Q50 ${y + 5} 56 ${y}`} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />;
  }

  return (
    <g>
      {nose}
      {mouth}
      {/* Cheeks */}
      {id !== 'nova' && <circle cx="34" cy={y - 2} r="3.5" fill="#F28B82" opacity={0.35} />}
      {id !== 'nova' && <circle cx="66" cy={y - 2} r="3.5" fill="#F28B82" opacity={0.35} />}
    </g>
  );
}

function HeadTop({ id, p, reduced, mood }: { id: CastId; p: (typeof PAL)[CastId]; reduced: boolean; mood: Mood }) {
  if (id === 'bruno') {
    // Chef hat
    return (
      <g>
        <rect x="36" y="20" width="28" height="9" rx="2" fill="#FFFFFF" stroke="#E4D8C8" />
        <circle cx="40" cy="15" r="7" fill="#FFFFFF" />
        <circle cx="50" cy="11" r="8" fill="#FFFFFF" />
        <circle cx="60" cy="15" r="7" fill="#FFFFFF" />
      </g>
    );
  }
  if (id === 'kiki') {
    // Courier cap
    return (
      <g>
        <path d="M33 30 Q50 14 67 30 Z" fill={p.accent} />
        <path d="M62 29 Q74 28 78 32 Q68 33 60 31 Z" fill={p.accent} />
        <circle cx="50" cy="21" r="2" fill={p.accent2} />
      </g>
    );
  }
  if (id === 'tortle') {
    // Mortarboard
    return (
      <g>
        <rect x="38" y="28" width="24" height="6" rx="1.5" fill={p.accent2} />
        <path d="M30 28 L50 20 L70 28 L50 34 Z" fill={p.accent2} />
        <motion.g
          animate={reduced ? undefined : { rotate: [0, 12, 0] }}
          transition={{ duration: 2.2, repeat: Infinity }}
          style={{ transformOrigin: '50px 27px' }}
        >
          <path d="M50 27 L66 30 L66 40" stroke="#E8A33D" strokeWidth="1.6" fill="none" />
          <circle cx="66" cy="41" r="2" fill="#E8A33D" />
        </motion.g>
      </g>
    );
  }
  if (id === 'nova') {
    const glow = mood === 'cheer' ? p.accent2 : p.accent;
    return (
      <g>
        <rect x="48.5" y="12" width="3" height="12" fill={p.dark} />
        <motion.circle
          cx="50"
          cy="11"
          r="4.5"
          fill={glow}
          initial={{ r: 4.5 }}
          animate={reduced ? undefined : { opacity: [0.55, 1, 0.55], r: [4, 5, 4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      </g>
    );
  }
  // Rook: backwards cap
  return (
    <g>
      <path d="M32 30 Q50 16 68 30 Z" fill={p.accent} />
      <path d="M30 30 Q24 30 22 34 Q28 34 34 31 Z" fill={p.accent} />
    </g>
  );
}

function TortleShell({ p }: { p: (typeof PAL)[CastId] }) {
  return (
    <g>
      <ellipse cx="50" cy="88" rx="27" ry="22" fill={p.accent} />
      <ellipse cx="50" cy="88" rx="22" ry="18" fill="#A9773F" />
      <path d="M50 74 L60 80 L60 92 L50 98 L40 92 L40 80 Z" fill="none" stroke={p.accent} strokeWidth="2" />
      <path d="M40 80 L31 76 M60 80 L69 76 M40 92 L31 98 M60 92 L69 98 M50 98 L50 106 M50 74 L50 68" stroke={p.accent} strokeWidth="2" />
      {/* the book he always carries */}
      <rect x="56" y="88" width="16" height="12" rx="1.5" fill="#B4433A" transform="rotate(-12 64 94)" />
      <rect x="58" y="90" width="12" height="1.6" fill="#F4E3C1" transform="rotate(-12 64 94)" />
    </g>
  );
}

function KikiTail({ p, reduced }: { p: (typeof PAL)[CastId]; reduced: boolean }) {
  return (
    <motion.g
      style={{ transformOrigin: '68px 100px' }}
      animate={reduced ? undefined : { rotate: [0, 14, 0] }}
      transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path d="M66 100 Q92 98 90 70 Q84 84 70 88 Z" fill={p.body} />
      <path d="M90 70 Q88 80 82 83 Q86 74 90 70 Z" fill={p.belly} />
    </motion.g>
  );
}

function RookTail({ p, reduced }: { p: (typeof PAL)[CastId]; reduced: boolean }) {
  return (
    <motion.g
      style={{ transformOrigin: '30px 100px' }}
      animate={reduced ? undefined : { rotate: [0, -10, 0] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path d="M32 102 Q6 100 10 74 Q18 92 32 94 Z" fill={p.body} />
      <path d="M13 84 Q18 90 24 92" stroke={p.dark} strokeWidth="4" fill="none" />
      <path d="M10 76 Q12 80 16 82" stroke={p.dark} strokeWidth="4" fill="none" />
    </motion.g>
  );
}

function Sparkles() {
  const pts = [
    { x: 14, y: 30, d: 0 },
    { x: 86, y: 26, d: 0.3 },
    { x: 20, y: 70, d: 0.6 },
    { x: 84, y: 66, d: 0.15 },
  ];
  return (
    <g>
      {pts.map((s) => (
        <motion.path
          key={`${s.x}-${s.y}`}
          d={`M${s.x} ${s.y - 5} L${s.x + 1.5} ${s.y - 1.5} L${s.x + 5} ${s.y} L${s.x + 1.5} ${s.y + 1.5} L${s.x} ${s.y + 5} L${s.x - 1.5} ${s.y + 1.5} L${s.x - 5} ${s.y} L${s.x - 1.5} ${s.y - 1.5} Z`}
          fill="#F59E0B"
          animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
          transition={{ duration: 1, repeat: Infinity, delay: s.d }}
          style={{ transformOrigin: `${s.x}px ${s.y}px` }}
        />
      ))}
    </g>
  );
}

function ThinkDots({ reduced }: { reduced: boolean }) {
  return (
    <g fill="#9CA3AF">
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx={74 + i * 7}
          cy={18 - i * 5}
          r={2 + i}
          animate={reduced ? undefined : { opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </g>
  );
}

function SweatDrop({ reduced }: { reduced: boolean }) {
  return (
    <motion.path
      d="M76 30 Q80 38 76 41 Q72 38 76 30 Z"
      fill="#7CC4F2"
      animate={reduced ? undefined : { y: [0, 8], opacity: [1, 0] }}
      transition={{ duration: 1.4, repeat: Infinity }}
    />
  );
}

/** A character with a speech bubble: the standard way a host talks to you. */
export function CastHost({
  id,
  line,
  mood = 'talk',
  size = 72,
  className,
}: {
  id: CastId;
  line: ReactNode;
  mood?: Mood;
  size?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const c = CAST[id];
  return (
    <div className={`flex items-end gap-3 ${className ?? ''}`}>
      <CastCharacter id={id} mood={mood} size={size} className="shrink-0" />
      <motion.div
        key={typeof line === 'string' ? line : undefined}
        initial={reduced ? false : { opacity: 0, scale: 0.85, x: -8 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        className="relative mb-4 min-w-0 rounded-2xl rounded-bl-sm border border-line bg-surface px-3.5 py-2.5 shadow-e2"
      >
        <p className={`text-micro font-bold ${c.tone}`}>{c.name}</p>
        <p className="mt-0.5 text-label text-fg">{line}</p>
      </motion.div>
    </div>
  );
}
