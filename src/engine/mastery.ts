/**
 * Adaptive mastery engine — the core differentiator.
 *
 * Two models cooperate:
 *   1. Bayesian Knowledge Tracing gives a live P(known) per skill, updated after
 *      every attempt rather than a right/wrong tally.
 *   2. An FSRS-style scheduler turns that belief plus recall difficulty into a
 *      memory-stability estimate and a next-due date.
 *
 * Nothing here touches React or the DOM — it is pure so it can be reasoned about
 * and tested directly.
 */

export type Grade = 'again' | 'hard' | 'good' | 'easy';

export type SkillState = {
  skillId: string;
  /** BKT posterior: probability the learner knows this skill. */
  pKnown: number;
  /** FSRS memory stability, in days. */
  stability: number;
  /** Item difficulty, 1 (trivial) .. 10 (brutal). */
  difficulty: number;
  reps: number;
  lapses: number;
  /** epoch ms */
  due: number;
  lastSeen: number | null;
  /** Rolling mean response latency in ms — feeds confidence-aware pacing. */
  avgLatencyMs: number;
};

/** BKT parameters. Tuned per skill kind: motor/pronunciation skills slip more. */
export type BktParams = {
  /** P(learn on this attempt) */
  transit: number;
  /** P(wrong | knows) */
  slip: number;
  /** P(right | doesn't know) */
  guess: number;
};

export const DEFAULT_BKT: BktParams = { transit: 0.16, slip: 0.1, guess: 0.22 };

/** Multiple-choice guessing is easier, so raise the guess floor for those. */
export const CHOICE_BKT: BktParams = { transit: 0.14, slip: 0.09, guess: 0.3 };

/** Speaking is noisy: recognition errors look like slips. */
export const SPEECH_BKT: BktParams = { transit: 0.18, slip: 0.2, guess: 0.12 };

const DAY_MS = 86_400_000;

export function createSkillState(skillId: string, priorKnown = 0.12): SkillState {
  return {
    skillId,
    pKnown: priorKnown,
    stability: 0.6,
    difficulty: 5.2,
    reps: 0,
    lapses: 0,
    due: Date.now(),
    lastSeen: null,
    avgLatencyMs: 0,
  };
}

/**
 * BKT posterior update. First conditions the prior on the observation, then
 * applies the learning transition.
 */
export function bktUpdate(pKnown: number, correct: boolean, p: BktParams = DEFAULT_BKT): number {
  const prior = clamp(pKnown, 0.001, 0.999);

  const posterior = correct
    ? (prior * (1 - p.slip)) / (prior * (1 - p.slip) + (1 - prior) * p.guess)
    : (prior * p.slip) / (prior * p.slip + (1 - prior) * (1 - p.guess));

  // Learning can happen even on a miss — that is the point of practice.
  return clamp(posterior + (1 - posterior) * p.transit, 0.001, 0.999);
}

/**
 * Derives a grade from correctness plus how long the learner took, relative to
 * the time budget for that item. Hesitation is real signal: a correct answer
 * that took three times as long is not the same as an instant one.
 */
export function inferGrade(correct: boolean, latencyMs: number, budgetMs = 6000): Grade {
  if (!correct) return 'again';
  const ratio = latencyMs / budgetMs;
  if (ratio <= 0.4) return 'easy';
  if (ratio <= 1.0) return 'good';
  return 'hard';
}

const GRADE_STABILITY_FACTOR: Record<Grade, number> = {
  again: 0,
  hard: 1.2,
  good: 2.1,
  easy: 3.4,
};

const GRADE_DIFFICULTY_DELTA: Record<Grade, number> = {
  again: 0.9,
  hard: 0.35,
  good: -0.1,
  easy: -0.5,
};

/**
 * FSRS-style update. Stability grows multiplicatively on recall, scaled down by
 * item difficulty and by how overdue the review already was; a lapse collapses
 * stability rather than resetting it to zero, so relearning is faster than
 * first learning.
 */
export function scheduleNext(state: SkillState, grade: Grade, now = Date.now()): SkillState {
  const difficulty = clamp(state.difficulty + GRADE_DIFFICULTY_DELTA[grade], 1, 10);
  const difficultyDamp = 1 - (difficulty - 1) / 18; // 1.0 (easy) .. ~0.5 (hard)

  let stability: number;
  let lapses = state.lapses;

  if (grade === 'again') {
    lapses += 1;
    // A lapse must bring the item back *soon*, not merely sooner. Scaling alone
    // leaves a well-established item 10+ days out after a failure, which is bad
    // pedagogy — so the post-lapse interval is also capped outright, tightening
    // further each time the same item is missed.
    const cap = Math.max(0.25, 1.5 / lapses);
    stability = clamp(Math.min(state.stability * 0.3, cap), 0.2, 365);
  } else {
    const elapsedDays = state.lastSeen ? (now - state.lastSeen) / DAY_MS : 0;
    // Reviewing later than scheduled is worth more than cramming (spacing effect).
    const spacingBonus = state.stability > 0 ? clamp(elapsedDays / state.stability, 0.6, 1.6) : 1;
    const growth = 1 + (GRADE_STABILITY_FACTOR[grade] - 1) * difficultyDamp * spacingBonus;
    stability = clamp(state.stability * growth, 0.3, 365);
  }

  return {
    ...state,
    difficulty,
    stability,
    lapses,
    reps: state.reps + 1,
    lastSeen: now,
    due: now + stability * DAY_MS,
  };
}

/**
 * Applies one attempt: BKT belief update, latency-aware grading, and rescheduling.
 */
