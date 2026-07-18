import type { Transition, Variants } from 'framer-motion';

/**
 * Motion tokens. Every animation in SpeakUp draws its duration and easing from
 * here so the whole product shares one rhythm (motion-consistency).
 *
 * Rules encoded below:
 *  - micro-interactions 150-300ms, transitions <=400ms
 *  - ease-out entering, ease-in exiting
 *  - exits run ~65% of enter duration so dismissal feels responsive
 *  - springs for anything the user physically drives
 */
export const duration = {
  instant: 0.1,
  fast: 0.16,
  base: 0.24,
  slow: 0.36,
  deliberate: 0.48,
} as const;

export const ease = {
  /** Decelerate — things arriving. */
  out: [0.16, 1, 0.3, 1],
  /** Accelerate — things leaving. */
  in: [0.4, 0, 1, 1],
  /** Symmetric — things moving between two states in place. */
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const spring = {
  /** Default for physical/among-elements movement. */
  soft: { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 },
  /** Snappier — press feedback, toggles. */
  crisp: { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 },
  /** Celebratory — score reveals, mastery level-ups. */
  bouncy: { type: 'spring', stiffness: 340, damping: 18, mass: 0.8 },
} as const satisfies Record<string, Transition>;

export const enterT: Transition = { duration: duration.base, ease: ease.out };
export const exitT: Transition = { duration: duration.fast, ease: ease.in };

/** Stagger children 30-50ms; caps total so long lists don't crawl. */
export const staggerParent = (childCount = 6): Variants => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: Math.max(0.02, Math.min(0.05, 0.3 / Math.max(childCount, 1))),
      delayChildren: 0.04,
    },
  },
  exit: { transition: { staggerChildren: 0.015, staggerDirection: -1 } },
});

/** Enter from below = arriving from deeper in the hierarchy (hierarchy-motion). */
export const riseIn: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: enterT },
  exit: { opacity: 0, y: -6, transition: exitT },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: enterT },
  exit: { opacity: 0, transition: exitT },
};

/** Modals/sheets scale up from their trigger's plane (modal-motion). */
export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  show: { opacity: 1, scale: 1, y: 0, transition: spring.soft },
  exit: { opacity: 0, scale: 0.98, y: 4, transition: exitT },
};

/**
 * Route and step transitions are written as explicit initial/animate/exit
 * objects at their call sites rather than as variants. A variant *label* on an
 * AnimatePresence child propagates down into nested variant trees (the
 * per-screen staggers); under mode="wait" any descendant that never resolves
 * its exit deadlocks the transition and freezes the outgoing screen on screen.
 * Explicit objects do not propagate, so the deadlock cannot happen.
 */

/** Press feedback that never changes layout bounds — transform only. */
export const pressable = {
  whileHover: { scale: 1.015 },
  whileTap: { scale: 0.975 },
  transition: spring.crisp,
} as const;

/**
 * Correct/incorrect answer feedback. Shake is horizontal-only and short so it
 * reads as "no" without being punishing.
 */
export const answerFeedback: Variants = {
  idle: { x: 0, scale: 1 },
  correct: { scale: [1, 1.04, 1], transition: { duration: duration.slow, ease: ease.out } },
  wrong: { x: [0, -7, 6, -4, 0], transition: { duration: duration.slow, ease: ease.inOut } },
};

/**
 * Reduced-motion fallback: keep the state change legible via opacity, drop all
 * travel and scale. Spread over a variant set to neutralize it.
 */
export const staticVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.01 } },
  exit: { opacity: 0, transition: { duration: 0.01 } },
  idle: {},
  correct: {},
  wrong: {},
};
