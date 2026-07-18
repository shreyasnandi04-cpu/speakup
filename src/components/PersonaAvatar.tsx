import { motion, useReducedMotion } from 'framer-motion';
import type { Persona } from '../engine/content';

/**
 * Stand-in for a persona's video feed. Deliberately abstract rather than a
 * photoreal face: an orb keyed to the persona's accent hue that reacts to
 * speech. No synthetic likeness of a person who does not exist.
 */
export function PersonaAvatar({
  persona,
  speaking,
  size = 168,
}: {
  persona: Persona;
  speaking: boolean;
  size?: number;
}) {
  const reduced = useReducedMotion();
  const hue = persona.accentHue;

  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${persona.name}, ${persona.region}${speaking ? ', speaking' : ''}`}
    >
      {/* Concentric rings pulse only while the persona is actually speaking, so
          motion carries meaning rather than running constantly. */}
      {speaking &&
        !reduced &&
        [0, 0.45, 0.9].map((delay) => (
          <motion.span
            key={delay}
            className="absolute rounded-full border"
            style={{
              width: size * 0.78,
              height: size * 0.78,
              borderColor: `hsl(${hue} 80% 68% / 0.5)`,
            }}
            animate={{ scale: [1, 1.32], opacity: [0.55, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay }}
          />
        ))}

      <motion.div
        className="relative grid place-items-center rounded-full"
        style={{
          width: size * 0.78,
          height: size * 0.78,
          background: `radial-gradient(circle at 32% 28%, hsl(${hue} 85% 72%), hsl(${hue + 28} 65% 42%))`,
        }}
        animate={
          reduced
            ? undefined
            : speaking
              ? { scale: [1, 1.045, 0.99, 1.03, 1] }
              : { scale: [1, 1.015, 1] }
        }
        transition={
          speaking
            ? { duration: 0.85, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <span
          className="font-display font-bold text-white/95"
          style={{ fontSize: size * 0.24 }}
        >
          {persona.name.slice(0, 1)}
        </span>
      </motion.div>

      {speaking && (
        <span className="absolute bottom-1 rounded-pill bg-overlay/70 px-2.5 py-1 text-micro font-medium text-white backdrop-blur-sm">
          Speaking
        </span>
      )}
    </div>
  );
}
