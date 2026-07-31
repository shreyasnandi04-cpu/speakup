/**
 * The Fog — difficulty as altitude, not as a settings toggle.
 *
 * The most-cited learner complaint is that real conversation moves too fast.
 * Rather than a "difficulty: hard" switch nobody flips, the tower itself gets
 * harder as you climb: speech speeds up, subtitles fade, hints stop.
 *
 * Pure and derived — nothing to persist, nothing to keep in sync.
 */
export type Fog = {
  /** Speech-synthesis rate for the AI character. */
  rate: number;
  /** Caption opacity, 1 → 0. Subtitles literally fade as you climb. */
  captions: number;
  /** Hints are gone in the upper half. */
  hints: boolean;
};

export function fogAt(level: number, height: number): Fog {
  // t: 0 at the ground floor, 1 at the top, regardless of tower height.
  const t = height > 1 ? Math.min(1, Math.max(0, (level - 1) / (height - 1))) : 0;
  return {
    rate: 0.85 + t * 0.35,
    captions: 1 - t,
    hints: t < 0.5,
  };
}

/** One-line label so the UI never has to interpret the numbers itself. */
export function fogLabel(fog: Fog): string {
  if (fog.captions > 0.66) return 'Clear';
  if (fog.captions > 0.33) return 'Hazy';
  return 'Thick fog';
}
