import { gooeyToast } from 'goey-toast';
import type { ReactNode } from 'react';

/*
  One place for app notifications (goey-toast). Screens call notify.* rather
  than gooeyToast directly, so every toast shares the same timing and feel,
  and swapping the library later touches one file.

  Use toasts for things that happened (saved, joined, bought, went live) —
  not for per-answer feedback, which has its own floating XP animation.
*/
type Action = { label: string; onClick: () => void; successLabel?: string };
type Opts = { description?: ReactNode; action?: Action; duration?: number; id?: string };

const base = { preset: 'smooth' as const, showTimestamp: false };

export const notify = {
  success: (title: string, o: Opts = {}) => gooeyToast.success(title, { ...base, ...o }),
  error: (title: string, o: Opts = {}) => gooeyToast.error(title, { ...base, duration: 6000, ...o }),
  info: (title: string, o: Opts = {}) => gooeyToast.info(title, { ...base, ...o }),
  warning: (title: string, o: Opts = {}) => gooeyToast.warning(title, { ...base, ...o }),
};
