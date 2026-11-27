import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { PageLoader } from './components/ui/Loader';
import { duration, ease } from './design/motion';
const BuildScreen = lazy(() => import('./screens/BuildScreen').then((m) => ({ default: m.BuildScreen })));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
const CallScreen = lazy(() => import('./screens/CallScreen').then((m) => ({ default: m.CallScreen })));
const VillageScreen = lazy(() => import('./screens/VillageScreen').then((m) => ({ default: m.VillageScreen })));
const GamesHub = lazy(() => import('./screens/GamesHub').then((m) => ({ default: m.GamesHub })));
const LoginScreen = lazy(() => import('./screens/LoginScreen').then((m) => ({ default: m.LoginScreen })));
const WelcomeScreen = lazy(() => import('./screens/WelcomeScreen').then((m) => ({ default: m.WelcomeScreen })));
const ClassroomsScreen = lazy(() => import('./screens/ClassroomsScreen').then((m) => ({ default: m.ClassroomsScreen })));
const ClassroomScreen = lazy(() => import('./screens/ClassroomScreen').then((m) => ({ default: m.ClassroomScreen })));
const Onboarding = lazy(() => import('./screens/Onboarding').then((m) => ({ default: m.Onboarding })));
const PronunciationLab = lazy(() => import('./screens/PronunciationLab').then((m) => ({ default: m.PronunciationLab })));
import { PathScreen } from './screens/PathScreen';
const LessonScreen = lazy(() => import('./screens/LessonScreen').then((m) => ({ default: m.LessonScreen })));
const TestsScreen = lazy(() => import('./screens/TestsScreen').then((m) => ({ default: m.TestsScreen })));
const BandExamScreen = lazy(() => import('./screens/BandExamScreen').then((m) => ({ default: m.BandExamScreen })));
import { GooeyToaster } from 'goey-toast';
import { useStore } from './store';
import { cloudConfigured } from './lib/supabase';

// Import Public Marketing Screens
const LanguagesCatalog = lazy(() => import('./screens/marketing/LanguagesCatalog').then((m) => ({ default: m.LanguagesCatalog })));

/** Nav depth per route — drives whether a transition slides forward or back. */
const DEPTH: Record<string, number> = {
  '/app': 0,
  '/app/tests': 1,
  '/app/exam': 2,
  '/app/play': 1,
  '/app/village': 1,
  '/app/call': 1,
  '/app/lab': 2,
  '/app/build': 1,
  '/app/profile': 1,
  '/app/classes': 1,
  '/app/lesson': 2,
};

function depthOf(pathname: string): number {
  const key = Object.keys(DEPTH).find((k) => k !== '/app' && pathname.startsWith(k));
  return key ? DEPTH[key] : DEPTH['/app'];
}

export default function App() {
  const location = useLocation();
  const onboarded = useStore((s) => s.profile.onboarded);
  const theme = useStore((s) => s.theme);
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
    // Screens are code-split: the first load ships the shell and the path, and
    // each other screen downloads the first time it is opened.
    <Suspense fallback={<RouteFallback />}>
    {/* One toaster for the whole app; screens notify through lib/notify. */}
    <GooeyToaster position="top-center" theme={theme} closeOnEscape swipeToDismiss maxQueue={3} />
    <Routes>
      {/* Public Marketing Routes */}
      <Route path="/" element={<Navigate to={onboarded ? '/app' : '/welcome'} replace />} />
      <Route path="/welcome" element={onboarded ? <Navigate to="/app" replace /> : <WelcomeScreen />} />
      <Route path="/languages" element={<LanguagesCatalog />} />

      {/* Onboarding Flow */}
      <Route path="/login" element={<LoginScreen />} />
      <Route
        path="/onboarding"
        element={onboarded ? <Navigate to="/app" replace /> : <Onboarding />}
      />

      {/* Authenticated Application Shell */}
      <Route
        path="/app/*"
        element={
          !onboarded ? (
            <Navigate to="/welcome" replace />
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
                    {/* Pin each page to its own location so a page that is fading out keeps
                        showing itself, not the next page (which would stall the exit). */}
                    <Suspense fallback={<RouteFallback />}>
                    <Routes location={location}>
                      <Route path="/" element={<PathScreen />} />
                      <Route path="/lesson/:level" element={<LessonScreen />} />
                      <Route path="/tests" element={<TestsScreen />} />
                      <Route path="/exam/:band" element={<BandExamScreen />} />
                      <Route path="/play" element={<GamesHub />} />
                      <Route path="/play/:gameId" element={<GamesHub />} />
                      <Route path="/play/lab" element={<Navigate to="/app/lab" replace />} />
                      <Route path="/call" element={<CallScreen />} />
                      <Route path="/village" element={<VillageScreen />} />
                      <Route path="/lab" element={<PronunciationLab />} />
                      <Route path="/build" element={<BuildScreen />} />
                      <Route path="/profile" element={<ProfileScreen />} />
                      <Route path="/classes" element={cloudConfigured ? <ClassroomsScreen /> : <Navigate to="/app" replace />} />
                      <Route path="/classes/:id" element={cloudConfigured ? <ClassroomScreen /> : <Navigate to="/app" replace />} />
                      <Route path="*" element={<Navigate to="/app" replace />} />
                    </Routes>
                    </Suspense>
                  </motion.div>
                </AnimatePresence>
              </main>
            </AppShell>
          )
        }
      />

      {/* Fallback to marketing home */}
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
    </Suspense>
  );
}

function RouteFallback() {
  return (
    <PageLoader label="Loading" className="min-h-[40vh]" />
  );
}
