import { motion, useReducedMotion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PixelWorldBackdrop } from '../components/PixelWorldBackdrop';
import { PingCharacterArt } from '../components/PingCharacterArt';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon } from '../components/ui/Icons';
import { LogoMark } from '../components/ui/Logo';
import { duration, ease } from '../design/motion';
import { logInWithStudentId, normalizeStudentId, STUDENT_ID_PATTERN } from '../lib/cloud';
import { cn } from '../lib/cn';
import { cloudConfigured } from '../lib/supabase';
import { notify } from '../lib/notify';
import { useStore } from '../store';

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

/**
 * Log in with a Student ID.
 *
 * With the SpeakUp server connected it is Student ID + password and works on
 * any device. Without it, the ID is matched against the one saved in this
 * browser — the only thing a local-only install can check.
 */
export function LoginScreen() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);

  const [studentId, setStudentId] = useState(profile.studentId ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const id = normalizeStudentId(studentId);
    if (!STUDENT_ID_PATTERN.test(id)) {
      setError('Student IDs look like SU-2026-8F2A91.');
      return;
    }

    if (!cloudConfigured) {
      if (!profile.studentId || id !== profile.studentId.toUpperCase()) {
        setError('That Student ID isn’t saved in this browser. New here? Get a Student ID first.');
        return;
      }
      navigate(profile.onboarded ? '/app' : '/onboarding');
      return;
    }

    setBusy(true);
    try {
      const me = await logInWithStudentId(id, password);
      if (me) {
        setProfile({ name: me.name, studentId: me.student_id });
        notify.success(`Welcome back, ${me.name.split(' ')[0]}`);
      }
      navigate(profile.onboarded ? '/app' : '/onboarding');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ambient-field grain-overlay relative min-h-dvh overflow-hidden">
      <PixelWorldBackdrop />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3 py-5 sm:py-6">
          <Link to="/welcome" className="flex items-center gap-2.5" aria-label="SpeakUp home">
            <LogoMark size={38} />
            <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
          </Link>
          <Link
            to="/onboarding"
            className="rounded-pill bg-surface/85 px-4 py-2 text-label font-semibold text-fg hairline transition-colors hover:border-line-strong"
          >
            Get a Student ID
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-10 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.slow, ease: ease.out }}
            className="hidden md:block"
          >
            <p className="text-micro font-semibold uppercase tracking-[0.18em] text-primary">Welcome back</p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-balance">
              Pick up where you left off.
            </h1>
            <p className="mt-4 max-w-md text-lead text-fg-muted">
              {cloudConfigured
                ? 'Your Student ID and password open SpeakUp and your classes on any device.'
                : 'Enter the Student ID you got when you registered in this browser.'}
            </p>
            <motion.div
              className="mt-8 w-fit"
              animate={reduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden
            >
              <PingCharacterArt action="wave" size={120} reduced={!!reduced} />
            </motion.div>
          </motion.div>

          <motion.form
            onSubmit={submit}
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.slow, ease: ease.out, delay: 0.05 }}
            className="glass-modal w-full rounded-panel p-6 sm:p-8"
          >
            <h2 className="text-title font-bold tracking-tight">Log in</h2>
            <p className="mt-1 text-label text-fg-muted">With the Student ID on your card.</p>

            <label className="mt-6 block">
              <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">Student ID</span>
              <input
                value={studentId}
                onChange={(e) => setStudentId(e.target.value.toUpperCase())}
                placeholder="SU-2026-8F2A91"
                autoComplete="username"
                autoCapitalize="characters"
                spellCheck={false}
                autoFocus={!profile.studentId}
                className={cn(FIELD_CLS, 'font-mono tracking-wider')}
              />
            </label>

            {cloudConfigured && (
              <label className="mt-4 block">
                <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus={!!profile.studentId}
                  className={FIELD_CLS}
                />
              </label>
            )}

            {error && (
              <p className="mt-4 rounded-card border border-danger/30 bg-danger/8 px-3.5 py-2.5 text-label text-danger" role="alert">
                {error}
              </p>
            )}

            <Button
              type="submit"
              block
              size="lg"
              className="mt-6"
              loading={busy}
              disabled={!studentId.trim() || (cloudConfigured && !password)}
              icon={<ArrowRightIcon size={18} />}
            >
              Log in
            </Button>

            <p className="mt-5 text-center text-label text-fg-muted">
              New to SpeakUp?{' '}
              <Link to="/onboarding" className="font-semibold text-primary underline-offset-4 hover:underline">
                Get your Student ID
              </Link>
            </p>
            {cloudConfigured && (
              <p className="mt-3 text-center text-micro text-fg-subtle">
                No password yet? Log in on the device you registered on and open Classes to set one.
              </p>
            )}
          </motion.form>
        </main>
      </div>
    </div>
  );
}
