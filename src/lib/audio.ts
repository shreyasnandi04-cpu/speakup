/**
 * Short synthesized UI sounds (Web Audio, no files): dings, bonks, fanfares.
 *
 * On by default, Duolingo-style; one switch in Settings turns them off. The
 * choice is a per-device convenience kept in localStorage.
 */

const KEY = 'speakup.sfx';

let userHasInteracted = false;
if (typeof window !== 'undefined') {
  const mark = () => {
    userHasInteracted = true;
  };
  window.addEventListener('pointerdown', mark, { once: true, capture: true });
  window.addEventListener('keydown', mark, { once: true, capture: true });
}
let enabled = true;
try {
  enabled = localStorage.getItem(KEY) !== '0';
} catch {
  /* storage unavailable: stay silent */
}

let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  // Never create audio before the user has interacted (browser autoplay rules).
  if (!enabled || !userHasInteracted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, len: number, type: OscillatorType = 'sine', gain = 0.08) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + len + 0.02);
}

export function soundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (value) playClick();
}

/** Bright two-note "ding". */
export function playSuccess(): void {
  tone(880, 0, 0.12, 'triangle');
  tone(1318.5, 0.08, 0.22, 'triangle');
}

/** Low soft "bonk". */
export function playFailure(): void {
  tone(220, 0, 0.18, 'square', 0.04);
  tone(165, 0.1, 0.24, 'square', 0.035);
}

/** Rising arpeggio for streaks, goals and level-ups. */
export function playLevelUp(): void {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.07));
}

export function playClick(): void {
  tone(1200, 0, 0.05, 'sine', 0.04);
}
