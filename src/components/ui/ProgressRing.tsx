import { motion, useReducedMotion } from 'framer-motion';
import { duration, ease } from '../../design/motion';

/**
 * Circular mastery indicator. The ring animates its stroke offset (transform-safe,
 * no reflow) and never conveys state by color alone — the numeric value is always
 * rendered alongside it (color-not-only).
 */
export function ProgressRing({
  value,
  size = 64,
  stroke = 6,
  label,
  tone = 'primary',
}: {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  tone?: 'primary' | 'mastery' | 'warn';
}) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const toneClass =
    tone === 'mastery' ? 'text-mastery' : tone === 'warn' ? 'text-warn' : 'text-primary';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ? `${label}: ` : ''}${Math.round(clamped * 100)} percent`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-line"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={`${toneClass} stroke-current`}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped) }}
          transition={
            reduced ? { duration: 0 } : { duration: duration.deliberate, ease: ease.out }
          }
        />
      </svg>
      <span className="tnum absolute text-label font-semibold">
        {Math.round(clamped * 100)}
      </span>
    </div>
  );
}
