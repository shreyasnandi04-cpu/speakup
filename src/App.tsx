import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { duration, ease } from './design/motion';
import { CallScreen } from './screens/CallScreen';
import { Dashboard } from './screens/Dashboard';
import { GamesHub } from './screens/GamesHub';
import { Onboarding } from './screens/Onboarding';
import { ProgressScreen } from './screens/ProgressScreen';
import { PronunciationLab } from './screens/PronunciationLab';
import { SkillGraphScreen } from './screens/SkillGraphScreen';
import { useStore } from './store';

/** Nav depth per route — drives whether a transition slides forward or back. */
const DEPTH: Record<string, number> = {
  '/': 0,
  '/path': 1,
  '/play': 1,
  '/call': 1,
  '/progress': 1,
  '/lab': 2,
};

function depthOf(pathname: string): number {
  const key = Object.keys(DEPTH).find((k) => k !== '/' && pathname.startsWith(k));
  return key ? DEPTH[key] : DEPTH['/'];
}

export default function App() {
  const location = useLocation();
  const onboarded = useStore((s) => s.profile.onboarded);
  const reduced = useReducedMotion();

  const prevDepth = useRef(0);
  const currentDepth = depthOf(location.pathname);
  const direction = currentDepth >= prevDepth.current ? 1 : -1;

  useEffect(() => {
    prevDepth.current = currentDepth;
  }, [currentDepth]);

  // Move focus to the main region on navigation so screen readers land in the
  // new content rather than staying on the tapped nav item.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }, [location.pathname, reduced]);

  if (!onboarded) {
    return (
      <Routes>
        <Route path="*" element={<Onboarding />} />
      </Routes>
    );
  }

  return (
    <AppShell>
      <main
        ref={mainRef}
        id="main"
        tabIndex={-1}
        className="outline-none"
        aria-live="polite"
      >
        {/*
          Explicit prop objects rather than variant labels: a label on the
          AnimatePresence child propagates into nested variant trees (the
          per-screen staggers), and with mode="wait" a child that never resolves
          its exit deadlocks the transition and freezes the outgoing screen.
        */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: direction >= 0 ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: direction >= 0 ? -16 : 16 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: duration.base, ease: ease.out }
            }
          >
            <Routes location={location}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/path" element={<SkillGraphScreen />} />
              <Route path="/play" element={<GamesHub />} />
              <Route path="/play/:gameId" element={<GamesHub />} />
              <Route path="/call" element={<CallScreen />} />
              <Route path="/lab" element={<PronunciationLab />} />
              <Route path="/progress" element={<ProgressScreen />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </AppShell>
  );
}
