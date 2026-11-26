import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageLoader } from '../components/ui/Loader';
import { ArrowRightIcon, CallIcon, LockIcon, SparkIcon, UsersIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { LANGUAGES, languageByCode } from '../engine/content';
import {
  activateStudentId,
  createClassroom,
  joinClassroom,
  listLiveLectures,
  listMyClassrooms,
  useCloudSession,
  type Lecture,
  type MyClassroom,
} from '../lib/cloud';
import { cn } from '../lib/cn';
import { cloudConfigured } from '../lib/supabase';
import { notify } from '../lib/notify';
import { useStore } from '../store';

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

/**
 * Classes: create one, join one with a code, see the ones you are in.
 * Before any of that, the Student ID from registration has to go online once
 * (it gets a password, so it works on every device).
 */
export function ClassroomsScreen() {
  const session = useCloudSession();

  if (!cloudConfigured) return <NotSetUp />;
  if (session === undefined) return <PageLoader label="Loading your classes" />;
  if (!session) return <ActivateId />;
  return <MyClasses />;
}

function Header({ subtitle }: { subtitle: string }) {
  return (
    <div>
      <h2 className="text-headline font-bold tracking-tight">Classes</h2>
      <p className="mt-1 max-w-xl text-body text-fg-muted">{subtitle}</p>
    </div>
  );
}

function NotSetUp() {
  return (
    <div className="flex flex-col gap-5">
      <Header subtitle="Learn together: join a class with a code and attend live lectures with your friends." />
      <Card className="max-w-2xl">
        <Badge tone="warn">Not switched on yet</Badge>
        <h3 className="mt-3 text-title">Classrooms need the SpeakUp server</h3>
        <p className="mt-1.5 text-label text-fg-muted">
          This copy of SpeakUp isn’t connected to its Supabase project yet, so there’s nowhere to keep
          classes and rosters. Everything else works as usual.
        </p>
      </Card>
    </div>
  );
}

/* ───────────────────── First time: put the ID online ───────────────────── */

function ActivateId() {
  const profile = useStore((s) => s.profile);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use a password of at least 8 characters.');
    if (password !== confirm) return setError('The two passwords don’t match.');
    if (!profile.studentId) return setError('Register first to get a Student ID.');
    setBusy(true);
    try {
      await activateStudentId(profile.studentId, profile.name || 'Student', password);
      notify.success('Your Student ID is online', { description: 'Log in with it and your password on any device.' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Header subtitle="Learn together: join a class with a code and attend live lectures with your friends." />
      <Card className="grid max-w-4xl gap-6 md:grid-cols-[minmax(0,1fr)_260px] md:items-start">
        <form onSubmit={submit} className="min-w-0">
          <Badge tone="primary" icon={<LockIcon size={12} />}>One-time step</Badge>
          <h3 className="mt-3 text-title">Put your Student ID online</h3>
          <p className="mt-1.5 text-label text-fg-muted">
            Choose a password for <span className="font-mono font-semibold text-fg">{profile.studentId}</span>.
            You’ll use your Student ID and this password to log in on any device and to join classes.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">Password</span>
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={FIELD_CLS} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">Repeat it</span>
              <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={FIELD_CLS} />
            </label>
          </div>
          {error && <p className="mt-3 text-label text-danger" role="alert">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button type="submit" loading={busy} icon={<ArrowRightIcon size={17} />}>
              Put my ID online
            </Button>
            <Link to="/login" className="text-label font-medium text-fg-muted underline-offset-4 hover:text-fg hover:underline">
              Already did this on another device? Log in
            </Link>
          </div>
          <p className="mt-4 text-micro text-fg-subtle">
            Only your name and Student ID go online, plus the classes you join. Lesson progress stays on this device.
          </p>
        </form>
        <MiniIdCard name={profile.name || 'Student'} studentId={profile.studentId} />
      </Card>
    </div>
  );
}

function MiniIdCard({ name, studentId }: { name: string; studentId?: string }) {
  return (
    <div
      className="rounded-panel p-4 text-on-primary shadow-e2"
      style={{ background: 'linear-gradient(135deg, rgb(var(--primary)), rgb(var(--primary-hover)) 60%, rgb(var(--warn)))' }}
      aria-hidden
    >
      <div className="flex justify-between text-micro font-bold uppercase tracking-widest opacity-90">
        <span>SpeakUp</span>
        <span>Student</span>
      </div>
      <p className="mt-4 truncate font-display text-lead font-bold">{name}</p>
      <p className="font-mono text-label font-semibold tracking-wider">{studentId}</p>
    </div>
  );
}

/* ───────────────────────────── Signed in ───────────────────────────── */

function MyClasses() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const targetLang = useStore((s) => s.profile.targetLang);
  const [classes, setClasses] = useState<MyClassroom[] | null>(null);
  const [live, setLive] = useState<Lecture[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [rooms, lectures] = await Promise.all([listMyClassrooms(), listLiveLectures()]);
      setClasses(rooms);
      setLive(lectures);
    } catch (err) {
      setError((err as Error).message);
      setClasses([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <motion.div variants={staggerParent(3)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Header subtitle="Join a class with a code from your teacher, or start your own and invite friends." />
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn} className="grid gap-4 md:grid-cols-2">
        <JoinCard onJoined={(id) => navigate(`/app/classes/${id}`)} />
        <CreateCard defaultLang={targetLang} onCreated={(id) => navigate(`/app/classes/${id}`)} />
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <h3 className="mb-3 px-1 text-lead font-semibold">Your classes</h3>
        {error && <p className="mb-3 text-label text-danger" role="alert">{error}</p>}
        {classes === null ? (
          <PageLoader label="Loading your classes" className="min-h-[160px]" />
        ) : classes.length === 0 ? (
          <Card className="text-center">
            <p className="text-body font-medium">No classes yet</p>
            <p className="mt-1 text-label text-fg-muted">Join one with a code, or create one above.</p>
          </Card>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {classes.map((c) => {
              const liveNow = live.find((l) => l.classroom_id === c.id);
              const lang = languageByCode(c.language);
              return (
                <li key={c.id}>
                  <Link
                    to={`/app/classes/${c.id}`}
                    className={cn(
                      'group flex h-full flex-col rounded-card p-4 transition-colors',
                      liveNow ? 'border border-danger/40 bg-danger/8' : 'bg-surface/85 hairline hover:border-line-strong',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/12 font-display text-label font-bold uppercase text-primary">
                        {c.language}
                      </span>
                      {liveNow ? (
                        <Badge tone="danger" icon={<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />}>
                          Live now
                        </Badge>
                      ) : (
                        <Badge tone={c.role === 'teacher' ? 'primary' : 'neutral'}>
                          {c.role === 'teacher' ? 'Teacher' : 'Student'}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-3 text-body font-semibold leading-snug">{c.name}</p>
                    <p className="mt-0.5 text-micro text-fg-muted">
                      {lang.name} · {c.members} {c.members === 1 ? 'member' : 'members'}
                    </p>
                    {liveNow && <p className="mt-2 truncate text-micro font-medium text-danger">{liveNow.title}</p>}
                    <span className="mt-auto flex items-center gap-1 pt-4 text-micro font-semibold text-primary">
                      Open class <ArrowRightIcon size={13} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </motion.div>
    </motion.div>
  );
}

function JoinCard({ onJoined }: { onJoined: (id: string) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const id = await joinClassroom(code);
      notify.success('You joined the class', { description: 'Live lectures will show up here.' });
      onJoined(id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <form onSubmit={submit}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-info/12 text-info">
          <UsersIcon size={19} />
        </span>
        <h3 className="mt-3 text-lead font-semibold">Join a class</h3>
        <p className="mt-0.5 text-label text-fg-muted">Enter the 6-character code your teacher shared.</p>
        <div className="mt-4 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            placeholder="e.g. K7MPQ2"
            aria-label="Class code"
            autoCapitalize="characters"
            className={cn(FIELD_CLS, 'font-mono tracking-[0.3em]')}
          />
          <Button type="submit" disabled={code.length !== 6} loading={busy}>
            Join
          </Button>
        </div>
        {error && <p className="mt-2 text-label text-danger" role="alert">{error}</p>}
      </form>
    </Card>
  );
}

function CreateCard({ defaultLang, onCreated }: { defaultLang: string; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [language, setLanguage] = useState(defaultLang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const id = await createClassroom(name, language);
      notify.success(`“${name.trim()}” is ready`, { description: 'Share the class code so friends can join.' });
      onCreated(id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <form onSubmit={submit}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/12 text-primary">
          <SparkIcon size={19} />
        </span>
        <h3 className="mt-3 text-lead font-semibold">Start a class</h3>
        <p className="mt-0.5 text-label text-fg-muted">You’ll be the teacher and get a code to share.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto]">
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 80))}
            placeholder="Class name, e.g. German Tuesdays"
            aria-label="Class name"
            className={FIELD_CLS}
          />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Class language" className={cn(FIELD_CLS, 'cursor-pointer')}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={!name.trim()} loading={busy} icon={<CallIcon size={16} />}>
            Create
          </Button>
        </div>
        {error && <p className="mt-2 text-label text-danger" role="alert">{error}</p>}
      </form>
    </Card>
  );
}
