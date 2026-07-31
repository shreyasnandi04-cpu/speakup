import { motion, useReducedMotion } from 'framer-motion';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { spring } from '../../design/motion';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  // sheen: a gold highlight sweeps across on hover — see .sheen in index.css.
  primary: 'sheen bg-primary text-on-primary hover:bg-primary-hover shadow-e1',
  secondary: 'bg-elevated text-fg hairline hover:border-line-strong',
  ghost: 'bg-transparent text-fg-muted hover:text-fg hover:bg-elevated',
  danger: 'bg-danger/15 text-danger hairline border-danger/35 hover:bg-danger/25',
};

// Every size clears the 44px minimum touch target (touch-target-size).
const sizes: Record<Size, string> = {
  sm: 'min-h-[44px] px-3.5 text-label gap-1.5',
  md: 'min-h-[48px] px-5 text-body gap-2',
  lg: 'min-h-[56px] px-7 text-lead gap-2.5',
};

/** Framer Motion redefines the drag/animation handlers, so drop React's versions. */
type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration'
>;

type Props = NativeButtonProps & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  block = false,
  className,
  children,
  disabled,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      // Transform-only press feedback, so pressing never shifts layout.
      whileHover={isDisabled || reduced ? undefined : { scale: 1.015 }}
      whileTap={isDisabled || reduced ? undefined : { scale: 0.975 }}
      transition={spring.crisp}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-pill font-medium',
        'transition-colors duration-200 ease-enter cursor-pointer select-none',
        'disabled:cursor-not-allowed disabled:opacity-40',
        // touch-action removes the 300ms mobile tap delay.
        '[touch-action:manipulation]',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        icon
      )}
      {children}
    </motion.button>
  );
}
