import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { PageLoader } from '../components/ui/Loader';
import { ArrowLeftIcon, CallIcon, CheckIcon, ClockIcon, CloseIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { languageByCode } from '../engine/content';
import {
  deleteClassroom,
  deleteLecture,
  fetchMe,
  getClassroom,
  jitsiUrl,
  leaveClassroom,
  listLectures,
  listMembers,
  removeMember,
  scheduleLecture,
  setLectureLive,
  subscribeToLectures,
  useCloudSession,
  type Classroom,
  type CloudStudent,
  type Lecture,
  type Member,
} from '../lib/cloud';
import { cn } from '../lib/cn';
import { cloudConfigured } from '../lib/supabase';
import { notify } from '../lib/notify';

const FIELD_CLS =
  'w-full rounded-card bg-surface px-4 py-3 text-body text-fg outline-none hairline transition-colors placeholder:text-fg-subtle focus-visible:border-primary';

/**
 * One class: what's live, what's coming up, and who's in it.
 *
 * Lectures update live for everyone (Supabase realtime), so when the teacher
 * presses Start, every open copy of this page shows "Live now" and a Join
 * button that opens the class's Jitsi room in a new tab.
 */
export function ClassroomScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const session = useCloudSession();

  const [room, setRoom] = useState<Classroom | null | undefined>(undefined);
  const [me, setMe] = useState<CloudStudent | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [error, setError] = useState('');

  const loadLectures = useCallback(async () => {
    try {
      setLectures(await listLectures(id));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [id]);

  const load = useCallback(async () => {
    try {
      const [r, who, m] = await Promise.all([getClassroom(id), fetchMe(), listMembers(id)]);
      setRoom(r);
      setMe(who);
      setMembers(m);
      await loadLectures();
    } catch (err) {
      setError((err as Error).message);
      setRoom(null);
    }
  }, [id, loadLectures]);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  useEffect(() => (session ? subscribeToLectures(id, () => void loadLectures()) : undefined), [id, session, loadLectures]);

  const isTeacher = !!room && !!me && room.owner === me.id;
  const live = lectures.find((l) => l.live);

  /*
    When a lecture goes live while a student has the class open, tell them
    with a toast that can join straight away. The first load doesn't count:
    a lecture that was already live is shown by the banner.
  */
  const seenLive = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!room || !me) return;
    const liveId = live?.id ?? null;
    if (seenLive.current === undefined) {
      seenLive.current = liveId;
      return;
    }
    if (liveId && liveId !== seenLive.current && !isTeacher) {
      const url = jitsiUrl(room.jitsi_room, `${me.name} (${me.student_id})`);
      notify.info('Your lecture is live', {
        description: live!.title,
        duration: 15000,
        action: { label: 'Join now', onClick: () => window.open(url, '_blank', 'noopener') },
      });
    }
    seenLive.current = liveId;
  }, [live, room, me, isTeacher]);
  const now = Date.now();
  const upcoming = useMemo(
    () => lectures.filter((l) => !l.live && !l.ended_at && new Date(l.starts_at).getTime() > now - 2 * 3600_000),
    [lectures, now],
  );
  const past = lectures.filter((l) => l.ended_at);

  if (!cloudConfigured || session === null) {
    return (
      <Card className="max-w-xl">
        <p className="text-body font-medium">Log in to open this class.</p>
        <Button className="mt-4" onClick={() => navigate('/app/classes')}>
          Go to Classes
        </Button>
      </Card>
    );
  }
  if (room === undefined) return <PageLoader label="Opening class" />;
  if (room === null) {
    return (
      <Card className="max-w-xl">
        <p className="text-body font-medium">This class isn’t available.</p>
        <p className="mt-1 text-label text-fg-muted">{error || 'It was deleted, or you are no longer a member.'}</p>
        <Button className="mt-4" onClick={() => navigate('/app/classes')}>
          Back to Classes
        </Button>
      </Card>
    );
  }

  const myName = me ? `${me.name} (${me.student_id})` : 'Student';
  const url = jitsiUrl(room.jitsi_room, myName);
  const joinLive = () => window.open(url, '_blank', 'noopener');
  /*
    Browsers block a tab opened after an await, so going live opens a blank
    tab on the click itself and points it at the room once the lecture is
    saved. If saving fails, the blank tab is closed again.
  */
  const goLive = async (save: () => Promise<void>) => {
    const tab = window.open('about:blank', '_blank');
    try {
      await save();
      await loadLectures();
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      }
    } catch (err) {
      tab?.close();
      throw err;
    }
  };
  const lang = languageByCode(room.language);

  return (
    <motion.div variants={staggerParent(4)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Link to="/app/classes" className="inline-flex items-center gap-1.5 text-label font-medium text-fg-muted hover:text-fg">
          <ArrowLeftIcon size={15} /> All classes
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isTeacher ? 'primary' : 'neutral'}>{isTeacher ? 'You teach this class' : 'Student'}</Badge>
              <span className="text-micro text-fg-subtle">
                {lang.name} · {members.length} {members.length === 1 ? 'member' : 'members'}
              </span>
            </div>
            <h2 className="mt-2 text-headline font-bold tracking-tight">{room.name}</h2>
          </div>
          <JoinCode code={room.join_code} />
        </div>
      </motion.div>

      {error && <p className="text-label text-danger" role="alert">{error}</p>}

      {/* Live now */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        {live ? (
          <Card padded={false} className="relative overflow-hidden border-danger/40">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-danger/12 via-transparent to-primary/8" aria-hidden />
            <div className="relative flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
              <div className="min-w-0">
                <Badge tone="danger" icon={<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />}>
                  Live now
                </Badge>
                <h3 className="mt-2 text-title font-bold">{live.title}</h3>
                <p className="mt-0.5 text-label text-fg-muted">
                  Opens in a new tab on Jitsi, with your name and Student ID filled in.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button size="lg" onClick={joinLive} icon={<CallIcon size={18} />}>
                  Join lecture
                </Button>
                {isTeacher && (
                  <Button
                    size="lg"
                    variant="danger"
                    onClick={() =>
                      void setLectureLive(live.id, false)
                        .then(loadLectures)
                        .then(() => notify.info('Lecture ended', { description: live.title }))
                    }
                  >
                    End lecture
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ) : isTeacher ? (
          <StartLecture
            onStart={(title) => goLive(() => scheduleLecture(room.id, title, new Date(), true))}
          />
        ) : (
          <Card className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-elevated text-fg-subtle hairline">
              <CallIcon size={18} />
            </span>
            <p className="text-label text-fg-muted">
              No lecture is live right now. When your teacher starts one, a Join button appears here.
            </p>
          </Card>
        )}
      </motion.div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Lectures */}
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <Card>
            <CardHeader title="Lectures" subtitle={upcoming.length ? 'Coming up' : 'Nothing scheduled yet.'} />
            {upcoming.length > 0 && (
              <ul className="flex flex-col gap-2">
                {upcoming.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-card bg-elevated/70 px-3.5 py-3 hairline">
                    <DateTile iso={l.starts_at} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-label font-semibold">{l.title}</p>
                      <p className="flex items-center gap-1 text-micro text-fg-muted">
                        <ClockIcon size={11} />
                        {new Date(l.starts_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {isTeacher && (
                      <div className="flex shrink-0 gap-1.5">
                        <Button size="sm" onClick={() => void goLive(() => setLectureLive(l.id, true)).catch((err) => setError((err as Error).message))} disabled={!!live}>
                          Start
                        </Button>
                        <button
                          type="button"
                          onClick={() => void deleteLecture(l.id).then(loadLectures)}
                          aria-label={`Delete ${l.title}`}
                          className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-fg-subtle transition-colors hover:bg-bg hover:text-danger"
                        >
                          <CloseIcon size={15} />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isTeacher && <ScheduleForm onSchedule={async (t, at) => { await scheduleLecture(room.id, t, at); await loadLectures(); }} />}
            {past.length > 0 && (
              <p className="mt-4 flex items-center gap-1.5 text-micro text-fg-subtle">
                <CheckIcon size={12} /> {past.length} past {past.length === 1 ? 'lecture' : 'lectures'}
              </p>
            )}
          </Card>
        </motion.div>

        {/* Roster */}
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <Card>
            <CardHeader title="Class roster" subtitle="Everyone joins with their Student ID." />
            <ul className="flex flex-col gap-1.5">
              {members.map((m) => (
                <li key={m.student.id} className="flex items-center gap-3 rounded-card px-2.5 py-2 hover:bg-elevated/60">
                  <span
                    className={cn(
                      'grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-label font-bold',
                      m.role === 'teacher' ? 'bg-primary text-on-primary' : 'bg-elevated text-fg-muted hairline',
                    )}
                    aria-hidden
                  >
                    {m.student.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label font-semibold">
                      {m.student.name}
                      {me?.id === m.student.id && <span className="ml-1.5 font-normal text-fg-subtle">(you)</span>}
                    </p>
                    <p className="font-mono text-micro text-fg-subtle">{m.student.student_id}</p>
                  </div>
                  {m.role === 'teacher' ? (
                    <Badge tone="primary">Teacher</Badge>
                  ) : (
                    isTeacher && (
                      <button
                        type="button"
                        onClick={() => void removeMember(room.id, m.student.id).then(load)}
                        className="cursor-pointer rounded-pill px-2.5 py-1 text-micro font-medium text-fg-subtle hover:bg-danger/10 hover:text-danger"
                      >
                        Remove
                      </button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </Card>
          <DangerZone
            isTeacher={isTeacher}
            onConfirm={async () => {
              if (isTeacher) await deleteClassroom(room.id);
              else await leaveClassroom(room.id);
              navigate('/app/classes');
            }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

function JoinCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-card bg-surface/90 py-2 pl-4 pr-2 hairline">
      <div>
        <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">Class code</p>
        <p className="font-mono text-title font-bold tracking-[0.25em] text-primary">{code}</p>
      </div>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          void navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            notify.success('Class code copied', { description: `${code} — send it to your friends.` });
            window.setTimeout(() => setCopied(false), 1600);
          })
        }
      >
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface text-center leading-none hairline">
      <span>
        <span className="block text-[10px] font-semibold uppercase text-primary">
          {d.toLocaleDateString(undefined, { month: 'short' })}
        </span>
        <span className="tnum block font-display text-label font-bold">{d.getDate()}</span>
      </span>
    </span>
  );
}

function StartLecture({ onStart }: { onStart: (title: string) => Promise<void> }) {
  const [title, setTitle] = useState(
    () => `Lecture · ${new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onStart(title.trim() || 'Lecture');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1">
          <span className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">Start a lecture now</span>
          <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 120))} className={FIELD_CLS} />
        </label>
        <Button type="submit" size="lg" loading={busy} icon={<CallIcon size={18} />}>
          Go live
        </Button>
      </form>
      <p className="mt-3 text-micro text-fg-subtle">
        Opens the class’s Jitsi room in a new tab. The first time, Jitsi asks the teacher to sign in
        (Google or GitHub) to open the room; students don’t need to.
      </p>
      {error && <p className="mt-2 text-label text-danger" role="alert">{error}</p>}
    </Card>
  );
}

function ScheduleForm({ onSchedule }: { onSchedule: (title: string, at: Date) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [at, setAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const when = new Date(at);
    if (Number.isNaN(when.getTime())) return setError('Pick a date and time.');
    setBusy(true);
    try {
      await onSchedule(title, when);
      setTitle('');
      setAt('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="mt-4 border-t border-line/70 pt-4">
      <p className="mb-2 text-micro font-semibold uppercase tracking-widest text-fg-subtle">Schedule a lecture</p>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 120))} placeholder="Topic, e.g. Past tense" aria-label="Lecture topic" className={FIELD_CLS} />
        <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} aria-label="Lecture date and time" className={cn(FIELD_CLS, 'sm:w-[220px]')} />
      </div>
      <Button type="submit" size="sm" className="mt-2" disabled={!title.trim() || !at} loading={busy}>
        Add to schedule
      </Button>
      {error && <p className="mt-2 text-label text-danger" role="alert">{error}</p>}
    </form>
  );
}

function DangerZone({ isTeacher, onConfirm }: { isTeacher: boolean; onConfirm: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
      {asking ? (
        <>
          <span className="text-label text-fg-muted">
            {isTeacher ? 'Delete this class for everyone? This can’t be undone.' : 'Leave this class?'}
          </span>
          <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={busy}
            onClick={() => {
              setBusy(true);
              void onConfirm().finally(() => setBusy(false));
            }}
          >
            {isTeacher ? 'Delete class' : 'Leave'}
          </Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setAsking(true)}>
          {isTeacher ? 'Delete class' : 'Leave class'}
        </Button>
      )}
    </div>
  );
}
