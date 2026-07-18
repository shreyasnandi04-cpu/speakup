/** Minimal class combiner — later Tailwind classes win by source order, so callers
 *  pass overrides last. Avoids pulling clsx/tailwind-merge for this app's size. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
