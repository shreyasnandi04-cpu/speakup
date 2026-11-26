/*
  Loaders from svg-spinners by Utkarsh Verma — https://github.com/n3r4zzurr0/svg-spinners
  (also listed at magecdn.com/tools/svg-loaders). MIT License, Copyright (c)
  Utkarsh Verma. The CSS-animated variants, so prefers-reduced-motion can slow
  them (see .su-spin / .su-fade in index.css). Drawn in currentColor, so they
  take the theme's colour from whatever text colour they sit in.
*/

/** "180-ring-with-bg": a faint track with an arc sweeping round it. For buttons and small inline waits. */
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z" opacity=".25" />
      <path
        className="su-spin"
        d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z"
      />
    </svg>
  );
}

/** "3-dots-fade": three dots fading in turn. For whole-page waits. */
export function LoadingDots({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle className="su-fade" cx="4" cy="12" r="3" />
      <circle className="su-fade" style={{ animationDelay: '-0.65s' }} cx="12" cy="12" r="3" />
      <circle className="su-fade" style={{ animationDelay: '-0.5s' }} cx="20" cy="12" r="3" />
    </svg>
  );
}

/** A page or panel that is still loading: dots plus a short, specific label. */
export function PageLoader({ label = 'Loading', className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-[30vh] flex-col items-center justify-center gap-3 text-primary ${className ?? ''}`}
    >
      <LoadingDots size={40} />
      <span className="text-label font-medium text-fg-muted">{label}</span>
    </div>
  );
}
