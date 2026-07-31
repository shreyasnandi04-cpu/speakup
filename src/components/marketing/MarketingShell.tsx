import { Link, NavLink } from 'react-router-dom';
import { LogoMark } from '../ui/Logo';
import { cn } from '../../lib/cn';

/**
 * Slim chrome for the one public page left — the language picker. SpeakUp is a
 * personal tool for me and a few friends, so there's no marketing site, no
 * pricing, no accounts: just the logo, a way back into the app, and a footer.
 */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ambient-field wood-grain grain-overlay min-h-dvh flex flex-col relative overflow-hidden">
      {/* Drifting background neon blobs */}
      <div className="absolute top-[-15%] left-[-15%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[120px] pointer-events-none animate-float-slow lamp-glow z-0" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] rounded-full bg-mastery/10 blur-[120px] pointer-events-none animate-float-medium lamp-glow z-0" />

      {/* Header */}
      <header className="glass-nav sticky top-0 z-50 border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/app" className="flex items-center gap-2.5">
            <LogoMark size={36} />
            <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <NavLink
              to="/languages"
              className={({ isActive }) =>
                cn(
                  'text-label font-medium transition-colors hover:text-fg',
                  isActive ? 'text-fg' : 'text-fg-muted',
                )
              }
            >
              Languages
            </NavLink>
          </nav>

          <Link
            to="/app"
            className="inline-flex min-h-[40px] items-center justify-center rounded-pill bg-primary px-5 text-label font-medium text-on-primary hover:bg-primary-hover transition-colors glow-primary"
          >
            Open app
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 flex flex-col">{children}</main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface/50 backdrop-blur-md relative z-10 mt-auto py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <LogoMark size={28} />
            <span className="font-display text-lead font-bold tracking-tight text-fg">SpeakUp</span>
          </div>
          <a
            href="https://github.com/shreyasnandi04-cpu/speakup"
            target="_blank"
            rel="noreferrer"
            className="text-micro text-fg-subtle hover:text-fg transition-colors"
          >
            GitHub Repository
          </a>
        </div>
      </footer>
    </div>
  );
}
