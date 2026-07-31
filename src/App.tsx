import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { duration, ease } from './design/motion';
import { BuildScreen } from './screens/BuildScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { CallScreen } from './screens/CallScreen';
import { GamesHub } from './screens/GamesHub';
import { Onboarding } from './screens/Onboarding';
import { PronunciationLab } from './screens/PronunciationLab';
import { PathScreen } from './screens/PathScreen';
import { LessonScreen } from './screens/LessonScreen';
import { TestScreen } from './screens/TestScreen';
import { useStore } from './store';

// Import Public Marketing Screens
import { LandingPage } from './screens/marketing/LandingPage';
import { LanguagesCatalog } from './screens/marketing/LanguagesCatalog';
import { HowItCompares } from './screens/marketing/HowItCompares';
import { Pricing } from './screens/marketing/Pricing';
import { CertificationInfo } from './screens/marketing/CertificationInfo';
import { AboutCareers } from './screens/marketing/AboutCareers';

/** Nav depth per route — drives whether a transition slides forward or back. */
const DEPTH: Record<string, number> = {
  '/app': 0,
  '/app/play': 1,
  '/app/call': 1,
  '/app/lab': 2,
  '/app/build': 1,
  '/app/profile': 1,
  '/app/lesson': 2,
  '/app/test': 2,
};

function depthOf(pathname: string): number {
  const key = Object.keys(DEPTH).find((k) => k !== '/app' && pathname.startsWith(k));
  return key ? DEPTH[key] : DEPTH['/app'];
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

  return (
    <Routes>
      {/* Public Marketing Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/languages" element={<LanguagesCatalog />} />
      <Route path="/compare" element={<HowItCompares />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/certification" element={<CertificationInfo />} />
      <Route path="/about" element={<AboutCareers />} />

      {/* Onboarding Flow */}
      <Route
        path="/onboarding"
        element={onboarded ? <Navigate to="/app" replace /> : <Onboarding />}
      />

      {/* Authenticated Application Shell */}
      <Route
        path="/app/*"
        element={
          !onboarded ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <AppShell>
              <main
                ref={mainRef}
                id="main"
                tabIndex={-1}
                className="outline-none"
                aria-live="polite"
              >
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
                    <Routes>
                      <Route path="/" element={<PathScreen />} />
                      <Route path="/lesson/:level" element={<LessonScreen />} />
                      <Route path="/test/:level" element={<TestScreen />} />
                      <Route path="/play" element={<GamesHub />} />
                      <Route path="/play/:gameId" element={<GamesHub />} />
                      <Route path="/call" element={<CallScreen />} />
                      <Route path="/lab" element={<PronunciationLab />} />
                      <Route path="/build" element={<BuildScreen />} />
                      <Route path="/profile" element={<ProfileScreen />} />
                      <Route path="*" element={<Navigate to="/app" replace />} />
                    </Routes>
                  </motion.div>
                </AnimatePresence>
              </main>
            </AppShell>
          )
        }
      />

      {/* Fallback to marketing home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
