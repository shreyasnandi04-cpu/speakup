import { Link, NavLink } from 'react-router-dom';
import { useStore } from '../../store';
import { LogoMark } from '../ui/Logo';
import { cn } from '../../lib/cn';

export function MarketingShell({ children }: { children: React.ReactNode }) {
  const onboarded = useStore((s) => s.profile.onboarded);

  const NAV_LINKS = [
    { to: '/', label: 'Home' },
    { to: '/languages', label: 'Languages' },
    { to: '/compare', label: 'Compare' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/certification', label: 'Fluency' },
    { to: '/about', label: 'Careers' },
  ];

  return (
    <div className="ambient-field wood-grain grain-overlay min-h-dvh flex flex-col relative overflow-hidden">
      {/* Drifting background neon blobs */}
      <div className="absolute top-[-15%] left-[-15%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[120px] pointer-events-none animate-float-slow lamp-glow z-0" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] rounded-full bg-mastery/10 blur-[120px] pointer-events-none animate-float-medium lamp-glow z-0" />

      {/* Header */}
      <header className="glass-nav sticky top-0 z-50 border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark size={36} />
            <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    'text-label font-medium transition-colors hover:text-fg',
                    isActive ? 'text-fg' : 'text-fg-muted'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {onboarded ? (
              <Link
                to="/app"
                className="inline-flex min-h-[40px] items-center justify-center rounded-pill bg-primary px-5 text-label font-medium text-on-primary hover:bg-primary-hover transition-colors glow-primary"
              >
                App Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/onboarding"
                  className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-pill bg-elevated px-4 text-label font-medium text-fg hairline hover:border-line-strong transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/onboarding"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-pill bg-primary px-5 text-label font-medium text-on-primary hover:bg-primary-hover transition-colors glow-primary"
                >
                  Start Learning
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 flex flex-col">{children}</main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface/50 backdrop-blur-md relative z-10 mt-auto py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <LogoMark size={32} />
                <span className="font-display text-lead font-bold tracking-tight text-fg">SpeakUp</span>
              </div>
              <p className="text-micro text-fg-subtle max-w-xs">
                An AI-native language learning platform powered by Bayesian Knowledge Tracing and real-time conversation.
              </p>
            </div>
            
            <div>
              <h4 className="text-label font-bold text-fg mb-4">Product</h4>
              <ul className="flex flex-col gap-2">
                <li><Link to="/languages" className="text-micro text-fg-subtle hover:text-fg transition-colors">Languages Catalog</Link></li>
                <li><Link to="/compare" className="text-micro text-fg-subtle hover:text-fg transition-colors">Compare vs Duolingo</Link></li>
                <li><Link to="/pricing" className="text-micro text-fg-subtle hover:text-fg transition-colors">Pricing Tiers</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-label font-bold text-fg mb-4">Ecosystem</h4>
              <ul className="flex flex-col gap-2">
                <li><Link to="/certification" className="text-micro text-fg-subtle hover:text-fg transition-colors">Fluency Portfolio</Link></li>
                <li><span className="text-micro text-fg-subtle">Gatekeeper record</span></li>
                <li><span className="text-micro text-fg-subtle">Phrase collection</span></li>
              </ul>
            </div>

            <div>
              <h4 className="text-label font-bold text-fg mb-4">Company</h4>
              <ul className="flex flex-col gap-2">
                <li><Link to="/about" className="text-micro text-fg-subtle hover:text-fg transition-colors">About & Careers</Link></li>
                <li><span className="text-micro text-fg-subtle">Privacy & Data policy</span></li>
                <li><a href="https://github.com/shreyasnandi04-cpu/speakup" target="_blank" rel="noreferrer" className="text-micro text-fg-subtle hover:text-fg transition-colors">GitHub Repository</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-line/40 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-micro text-fg-subtle">
              &copy; {new Date().getFullYear()} SpeakUp. All rights reserved.
            </span>
            <span className="text-micro text-fg-subtle">
              Engineered with advanced cognitive algorithms and adaptive Spaced Repetition (FSRS).
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
