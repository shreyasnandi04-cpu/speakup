import { motion } from 'framer-motion';
import type { HTMLAttributes, ReactNode } from 'react';
import { riseIn } from '../../design/motion';
import { cn } from '../../lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  /** Opt into the shared rise-in entrance (used inside staggered lists). */
  animate?: boolean;
  padded?: boolean;
};

export function Card({ children, className, animate = false, padded = true, ...rest }: Props) {
  const classes = cn(
    // No shadow-* utility here: glass-panel carries its own depth plus the lit
    // top edge in one box-shadow, and a utility would replace both.
    'rounded-panel glass-panel hover:border-primary/40 transition-colors duration-300',
    padded && 'p-5',
    className,
  );

  if (!animate) {
    return (
      <div className={classes} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <motion.div variants={riseIn} className={classes}>
      {children}
    </motion.div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-title">{title}</h3>
        {subtitle && <p className="mt-1 text-label text-fg-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
