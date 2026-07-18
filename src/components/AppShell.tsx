import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { spring } from '../design/motion';
import { languageByCode } from '../engine/content';
import { cn } from '../lib/cn';
import { useStore } from '../store';
import {
  CallIcon,
  ChartIcon,
  FlameIcon,
  GameIcon,
  GraphIcon,
  HomeIcon,
  MoonIcon,
  SparkIcon,
  SunIcon,
} from './ui/Icons';

type NavItem = {
  to: string;
  label: string;
  Icon: (p: { size?: number; className?: string }) => React.ReactElement;
};

// Five destinations — the ceiling for a bottom bar (bottom-nav-limit).
const NAV: NavItem[] = [
  { to: '/', label: 'Today', Icon: HomeIcon },
  { to: '/path', label: 'Path', Icon: GraphIcon },
  { to: '/play', label: 'Play', Icon: GameIcon },
  { to: '/call', label: 'Call', Icon: CallIcon },
  { to: '/progress', label: 'Progress', Icon: ChartIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const streak = useStore((s) => s.streak);
  const xp = useStore((s) => s.xp);
  const targetLang = useStore((s) => s.profile.targetLang);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const lang = languageByCode(targetLang);

  return (
    <div className="ambient-field min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex w-full max-w-[1400px] gap-8 px-4 sm:px-6 lg:px-8">
        {/* Sidebar takes over at lg — adaptive-navigation. */}
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col py-8 lg:flex">
          <Brand />
          <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
            {NAV.map((item) => (
              <SideLink key={item.to} item={item} active={isActive(pathname, item.to)} />
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <StatRow streak={streak} xp={xp} />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Compact header for < lg, where the sidebar is not shown. */}
          <header className="flex items-center justify-between gap-3 py-5 lg:hidden">
            <Brand compact />
            <div className="flex items-center gap-2">
              <StatRow streak={streak} xp={xp} compact />
              <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
            </div>
          </header>

          <div className="hidden items-center justify-between gap-4 py-8 lg:flex">
            <div>
              <p className="text-label text-fg-muted">Learning</p>
              <h1 className="text-headline">
                {lang.nativeName}
                <span className="ml-2 text-title text-fg-subtle">{lang.name}</span>
              </h1>
            </div>
          </div>

          {/* Bottom padding clears the fixed mobile bar (fixed-element-offset). */}
          <div className="pb-28 lg:pb-16">{children}</div>
        </div>
      </div>

      <BottomNav pathname={pathname} />
    </div>
  );
}

function isActive(pathname: string, to: string): boolean {
  return to === '/' ? pathname === '/' : pathname.startsWith(to);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-on-primary">
        <SparkIcon size={20} />
      </span>
      {!compact && <span className="font-display text-title font-bold tracking-tight">SpeakUp</span>}
      {compact && <span className="font-display text-lead font-bold">SpeakUp</span>}
    </div>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const { Icon } = item;
  return (
    <NavLink
      to={item.to}
      className={cn(
        'relative flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-body',
        'transition-colors duration-200 cursor-pointer',
        active ? 'text-fg' : 'text-fg-muted hover:bg-elevated hover:text-fg',
      )}
      aria-current={active ? 'page' : undefined}
    >
      {active && (
        // layoutId slides the indicator between items instead of cross-fading.
        <motion.span
          layoutId="side-active"
          className="absolute inset-0 -z-10 rounded-xl bg-elevated hairline"
          transition={spring.soft}
        />
      )}
      <Icon size={20} className={active ? 'text-primary' : undefined} />
      <span className={active ? 'font-medium' : undefined}>{item.label}</span>
    </NavLink>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  const reduced = useReducedMotion();

  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 lg:hidden',
        'border-t border-line bg-surface/95 backdrop-blur-xl',
        // Keeps targets off the home indicator (safe-area-awareness).
        'pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2',
      )}
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {NAV.map((item) => {
          const active = isActive(pathname, item.to);
          const { Icon } = item;
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className="relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 cursor-pointer"
              >
                {active && !reduced && (
                  <motion.span
                    layoutId="tab-active"
                    className="absolute inset-x-2 top-0 h-0.5 rounded-full bg-primary"
                    transition={spring.crisp}
                  />
                )}
                <Icon size={22} className={active ? 'text-primary' : 'text-fg-subtle'} />
                {/* Label always present — icon-only nav hurts discoverability. */}
                <span
                  className={cn(
                    'text-micro',
                    active ? 'font-medium text-fg' : 'text-fg-subtle',
                  )}
                >
                  {item.label}
                </span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function StatRow({
  streak,
  xp,
  compact = false,
}: {
  streak: number;
  xp: number;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-2', compact ? '' : 'flex-col items-stretch')}>
      <div className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline">
        <FlameIcon size={15} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
        <span className="tnum text-label font-medium">{streak}</span>
        {!compact && <span className="text-micro text-fg-subtle">day streak</span>}
      </div>
      <div className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline">
        <SparkIcon size={15} className="text-primary" />
        <span className="tnum text-label font-medium">{xp.toLocaleString()}</span>
        {!compact && <span className="text-micro text-fg-subtle">XP</span>}
      </div>
    </div>
  );
}

function ThemeToggle({
  theme,
  onToggle,
  compact = false,
}: {
  theme: 'dark' | 'light';
  onToggle: () => void;
  compact?: boolean;
}) {
  return (
    <button
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className={cn(
        'flex min-h-[44px] items-center gap-2 rounded-pill px-3 text-label',
        'text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer',
        compact ? 'min-w-[44px] justify-center' : 'hairline justify-center',
      )}
    >
      {theme === 'dark' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
      {!compact && <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>}
    </button>
  );
}
