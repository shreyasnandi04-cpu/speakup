import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/*
  Student ID + password login.

  Supabase auth is email-based, so each Student ID maps to a fixed address on
  a reserved, non-routable domain (.invalid can never receive mail). Nothing
  is ever emailed: "Confirm email" is switched off in the Supabase project.
  Students only ever see and type their Student ID.
*/
const STUDENT_EMAIL_DOMAIN = 'students.speakup.invalid';

export function emailForStudentId(studentId: string): string {
  return `${studentId.trim().toLowerCase()}@${STUDENT_EMAIL_DOMAIN}`;
}

export const STUDENT_ID_PATTERN = /^SU-\d{4}-[0-9A-F]{6}$/;

export function normalizeStudentId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/** Turn Supabase's error text into something a student can act on. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'That Student ID and password don’t match.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'This Student ID is already online. Log in with its password instead.';
  if (m.includes('password should be') || m.includes('at least'))
    return 'Use a password of at least 8 characters.';
  if (m.includes('email not confirmed'))
    return 'The SpeakUp project still has “Confirm email” switched on. Turn it off in Supabase → Authentication.';
  if (m.includes('no classroom with that code')) return 'No classroom has that code. Check it with your teacher.';
  if (m.includes('fetch')) return 'Can’t reach the classroom server. Check your connection.';
  return message;
}

function client() {
  if (!supabase) throw new Error('Classrooms are not set up yet.');
  return supabase;
}

/** First time online: the Student ID from registration gets a password. */
export async function activateStudentId(studentId: string, name: string, password: string) {
  const { error } = await client().auth.signUp({
    email: emailForStudentId(studentId),
    password,
    options: { data: { student_id: normalizeStudentId(studentId), name: name.trim() } },
  });
  if (error) throw new Error(friendly(error.message));
}

export async function logInWithStudentId(studentId: string, password: string) {
  const { error } = await client().auth.signInWithPassword({
    email: emailForStudentId(studentId),
    password,
  });
  if (error) throw new Error(friendly(error.message));
  return fetchMe();
}

export async function logOut() {
  await client().auth.signOut();
}

export type CloudStudent = { id: string; student_id: string; name: string };

export async function fetchMe(): Promise<CloudStudent | null> {
  const db = client();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await db.from('students').select('id, student_id, name').eq('id', auth.user.id).single();
  if (error) throw new Error(friendly(error.message));
  return data;
}

/** The signed-in session, kept current. `undefined` while it is loading. */
export function useCloudSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => alive && setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return session;
}

/* ───────────────────────────── Classrooms ───────────────────────────── */

export type Classroom = {
  id: string;
  name: string;
  language: string;
  join_code: string;
  jitsi_room: string;
  owner: string;
  created_at: string;
};

export type Member = {
  role: 'teacher' | 'student';
  joined_at: string;
  student: CloudStudent;
};

export type Lecture = {
  id: string;
  classroom_id: string;
  title: string;
  starts_at: string;
  live: boolean;
  ended_at: string | null;
};

export type MyClassroom = Classroom & { role: 'teacher' | 'student'; members: number };

export async function listMyClassrooms(): Promise<MyClassroom[]> {
  const db = client();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await db
    .from('memberships')
    .select('role, classroom:classrooms(*, memberships(count))')
    .eq('student', auth.user.id)
    .order('joined_at', { ascending: false });
  if (error) throw new Error(friendly(error.message));
  type Row = {
    role: 'teacher' | 'student';
    classroom: (Classroom & { memberships: { count: number }[] }) | null;
  };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.classroom)
    .map((r) => {
      const { memberships, ...room } = r.classroom!;
      return { ...room, role: r.role, members: memberships[0]?.count ?? 1 };
    });
}

/** Every live lecture across the classes you are in (RLS limits it to yours). */
export async function listLiveLectures(): Promise<Lecture[]> {
  const { data, error } = await client()
    .from('lectures')
    .select('id, classroom_id, title, starts_at, live, ended_at')
    .eq('live', true);
  if (error) throw new Error(friendly(error.message));
  return data ?? [];
}

export async function createClassroom(name: string, language: string): Promise<string> {
  const { data, error } = await client().rpc('create_classroom', { p_name: name, p_language: language });
  if (error) throw new Error(friendly(error.message));
  return data as string;
}

export async function joinClassroom(code: string): Promise<string> {
  const { data, error } = await client().rpc('join_classroom', { p_code: code });
  if (error) throw new Error(friendly(error.message));
  return data as string;
}

export async function getClassroom(id: string): Promise<Classroom | null> {
  const { data, error } = await client().from('classrooms').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(friendly(error.message));
  return data;
}

export async function listMembers(classroomId: string): Promise<Member[]> {
  const { data, error } = await client()
    .from('memberships')
    .select('role, joined_at, student:students(id, student_id, name)')
    .eq('classroom_id', classroomId)
    .order('role', { ascending: false })
    .order('joined_at', { ascending: true });
  if (error) throw new Error(friendly(error.message));
  return (data ?? []) as unknown as Member[];
}

export async function listLectures(classroomId: string): Promise<Lecture[]> {
  const { data, error } = await client()
    .from('lectures')
    .select('id, classroom_id, title, starts_at, live, ended_at')
    .eq('classroom_id', classroomId)
    .order('starts_at', { ascending: true });
  if (error) throw new Error(friendly(error.message));
  return data ?? [];
}

export async function scheduleLecture(classroomId: string, title: string, startsAt: Date, live = false) {
  const db = client();
  const { data: auth } = await db.auth.getUser();
  const { error } = await db.from('lectures').insert({
    classroom_id: classroomId,
    title: title.trim(),
    starts_at: startsAt.toISOString(),
    live,
    created_by: auth.user?.id,
  });
  if (error) throw new Error(friendly(error.message));
}

export async function setLectureLive(id: string, live: boolean) {
  const { error } = await client()
    .from('lectures')
    .update(live ? { live: true, ended_at: null } : { live: false, ended_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(friendly(error.message));
}

export async function deleteLecture(id: string) {
  const { error } = await client().from('lectures').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
}

export async function leaveClassroom(classroomId: string) {
  const db = client();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return;
  await removeMember(classroomId, auth.user.id);
}

export async function removeMember(classroomId: string, studentUuid: string) {
  const { error } = await client().from('memberships').delete().eq('classroom_id', classroomId).eq('student', studentUuid);
  if (error) throw new Error(friendly(error.message));
}

export async function deleteClassroom(id: string) {
  const { error } = await client().from('classrooms').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
}

/** Calls `onChange` whenever a lecture in this classroom is added, changed or removed. */
export function subscribeToLectures(classroomId: string, onChange: () => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`lectures:${classroomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'lectures', filter: `classroom_id=eq.${classroomId}` },
      onChange,
    )
    .subscribe();
  return () => {
    void supabase?.removeChannel(channel);
  };
}

/**
 * The lecture opens on meet.jit.si in a new tab: embedded meet.jit.si calls
 * are cut off after five minutes, a full tab is not. The display name is
 * pre-filled so classmates see who is who.
 */
export function jitsiUrl(room: string, displayName: string): string {
  const name = encodeURIComponent(JSON.stringify(displayName));
  return `https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName=${name}&config.prejoinConfig.enabled=true`;
}
