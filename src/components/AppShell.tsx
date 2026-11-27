import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { spring } from '../design/motion';
import { LANGUAGES, languageByCode } from '../engine/content';
import { cn } from '../lib/cn';
import { cloudConfigured } from '../lib/supabase';
import { notify } from '../lib/notify';
import { useHearts, useLiveStreak, useStore } from '../store';
import { LogoMark } from './ui/Logo';
import { SettingsModal } from './SettingsModal';
import { ShopModal } from './ShopModal';
import { PixelWorldBackdrop } from './PixelWorldBackdrop';
import { TutorBuddy } from './TutorBuddy';
import { CelebrationLayer } from './CelebrationLayer';
import {
  BuildingIcon,
  CallIcon,
  ExamIcon,
  FlameIcon,
  GemIcon,
  HeartIcon,
  TownIcon,
  GameIcon,
  HomeIcon,
  MoonIcon,
  SparkIcon,
  SunIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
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
  { to: '/app/village', label: 'Village', Icon: TownIcon },
  { to: '/app/tests', label: 'Tests', Icon: ExamIcon },
  { to: '/app/play', label: 'Practice', Icon: GameIcon },
  { to: '/app/call', label: 'Call', Icon: CallIcon },
  { to: '/app/classes', label: 'Classes', Icon: UsersIcon },
  { to: '/app/build', label: 'Tower', Icon: BuildingIcon },
];

