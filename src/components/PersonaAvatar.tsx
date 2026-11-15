import { motion, useReducedMotion } from 'framer-motion';
import type { Persona } from '../engine/content';
import { cn } from '../lib/cn';

export type PersonaExpression = 'idle' | 'speaking' | 'listening' | 'thinking' | 'success';

const TONES = [
  {
    aura: 'bg-primary/20',
    face: 'from-primary/45 via-elevated to-surface',
    rim: 'border-primary/45',
    feature: 'bg-primary',
    glow: 'shadow-glow',
    badge: 'bg-primary/15 text-primary border-primary/30',
  },
  {
    aura: 'bg-info/20',
    face: 'from-info/40 via-elevated to-surface',
    rim: 'border-info/45',
    feature: 'bg-info',
    glow: 'shadow-e2',
    badge: 'bg-info/15 text-info border-info/30',
  },
  {
    aura: 'bg-mastery/20',
    face: 'from-mastery/40 via-elevated to-surface',
    rim: 'border-mastery/45',
    feature: 'bg-mastery',
    glow: 'shadow-e2',
    badge: 'bg-mastery/15 text-mastery border-mastery/30',
  },
  {
    aura: 'bg-warn/20',
    face: 'from-warn/40 via-elevated to-surface',
    rim: 'border-warn/45',
    feature: 'bg-warn',
    glow: 'shadow-e2',
    badge: 'bg-warn/15 text-warn border-warn/30',
  },
  {
    aura: 'bg-danger/20',
    face: 'from-danger/35 via-elevated to-surface',
    rim: 'border-danger/40',
    feature: 'bg-danger',
    glow: 'shadow-e2',
    badge: 'bg-danger/15 text-danger border-danger/30',
  },
];

const EXPRESSION_LABEL: Record<PersonaExpression, string> = {
  idle: 'ready',
  speaking: 'speaking',
  listening: 'listening',
  thinking: 'thinking',
  success: 'complete',
};

/**
 * Stand-in for a persona's video feed. It is an abstract AI face rather than a
 * synthetic likeness, but it still carries conversation state: listening,
 * thinking, speaking, and success each read differently at a glance.
 */
export function PersonaAvatar({
  persona,
  speaking = false,
  expression,
  size = 168,
}: {
  persona: Persona;
  speaking?: boolean;
  expression?: PersonaExpression;
  size?: number;
}) {
  const reduced = useReducedMotion();
  const activeExpression = expression ?? (speaking ? 'speaking' : 'idle');
  const tone = TONES[Math.abs(Math.round(persona.accentHue / 72)) % TONES.length];
  const compact = size < 92;
  const isSpeaking = activeExpression === 'speaking';
  const isListening = activeExpression === 'listening';
  const isThinking = activeExpression === 'thinking';
  const isSuccess = activeExpression === 'success';

  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${persona.name}, ${persona.region}, ${EXPRESSION_LABEL[activeExpression]}`}
    >
      {(isSpeaking || isListening) &&
        !reduced &&
        [0, 0.45, 0.9].map((delay) => (
          <motion.span
            key={delay}
            className={cn('absolute rounded-full border', tone.rim)}
            style={{
              width: size * 0.78,
              height: size * 0.78,
            }}
            animate={{
              scale: isListening ? [1, 1.18] : [1, 1.32],
              opacity: isListening ? [0.35, 0] : [0.55, 0],
            }}
            transition={{ duration: isListening ? 1.25 : 1.8, repeat: Infinity, ease: 'easeOut', delay }}
          />
        ))}

      <motion.div
        className={cn(
          'relative grid place-items-center overflow-hidden rounded-full border bg-gradient-to-b',
          tone.face,
          tone.rim,
          tone.glow,
        )}
        style={{
          width: size * 0.78,
          height: size * 0.78,
        }}
        animate={
          reduced
            ? undefined
            : isSpeaking
              ? { scale: [1, 1.045, 0.99, 1.03, 1] }
              : isListening
                ? { scale: [1, 1.02, 1], rotate: [0, -1, 1, 0] }
                : isThinking
                  ? { y: [0, 2, 0], rotate: [0, -1.5, 1.5, 0] }
                  : isSuccess
                    ? { scale: [1, 1.08, 0.98, 1.03, 1], y: [0, -5, 0] }
              : { scale: [1, 1.015, 1] }
        }
        transition={
          isSpeaking
            ? { duration: 0.85, repeat: Infinity, ease: 'easeInOut' }
            : isListening
              ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
              : isThinking
                ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
                : isSuccess
                  ? { duration: 0.9, repeat: Infinity, ease: 'easeOut' }
            : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <span className={cn('absolute inset-3 rounded-full', tone.aura)} />
        <span className="absolute left-[18%] top-[16%] h-[24%] w-[28%] rounded-full bg-elevated/70 blur-sm" />

        {isThinking && !compact && (
          <div className="absolute top-[13%] flex gap-1">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className={cn('h-1.5 w-1.5 rounded-full', tone.feature)}
                animate={reduced ? undefined : { y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                transition={{ duration: 0.75, repeat: Infinity, delay: dot * 0.14, ease: 'easeInOut' }}
              />
            ))}
          </div>
        )}

        <span
          className={cn(
            'absolute top-[36%] block h-[8%] w-[12%] rounded-full',
            isSuccess ? 'h-[5%] rounded-b-full bg-transparent ring-2 ring-fg' : 'bg-fg',
          )}
          style={{
            left: compact ? '31%' : '29%',
            transform: isThinking ? 'translateY(-2px) rotate(-8deg)' : undefined,
          }}
        />
        <span
          className={cn(
            'absolute top-[36%] block h-[8%] w-[12%] rounded-full',
            isSuccess ? 'h-[5%] rounded-b-full bg-transparent ring-2 ring-fg' : 'bg-fg',
          )}
          style={{
            right: compact ? '31%' : '29%',
            transform: isListening ? 'scaleY(1.25)' : isThinking ? 'translateY(2px) rotate(8deg)' : undefined,
          }}
        />

        {isSpeaking ? (
          <div className="absolute bottom-[24%] flex h-[18%] items-end gap-1">
            {[0, 1, 2].map((bar) => (
              <motion.span
                key={bar}
                className={cn('w-1.5 rounded-full', tone.feature)}
                animate={reduced ? undefined : { height: ['35%', '100%', '48%'] }}
                transition={{ duration: 0.42, repeat: Infinity, delay: bar * 0.08, ease: 'easeInOut' }}
              />
            ))}
          </div>
        ) : (
          <span
            className={cn(
              'absolute bottom-[27%] block rounded-full',
              isSuccess ? 'h-[13%] w-[28%] rounded-t-none border-b-4 border-fg bg-transparent' : 'h-[4%] w-[18%] bg-fg',
            )}
            style={{
              transform: isListening ? 'rotate(4deg)' : isThinking ? 'rotate(-6deg)' : undefined,
            }}
          />
        )}

        <span
          className="relative z-10 font-display font-bold text-fg/80 opacity-25"
          style={{ fontSize: size * 0.23 }}
        >
          {compact ? '' : persona.name.slice(0, 1)}
        </span>
      </motion.div>

      {(isSpeaking || isListening || isThinking || isSuccess) && (
        <span
          className={cn(
            'absolute bottom-1 rounded-pill border px-2.5 py-1 text-micro font-medium backdrop-blur-sm',
            tone.badge,
            compact && 'sr-only',
          )}
        >
          {EXPRESSION_LABEL[activeExpression]}
        </span>
      )}
    </div>
  );
}
