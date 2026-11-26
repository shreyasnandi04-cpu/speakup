import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Mascot, type Direction, type Reaction } from '../mascot/Mascot';
import { CAST, type CastId, type Mood } from './castData';

/*
  The SpeakUp cast, drawn with page-mascot characters (MIT, see
  components/mascot/Mascot.tsx). Each one follows the pointer with its eyes;
  a mood picks an expression from its reactions sheet, plus a little body
  motion so they still feel alive on touch screens, where nothing is tracked:

    idle   follows the pointer, gentle bob
    talk   follows the pointer, quick bob
    cheer  delighted face, jump
    sad    surprised face, slump
    think  looks up and away, slow tilt
*/

const MOOD_FACE: Record<Mood, { reaction: Reaction | null; look?: Direction }> = {
  idle: { reaction: null },
  talk: { reaction: null },
  cheer: { reaction: 'delighted' },
  // No sheet has a frown; surprise reads right for every 'sad' line we use.
  sad: { reaction: 'surprised' },
  think: { reaction: null, look: 'up-right' },
};

function moodMotion(mood: Mood, reduced: boolean) {
  if (reduced) return { animate: undefined, transition: undefined };
  switch (mood) {
    case 'cheer':
      return {
        animate: { y: [0, -12, 0, -5, 0] },
        transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.3, ease: 'easeOut' as const },
      };
    case 'sad':
      return { animate: { y: 3 }, transition: { duration: 0.4 } };
    case 'think':
      return { animate: { rotate: [0, -4, -4, 0] }, transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const } };
    case 'talk':
      return { animate: { y: [0, -2, 0] }, transition: { duration: 0.5, repeat: Infinity } };
    default:
      return { animate: { y: [0, -3, 0] }, transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const } };
  }
}

export function CastCharacter({
  id,
  mood = 'idle',
  size = 96,
  className,
  interactive = false,
}: {
  id: CastId;
  mood?: Mood;
  size?: number;
  className?: string;
  /** Boop on click. Off by default because cast often sits inside buttons. */
  interactive?: boolean;
}) {
  const reduced = !!useReducedMotion();
  const c = CAST[id];
  const face = MOOD_FACE[mood];
  const { animate, transition } = moodMotion(mood, reduced);
  return (
    <motion.span className={`inline-block ${className ?? ''}`} animate={animate} transition={transition} style={{ transformOrigin: '50% 90%' }}>
      <Mascot
        character={c.mascot}
        size={size}
        label={`${c.name}, ${c.species.toLowerCase()}`}
        reaction={face.reaction}
        look={face.look}
        interactive={interactive}
        zoom={1.25}
      />
    </motion.span>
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
      <CastCharacter id={id} mood={mood} size={size} className="shrink-0" interactive />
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
