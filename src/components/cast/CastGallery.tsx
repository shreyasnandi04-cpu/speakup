import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { Card, CardHeader } from '../ui/Card';
import { CastCharacter } from './Cast';
import { CAST, CAST_ORDER, type CastId, type Mood } from './castData';

const MOOD_CYCLE: Mood[] = ['cheer', 'talk', 'think', 'idle'];

/** "Your crew" on the profile: meet the cast and what each one does. Tap to make them react. */
export function CastGallery() {
  const reduced = useReducedMotion();
  const [moods, setMoods] = useState<Partial<Record<CastId, number>>>({});

  return (
    <Card>
      <CardHeader title="Your crew" subtitle="The characters you'll meet on the climb. Tap one to say hi." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {CAST_ORDER.map((id, i) => {
          const c = CAST[id];
          const step = moods[id];
          const mood: Mood = step === undefined ? 'idle' : MOOD_CYCLE[step % MOOD_CYCLE.length];
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => setMoods((m) => ({ ...m, [id]: (m[id] ?? -1) + 1 }))}
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduced ? 0 : i * 0.06 }}
              whileHover={reduced ? undefined : { y: -4 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              className="flex cursor-pointer flex-col items-center rounded-card bg-elevated/70 px-3 pb-3.5 pt-2 text-center hairline transition-colors hover:bg-elevated"
              aria-label={`${c.name}, ${c.role}. Tap to make ${c.name} react.`}
            >
              <CastCharacter id={id} mood={mood} size={84} />
              <p className={`mt-1 text-label font-bold ${c.tone}`}>{c.name}</p>
              <p className="text-micro font-medium text-fg">{c.role}</p>
              <p className="mt-1 text-micro leading-snug text-fg-subtle">{c.bio}</p>
            </motion.button>
          );
        })}
      </div>
    </Card>
  );
}
