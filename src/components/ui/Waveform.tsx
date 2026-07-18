import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { duration, ease } from '../../design/motion';

/**
 * Live input meter. Driven by a real AnalyserNode when the mic is open; falls
 * back to a flat resting line when it is not. Drawn on canvas so a 60fps meter
 * never touches React's render path (main-thread-budget).
 */
export function LiveWaveform({
  analyser,
  active,
  height = 72,
  tone = 'primary',
}: {
  analyser: AnalyserNode | null;
  active: boolean;
  height?: number;
  tone?: 'primary' | 'mastery';
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bars = 48;
    const smoothed = new Array<number>(bars).fill(0.04);
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (analyser && data && active) {
        analyser.getByteFrequencyData(data as Uint8Array<ArrayBuffer>);
      }

      const style = getComputedStyle(canvas);
      const color = style.getPropertyValue(tone === 'mastery' ? '--mastery' : '--primary').trim();
      const barW = w / bars;

      for (let i = 0; i < bars; i++) {
        let target = 0.04;
        if (analyser && data && active) {
          // Sample the lower 2/3 of the spectrum — that is where speech lives.
          const idx = Math.floor((i / bars) * data.length * 0.66);
          target = Math.max(0.04, data[idx] / 255);
        }
        // Exponential smoothing keeps the meter from strobing frame to frame.
        smoothed[i] += (target - smoothed[i]) * 0.28;

        const barH = Math.max(3, smoothed[i] * h * 0.92);
        const x = i * barW + barW * 0.22;
        const y = (h - barH) / 2;
        const bw = barW * 0.56;

        ctx.fillStyle = `rgb(${color} / ${0.35 + smoothed[i] * 0.65})`;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, barH, bw / 2);
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    if (reduced && !active) {
      draw();
      cancelAnimationFrame(rafRef.current);
    } else {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => cancelAnimationFrame(rafRef.current);
  }, [analyser, active, tone, reduced]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height }}
      className="w-full"
      role="img"
      aria-label={active ? 'Microphone input level' : 'Microphone idle'}
    />
  );
}

export type PhonemeScore = {
  symbol: string;
  /** 0..1 */
  score: number;
  tip?: string;
};

/**
 * Post-utterance phoneme breakdown. Each segment is sized by its share of the
 * utterance and colored by score, but score is also printed as a number and the
 * weak ones carry an explicit label — color is never the only channel.
 */
export function PhonemeTrack({
  phonemes,
  onSelect,
  selected,
}: {
  phonemes: PhonemeScore[];
  onSelect?: (index: number) => void;
  selected?: number | null;
}) {
  const reduced = useReducedMotion();

  return (
    <div className="flex w-full items-end gap-1" role="list" aria-label="Pronunciation by sound">
      {phonemes.map((p, i) => {
        const weak = p.score < 0.6;
        const mid = p.score >= 0.6 && p.score < 0.82;
        const toneClass = weak ? 'bg-danger' : mid ? 'bg-warn' : 'bg-mastery';
        const isSelected = selected === i;

        return (
          <button
            key={`${p.symbol}-${i}`}
            role="listitem"
            onClick={() => onSelect?.(i)}
            aria-label={`Sound ${p.symbol}, score ${Math.round(p.score * 100)} percent${
              weak ? ', needs work' : ''
            }`}
            className={`group flex min-h-[44px] flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 rounded-lg px-0.5 py-1 transition-colors ${
              isSelected ? 'bg-elevated' : 'hover:bg-elevated/60'
            }`}
          >
            <span className="tnum text-micro text-fg-subtle">{Math.round(p.score * 100)}</span>
            <motion.span
              className={`w-full rounded-sm ${toneClass}`}
              initial={{ height: 4, opacity: 0.4 }}
              animate={{ height: 8 + p.score * 44, opacity: 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: duration.slow, ease: ease.out, delay: i * 0.03 }
              }
            />
            <span
              className={`font-mono text-micro ${weak ? 'text-danger' : 'text-fg-muted'}`}
            >
              {p.symbol}
            </span>
          </button>
        );
      })}
    </div>
  );
}
