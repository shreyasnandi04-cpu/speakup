export const SESSION_END = 'speakup:session-end';

/**
 * Call when a lesson, game, exam or conversation reaches its results screen.
 * The celebration layer holds big overlays (streak, daily goal) until then so
 * they never interrupt a question mid-answer.
 */
export function announceSessionEnd() {
  window.dispatchEvent(new Event(SESSION_END));
}