/** Classes need the Supabase project; until it is connected the tab stays hidden. */
const VISIBLE_NAV = NAV.filter((item) => item.to !== '/app/classes' || cloudConfigured);

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const streak = useLiveStreak();
  const xp = useStore((s) => s.xp);
  const targetLang = useStore((s) => s.profile.targetLang);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const startLanguage = useStore((s) => s.startLanguage);
  const ensureStudentId = useStore((s) => s.ensureStudentId);
  const refreshDaily = useStore((s) => s.refreshDaily);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const lang = languageByCode(targetLang);
  // Lessons and exams take the whole screen: no nav, no page header. Both
  // screens carry their own close button back to the path.
  const focus = /^\/app\/(lesson|exam)\//.test(pathname);

  const handleLanguageChange = (next: string) => {
    startLanguage(next);
    notify.info(`Now learning ${languageByCode(next).name}`, { description: 'Progress in your other languages is kept.' });
    // Switching language — even mid-lesson or mid-test — should land on the new
    // language's path, not a stale /app/lesson|test route for the old one.
    navigate('/app');
  };

  // Backfills a studentId for any profile that reached the app before this
  // field existed — everyone else already got one at registration.
  useEffect(() => {
    ensureStudentId();
  }, [ensureStudentId]);

  // Roll daily missions over on app open, not only on the first answer of the
  // day, so yesterday's claimed missions don't leave the panel empty.
  useEffect(() => {
    refreshDaily();
    const onFocus = () => refreshDaily();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshDaily]);

  return (
    <div className="ambient-field grain-overlay min-h-dvh relative overflow-clip">
      <PixelWorldBackdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to main content
      </a>

      <div className="relative z-10 mx-auto flex w-full max-w-[1400px] gap-8 px-4 sm:px-6 lg:px-8">
        {/* Sidebar takes over at lg — adaptive-navigation. */}
        {!focus && (
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto py-6 [scrollbar-width:none] lg:flex [@media(max-height:760px)]:py-4">
          <Brand />
          <nav aria-label="Main" className="mt-10 flex flex-col gap-1 [@media(max-height:760px)]:mt-5 [@media(max-height:760px)]:gap-0.5">
            {VISIBLE_NAV.map((item) => (
              <SideLink key={item.to} item={item} active={isActive(pathname, item.to)} />
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3.5 pt-4 [@media(max-height:760px)]:gap-2.5">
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
        )}

        <div className="min-w-0 flex-1">
          {/* Compact header for < lg, where the sidebar is not shown. */}
          <header className={cn(focus && 'hidden', "sticky top-0 z-30 -mx-4 flex items-center justify-between gap-3 border-b border-line/70 bg-bg/80 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:hidden")}>
            <Brand compact />
            <div className="flex items-center gap-2">
              <StatRow streak={streak} xp={xp} compact onShopOpen={() => setIsShopOpen(true)} />
              <LanguageSelector targetLang={targetLang} onChange={handleLanguageChange} compact />
              {/* Dark mode lives in Settings on phones; the header had no room for it. */}
              <ThemeToggle theme={theme} onToggle={toggleTheme} compact className="hidden sm:flex" />
              <SettingsToggle onClick={() => setIsSettingsOpen(true)} compact />
            </div>
          </header>

          <div className={cn('hidden items-center justify-between gap-4 py-8', !focus && 'lg:flex')}>
            <div>
              <p className="text-label text-fg-muted">Learning</p>
              <h1 className="text-headline">
                {lang.nativeName}
                <span className="ml-2 text-title text-fg-subtle">{lang.name}</span>
              </h1>
            </div>
          </div>

          {/*
            Bottom padding clears the fixed mobile bar plus Ping's ground strip,
            so the last card on every page can scroll fully into view instead
            of sitting under the strip.
          */}
          <div className={focus ? 'py-5 pb-16 sm:py-7' : 'pb-[190px] lg:pb-36'}>{children}</div>
        </div>
      </div>

      {!focus && <BottomNav pathname={pathname} />}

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

      {/* Ping roams normal app screens; the call screen has its own full video-call stage. */}
      {/*
        Ping roams normal app screens. During a lesson, game, exam or call he
        stepped onto the answer buttons, so focus screens get a clear stage.
      */}
      {!/^\/app\/(call|lesson|exam|lab|village|play\/.+)/.test(pathname) && <TutorBuddy />}
      <CelebrationLayer />
    </div>
  );
}

function isActive(pathname: string, to: string): boolean {
  return to === '/app' ? pathname === '/app' || pathname === '/app/' : pathname.startsWith(to);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <LogoMark size={36} className="transition-transform duration-300 ease-out group-hover:scale-105" />
      {!compact && <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>}
      {/* On small phones the header needs the room for stats, so the wordmark hides. */}
      {compact && <span className="hidden font-display text-lead font-bold text-fg min-[440px]:inline">SpeakUp</span>}
    </Link>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const { Icon } = item;
  return (
    <NavLink
      to={item.to}
      className={cn(
        'relative flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-body [@media(max-height:760px)]:min-h-[38px]',
        'cursor-pointer transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5',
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
        {VISIBLE_NAV.map((item) => {
          const active = isActive(pathname, item.to);
          const { Icon } = item;
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className="relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors duration-200 hover:bg-elevated/60 cursor-pointer"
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
  const { hearts } = useHearts();

  return (
    // Sidebar: a 2x2 grid of stats keeps the menu from getting crowded on short laptops.
    <div className={cn(compact ? 'flex items-center gap-2' : 'grid grid-cols-2 gap-2')}>
      <div className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline transition-transform duration-200 hover:-translate-y-0.5">
        <FlameIcon size={15} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
        <PopNumber value={streak} />
        {!compact && <span className="text-micro text-fg-subtle">streak</span>}
      </div>
      <div
        className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline transition-transform duration-200 hover:-translate-y-0.5"
        title={`${hearts} of 5 hearts`}
      >
        <HeartIcon size={15} filled className={hearts > 0 ? 'text-danger' : 'text-fg-subtle'} />
        <PopNumber value={hearts} />
        {!compact && <span className="text-micro text-fg-subtle">hearts</span>}
      </div>
      {!compact && (
        <div className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 hairline transition-transform duration-200 hover:-translate-y-0.5">
          <SparkIcon size={15} className="text-primary" />
          <PopNumber value={xp} />
          <span className="text-micro text-fg-subtle">XP</span>
        </div>
      )}
      <button
        onClick={onShopOpen}
        className="flex items-center gap-1.5 rounded-pill bg-elevated px-3 py-1.5 text-left hairline transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-elevated/80 cursor-pointer"
      >
        <GemIcon size={15} className="text-info" />
        <PopNumber value={gems} />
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
        'cursor-pointer text-fg-muted transition-[background-color,color,transform] hover:-translate-y-0.5 hover:bg-elevated hover:text-fg',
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
        'cursor-pointer text-fg-muted transition-[background-color,color,transform] hover:-translate-y-0.5 hover:bg-elevated hover:text-fg',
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

/** A counter that does a little bounce whenever its value changes. */
function PopNumber({ value }: { value: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      key={value}
      className="tnum inline-block text-label font-medium"
      initial={reduced ? false : { scale: 1.6, y: -4 }}
      animate={{ scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 600, damping: 14 }}
    >
      {value.toLocaleString()}
    </motion.span>
  );
}