export function recordAttempt(
  state: SkillState,
  opts: { correct: boolean; latencyMs: number; budgetMs?: number; params?: BktParams; now?: number },
): SkillState {
  const { correct, latencyMs, budgetMs = 6000, params = DEFAULT_BKT, now = Date.now() } = opts;

  const grade = inferGrade(correct, latencyMs, budgetMs);
  const scheduled = scheduleNext(state, grade, now);

  return {
    ...scheduled,
    pKnown: bktUpdate(state.pKnown, correct, params),
    avgLatencyMs:
      state.avgLatencyMs === 0 ? latencyMs : state.avgLatencyMs * 0.7 + latencyMs * 0.3,
  };
}

/**
 * Current probability of recall, decaying from the last review by stability.
 * This is what makes the review queue "live" — it changes with wall-clock time,
 * not just with attempts.
 */
export function retrievability(state: SkillState, now = Date.now()): number {
  if (!state.lastSeen) return 0;
  const elapsedDays = (now - state.lastSeen) / DAY_MS;
  return Math.exp(-elapsedDays / Math.max(state.stability, 0.1));
}

/** Effective mastery blends "do they know it" with "can they still recall it". */
export function masteryOf(state: SkillState, now = Date.now()): number {
  if (state.reps === 0) return state.pKnown * 0.5;
  const r = retrievability(state, now);
  return clamp(state.pKnown * (0.55 + 0.45 * r), 0, 1);
}

export function isDue(state: SkillState, now = Date.now()): boolean {
  return state.reps > 0 && now >= state.due;
}

/**
 * Item selection. This is what replaces the fixed skill tree: it interleaves
 * overdue reviews with new material, weighted so a session never becomes all
 * review (demoralizing) or all new (nothing sticks).
 */
export function selectNext(
  states: SkillState[],
  opts: { count: number; now?: number; newRatio?: number },
): SkillState[] {
  const { count, now = Date.now(), newRatio = 0.35 } = opts;

  const due = states
    .filter((s) => isDue(s, now))
    // Most-forgotten first — largest expected information gain.
    .sort((a, b) => retrievability(a, now) - retrievability(b, now));

  const fresh = states
    .filter((s) => s.reps === 0)
    .sort((a, b) => b.pKnown - a.pKnown);

  // Skills seen but not yet due, weakest first — the "shaky" middle.
  const shaky = states
    .filter((s) => s.reps > 0 && !isDue(s, now))
    .sort((a, b) => masteryOf(a, now) - masteryOf(b, now));

  const newTarget = Math.round(count * newRatio);
  const picked: SkillState[] = [
    ...due.slice(0, count - newTarget),
    ...fresh.slice(0, newTarget),
  ];

  // Backfill from whichever pool still has material.
  for (const pool of [due, fresh, shaky]) {
    for (const s of pool) {
      if (picked.length >= count) break;
      if (!picked.some((p) => p.skillId === s.skillId)) picked.push(s);
    }
  }

  return picked.slice(0, count);
}

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

/**
 * Continuous CEFR estimate. Rather than a one-time placement test, this is
 * recomputed from the live mastery distribution: a level is "held" when enough
 * of its skills are above threshold, and partial credit carries into the next.
 */
export function estimateCefr(
  states: SkillState[],
  levelOf: (skillId: string) => CefrLevel,
  now = Date.now(),
): { level: CefrLevel; progressToNext: number; perLevel: Record<CefrLevel, number> } {
  const perLevel = Object.fromEntries(CEFR_LEVELS.map((l) => [l, 0])) as Record<CefrLevel, number>;
  const counts = Object.fromEntries(CEFR_LEVELS.map((l) => [l, 0])) as Record<CefrLevel, number>;

  for (const s of states) {
    const lvl = levelOf(s.skillId);
    perLevel[lvl] += masteryOf(s, now);
    counts[lvl] += 1;
  }
  for (const lvl of CEFR_LEVELS) {
    perLevel[lvl] = counts[lvl] > 0 ? perLevel[lvl] / counts[lvl] : 0;
  }

  const HOLD = 0.75;
  let level: CefrLevel = 'A1';
  let progressToNext = perLevel.A1 / HOLD;

  for (let i = 0; i < CEFR_LEVELS.length; i++) {
    const lvl = CEFR_LEVELS[i];
    if (perLevel[lvl] >= HOLD) {
      level = CEFR_LEVELS[Math.min(i + 1, CEFR_LEVELS.length - 1)];
      progressToNext = perLevel[CEFR_LEVELS[Math.min(i + 1, CEFR_LEVELS.length - 1)]] / HOLD;
    } else break;
  }

  return { level, progressToNext: clamp(progressToNext, 0, 1), perLevel };
}

/**
 * Confidence-aware pacing. Behavioral signals only — latency, retries, streak of
 * misses. No camera, no biometrics; that restraint is a product position, not an
 * oversight.
 */
export function pacingSignal(recent: Array<{ correct: boolean; latencyMs: number }>): {
  state: 'flowing' | 'steady' | 'struggling';
  suggestion: string;
} {
  if (recent.length < 3) return { state: 'steady', suggestion: '' };

  const window = recent.slice(-6);
  const accuracy = window.filter((r) => r.correct).length / window.length;
  const avgLatency = window.reduce((a, r) => a + r.latencyMs, 0) / window.length;
  const consecutiveMisses = countTrailingMisses(window);

  if (accuracy < 0.5 || consecutiveMisses >= 3) {
    return {
      state: 'struggling',
      suggestion: 'Easing off — the next few are ones you have already got down.',
    };
  }
  if (accuracy > 0.85 && avgLatency < 3200) {
    return { state: 'flowing', suggestion: 'You are flying. Stepping the difficulty up.' };
  }
  return { state: 'steady', suggestion: '' };
}

function countTrailingMisses(rows: Array<{ correct: boolean }>): number {
  let n = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].correct) break;
    n++;
  }
  return n;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
