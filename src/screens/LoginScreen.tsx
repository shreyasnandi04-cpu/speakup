import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PixelWorldBackdrop } from '../components/PixelWorldBackdrop';
import { Button } from '../components/ui/Button';
import { ArrowRightIcon, CheckIcon } from '../components/ui/Icons';
import { LogoMark } from '../components/ui/Logo';
import { duration, ease } from '../design/motion';
import { languageByCode } from '../engine/content';
import { useStore } from '../store';

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

export function LoginScreen() {
  const profile = useStore((s) => s.profile);
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const hasStudentId = Boolean(profile.studentId);
  const hasCompletedProfile = profile.onboarded && hasStudentId;
  const lang = languageByCode(profile.targetLang);
  const [studentId, setStudentId] = useState(profile.studentId);
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typedId = studentId.trim().toUpperCase();

    if (!typedId) {
      setError('Enter your Student ID to continue.');
      return;
    }

    if (!profile.studentId || typedId !== profile.studentId.toUpperCase()) {
      setError('No matching Student ID is saved in this browser. New students should register first.');
      return;
    }

    navigate(profile.onboarded ? '/app' : '/onboarding');
  };

  return (
    <div className="ambient-field grain-overlay relative min-h-dvh overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <PixelWorldBackdrop />
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-xl flex-col justify-center">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: duration.slow, ease: ease.out }}
          className="mb-5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <LogoMark size={40} />
            <span className="font-display text-title font-bold tracking-tight text-fg">SpeakUp</span>
          </div>
          <Link
            to={hasCompletedProfile ? '/app' : '/onboarding'}
            className="rounded-pill bg-elevated/80 px-3.5 py-2 text-label font-medium text-fg-muted hairline transition-colors hover:border-line-strong hover:text-fg"
          >
            {hasCompletedProfile ? 'Home' : 'Register'}
          </Link>
        </motion.div>

        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: duration.base, ease: ease.out }}
          className="glass-modal rounded-panel p-6 sm:p-8"
        >
          <p className="text-micro font-semibold uppercase tracking-widest text-primary">Returning student</p>
          <h1 className="mt-1 text-title">Log in to SpeakUp</h1>
          <p className="mb-6 mt-1.5 text-label text-fg-muted">
            Enter your Student ID to continue from the progress saved in this browser.
          </p>

          <motion.form
            onSubmit={submit}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.04 }}
          >
            {hasStudentId ? (
              <motion.div
                className="mb-4 rounded-card bg-primary/10 p-4 hairline border-primary/30"
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.08 }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-micro uppercase tracking-widest text-fg-subtle">Saved profile</p>
                    <p className="mt-1 font-display text-lead font-semibold text-fg">
                      {profile.name || 'Registration in progress'}
                    </p>
                    <p className="text-label text-fg-muted">
                      {profile.onboarded ? `${lang.name} course` : 'Finish your setup after login'}
                    </p>
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mastery/15 text-mastery">
                    <CheckIcon size={19} />
                  </span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                className="mb-4 rounded-card bg-elevated/70 p-4 hairline"
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.08 }}
              >
                <p className="text-body font-medium text-fg">No Student ID is saved in this browser yet.</p>
                <p className="mt-2 text-label text-fg-muted">
                  New students should register first. After registration, this page will let them log in with that ID.
                </p>
              </motion.div>
            )}

            <motion.label
              className="block"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.12 }}
            >
              <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                Student ID
              </span>
              <input
                value={studentId}
                onChange={(event) => {
                  setStudentId(event.target.value);
                  setError('');
                }}
                placeholder="SU-2026-8F2A91"
                autoFocus
                className={FIELD_CLS}
              />
            </motion.label>
            <div className="mt-2 min-h-[1.25rem]" aria-live="polite">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.p
                    key={error}
                    className="text-micro text-danger"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: duration.fast, ease: ease.out }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.16 }}
            >
              <Button type="submit" block size="lg" className="mt-3" icon={<ArrowRightIcon size={18} />}>
                Continue with Student ID
              </Button>
            </motion.div>
          </motion.form>

          {!hasStudentId && (
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.base, ease: ease.out, delay: reduced ? 0 : 0.2 }}
            >
              <Button
                block
                variant="ghost"
                size="lg"
                className="mt-3"
                onClick={() => navigate('/onboarding')}
                icon={<ArrowRightIcon size={18} />}
              >
                Register new student
              </Button>
            </motion.div>
          )}

          <div className="mt-5 rounded-card bg-info/10 px-3.5 py-3 hairline border-info/30">
            <p className="text-micro font-semibold uppercase tracking-widest text-info">Local-first note</p>
            <p className="mt-1 text-label text-fg-muted">
              There is no cloud account yet. This page returns to the progress saved in this browser.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
