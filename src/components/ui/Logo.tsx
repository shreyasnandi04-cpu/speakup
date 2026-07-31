/**
 * The SpeakUp mark: a speech bubble containing a four-tier stepped tower.
 *
 * The bubble is the speaking, the ziggurat is the climb — the two halves of
 * the product in one shape. Nothing in it is thinner than a bar, which is why
 * the floors stay countable down to 16px.
 *
 * Colours come from `--primary` / `--on-primary` rather than the surface
 * tokens: those two are the only pair guaranteed to hold their contrast in
 * both themes, so the mark never has to be restyled per theme.
 */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="SpeakUp"
    >
      <path
        d="M20 6h60a16 16 0 0 1 16 16v42a16 16 0 0 1-16 16H43L23 96a2 2 0 0 1-3.2-2.1L24 80h-4A16 16 0 0 1 4 64V22A16 16 0 0 1 20 6Z"
        fill="rgb(var(--primary))"
      />
      <g fill="rgb(var(--on-primary))">
        <rect x="27" y="58" width="46" height="9" rx="3.2" />
        <rect x="32" y="45" width="36" height="9" rx="3.2" />
        <rect x="37" y="32" width="26" height="9" rx="3.2" />
        <rect x="42" y="19" width="16" height="9" rx="3.2" />
      </g>
    </svg>
  );
}
