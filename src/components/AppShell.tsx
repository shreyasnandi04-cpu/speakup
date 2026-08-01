import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { spring } from '../design/motion';
import { LANGUAGES, languageByCode } from '../engine/content';
import { cn } from '../lib/cn';
import { setSoundEnabled } from '../lib/audio';
import { useStore } from '../store';
import { LogoMark } from './ui/Logo';
import { SettingsModal } from './SettingsModal';
import { ShopModal } from './ShopModal';
import { TutorBuddy } from './TutorBuddy';
import {
  BuildingIcon,
  CallIcon,
  ExamIcon,
  FlameIcon,
  GameIcon,
  HomeIcon,
  MoonIcon,
  SparkIcon,
  SunIcon,
  SettingsIcon,
  UserIcon,
} from './ui/Icons';

type NavItem = {
  to: string;
  label: string;
  Icon: (p: { size?: number; className?: string }) => React.ReactElement;
};

/*
  Five destinations, each answering one question — and every one of them is in
  the bottom bar. Sidebar-only items were unreachable on mobile except via a
  card buried on another screen, which is how /app/lab ended up orphaned.

    Profile  how am I doing overall   (identity anchor, pinned to the top)
    Learn    what do I do next        (the road map)
    Tests    what unlocks the next    (the gate exams)
    Practice how do I drill           (games + pronunciation lab)
    Call     can I actually speak
    Tower    what have I built
*/
const NAV: NavItem[] = [
  { to: '/app/profile', label: 'Profile', Icon: UserIcon },
  { to: '/app', label: 'Learn', Icon: HomeIcon },
  { to: '/app/tests', label: 'Tests', Icon: ExamIcon },
  { to: '/app/play', label: 'Practice', Icon: GameIcon },
  { to: '/app/call', label: 'Call', Icon: CallIcon },
  { to: '/app/build', label: 'Tower', Icon: BuildingIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const streak = useStore((s) => s.streak);
  const xp = useStore((s) => s.xp);
  const targetLang = useStore((s) => s.profile.targetLang);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const startLanguage = useStore((s) => s.startLanguage);
  const ensureStudentId = useStore((s) => s.ensureStudentId);
  const soundEnabled = useStore((s) => s.soundEnabled);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const lang = languageByCode(targetLang);

  const handleLanguageChange = (next: string) => {
    startLanguage(next);
    // Switching language — even mid-lesson or mid-test — should land on the new
    // language's path, not a stale /app/lesson|test route for the old one.
    navigate('/app');
  };

  // Backfills a studentId for any profile that reached the app before this
  // field existed — everyone else already got one at registration.
  useEffect(() => {
    ensureStudentId();
  }, [ensureStudentId]);

  // The audio module keeps its own module-level flag (call sites don't read
  // the store), so a fresh page load has to push the persisted preference in.
  useEffect(() => {
    setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  return (
    <div className="ambient-field wood-grain grain-overlay min-h-dvh relative overflow-hidden">
      {/* Drifting background neon blobs */}
      <div className="absolute top-[-15%] left-[-15%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[120px] pointer-events-none animate-float-slow lamp-glow z-0" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] rounded-full bg-mastery/10 blur-[120px] pointer-events-none animate-float-medium lamp-glow z-0" />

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
          <div className="mt-auto flex flex-col gap-3.5">
            <StatRow streak={streak} xp={xp} onShopOpen={() => setIsShopOpen(true)} />
            <div className="flex flex-col gap-1.5">
              <span className="text-micro text-fg-subtle px-1 font-medium">Language</span>
              <LanguageSelector targetLang={targetLang} onChange={handleLanguageChange} />
            </div>
            <div className="flex gap-2">
              <ThemeToggle theme={theme} onToggle={toggleTheme} className="flex-1" />
              <SettingsToggle onClick={() => setIsSettingsOpen(true)} className="flex-1" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Compact header for < lg, where the sidebar is not shown. */}
          <header className="flex items-center justify-between gap-3 py-5 lg:hidden">
            <Brand compact />
            <div className="flex items-center gap-2">
              <StatRow streak={streak} xp={xp} compact onShopOpen={() => setIsShopOpen(true)} />
              <LanguageSelector targetLang={targetLang} onChange={handleLanguageChange} compact />
              <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
              <SettingsToggle onClick={() => setIsSettingsOpen(true)} compact />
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

      <AnimatePresence>
        {isSettingsOpen && (
          <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isShopOpen && (
          <ShopModal isOpen={isShopOpen} onClose={() => setIsShopOpen(false)} />
        )}
      </AnimatePresence>

      {/* Ping — the roaming study buddy, present on every in-app screen. */}
      <TutorBuddy />
    </div>
  );
}

function isActive(pathname: string, to: string): boolean {
  return to === '/app' ? pathname === '/app' || pathname === '/app/' : pathname.startsWith(to);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <LogoMark size={36} />
      {!compact && <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>}
      {compact && <span className="font-display text-lead font-bold text-fg">SpeakUp</span>}
    </Link>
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
        'glass-nav border-t border-line',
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
  onShopOpen,
}: {
  streak: number;
  xp: number;
  compact?: boolean;
  onShopOpen: () => void;
}) {
  const gems = useStore((s) => s.gems);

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
      <button
        onClick={onShopOpen}
        className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline cursor-pointer hover:border-line-strong hover:bg-elevated/80 transition-colors text-left"
      >
        <span>💎</span>
        <span className="tnum text-label font-medium">{gems}</span>
        {!compact && <span className="text-micro text-fg-subtle">Gems</span>}
      </button>
    </div>
  );
}

function ThemeToggle({
  theme,
  onToggle,
  compact = false,
  className,
}: {
  theme: 'dark' | 'light';
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className={cn(
        'flex min-h-[44px] items-center gap-2 rounded-pill px-3 text-label',
        'text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer',
        compact ? 'min-w-[44px] justify-center' : 'hairline justify-center',
        className
      )}
    >
      {theme === 'dark' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
      {!compact && <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>}
    </button>
  );
}

function SettingsToggle({
  onClick,
  compact = false,
  className,
}: {
  onClick: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label="Open settings"
      className={cn(
        'flex min-h-[44px] items-center gap-2 rounded-pill px-3 text-label',
        'text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer',
        compact ? 'min-w-[44px] justify-center' : 'hairline justify-center',
        className
      )}
    >
      <SettingsIcon size={16} />
      {!compact && <span>Settings</span>}
    </button>
  );
}

function LanguageSelector({
  targetLang,
  onChange,
  compact = false,
}: {
  targetLang: string;
  onChange: (lang: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn(
      "relative flex items-center bg-elevated border border-line rounded-pill px-3 py-1.5 hairline text-label font-medium text-fg-muted cursor-pointer hover:border-line-strong hover:text-fg",
      compact ? "min-h-[44px] px-2.5" : "w-full min-h-[44px]"
    )}>
      <select
        value={targetLang}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none cursor-pointer w-full text-center focus:outline-none focus:ring-0 border-0 p-0 text-label font-medium text-fg appearance-none"
        style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="bg-surface text-fg">
            {compact ? l.code.toUpperCase() : l.name}
          </option>
        ))}
      </select>
    </div>
  );
}
