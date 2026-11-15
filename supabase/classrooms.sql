-- SpeakUp classrooms: students, classrooms, memberships, lectures.
--
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run more than once.
--
-- Security model (Row Level Security is ON for every table):
--   * You can only see a classroom, its roster and its lectures if you are a
--     member of it.
--   * Creating and joining a classroom go through two functions below, so a
--     join code is the only way in and nobody can add themselves as teacher.
--   * Only the classroom's teacher can schedule, start or end lectures and
--     remove members. Anyone can leave a class they are in.

-- ───────────────────────────── Tables ─────────────────────────────

create table if not exists public.students (
  id          uuid primary key references auth.users (id) on delete cascade,
  student_id  text not null unique check (student_id ~ '^SU-[0-9]{4}-[0-9A-F]{6}$'),
  name        text not null check (char_length(name) between 1 and 80),
  created_at  timestamptz not null default now()
);

create table if not exists public.classrooms (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  language    text not null check (char_length(language) between 2 and 8),
  join_code   text not null unique,
  jitsi_room  text not null unique,
  owner       uuid not null references public.students (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table if not exists public.memberships (
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  student      uuid not null references public.students (id) on delete cascade,
  role         text not null check (role in ('teacher', 'student')),
  joined_at    timestamptz not null default now(),
  primary key (classroom_id, student)
);

create table if not exists public.lectures (
  id           uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  starts_at    timestamptz not null,
  live         boolean not null default false,
  ended_at     timestamptz,
  created_by   uuid references public.students (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists lectures_classroom_idx on public.lectures (classroom_id, starts_at);
create index if not exists memberships_student_idx on public.memberships (student);

-- ───────────────────── Student row on sign-up ─────────────────────
-- The app signs up with the Student ID and name in user metadata; this
-- trigger turns that into the public students row.

create or replace function public.handle_new_student()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.students (id, student_id, name)
  values (
    new.id,
    upper(new.raw_user_meta_data ->> 'student_id'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'Student')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_student();

-- ─────────────────────────── Helpers ───────────────────────────
-- security definer so the policies can check membership without the policy
-- on memberships recursing into itself.

create or replace function public.is_member(c uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from memberships where classroom_id = c and student = auth.uid());
$$;

create or replace function public.is_teacher(c uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from memberships where classroom_id = c and student = auth.uid() and role = 'teacher'
  );
$$;

create or replace function public.shares_class_with(other uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from memberships mine
    join memberships theirs on theirs.classroom_id = mine.classroom_id
    where mine.student = auth.uid() and theirs.student = other
  );
$$;

-- ─────────────────────── Row Level Security ───────────────────────

alter table public.students    enable row level security;
alter table public.classrooms  enable row level security;
alter table public.memberships enable row level security;
alter table public.lectures    enable row level security;

drop policy if exists "students: self or classmates" on public.students;
create policy "students: self or classmates" on public.students
  for select to authenticated
  using (id = auth.uid() or public.shares_class_with(id));

drop policy if exists "students: rename self" on public.students;
create policy "students: rename self" on public.students
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "classrooms: members read" on public.classrooms;
create policy "classrooms: members read" on public.classrooms
  for select to authenticated
  using (public.is_member(id));

drop policy if exists "classrooms: teacher edits" on public.classrooms;
create policy "classrooms: teacher edits" on public.classrooms
  for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "classrooms: teacher deletes" on public.classrooms;
create policy "classrooms: teacher deletes" on public.classrooms
  for delete to authenticated
  using (owner = auth.uid());

drop policy if exists "memberships: members read" on public.memberships;
create policy "memberships: members read" on public.memberships
  for select to authenticated
  using (public.is_member(classroom_id));

drop policy if exists "memberships: leave or remove" on public.memberships;
create policy "memberships: leave or remove" on public.memberships
  for delete to authenticated
  using (
    (student = auth.uid() and role = 'student')
    or (public.is_teacher(classroom_id) and student <> auth.uid())
  );

drop policy if exists "lectures: members read" on public.lectures;
create policy "lectures: members read" on public.lectures
  for select to authenticated
  using (public.is_member(classroom_id));

drop policy if exists "lectures: teacher inserts" on public.lectures;
create policy "lectures: teacher inserts" on public.lectures
  for insert to authenticated
  with check (public.is_teacher(classroom_id) and created_by = auth.uid());

drop policy if exists "lectures: teacher updates" on public.lectures;
create policy "lectures: teacher updates" on public.lectures
  for update to authenticated
  using (public.is_teacher(classroom_id)) with check (public.is_teacher(classroom_id));

drop policy if exists "lectures: teacher deletes" on public.lectures;
create policy "lectures: teacher deletes" on public.lectures
  for delete to authenticated
  using (public.is_teacher(classroom_id));

-- ─────────────────────── Create / join (RPC) ───────────────────────

create or replace function public.create_classroom(p_name text, p_language text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  new_id uuid;
  code   text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- 6 characters, no look-alikes (0/O, 1/I/L).
  loop
    code := (
      select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
      from generate_series(1, 6)
    );
    exit when not exists (select 1 from classrooms where join_code = code);
  end loop;

  insert into classrooms (name, language, join_code, jitsi_room, owner)
  values (
    trim(p_name),
    p_language,
    code,
    'SpeakUp-' || replace(gen_random_uuid()::text, '-', ''),
    auth.uid()
  )
  returning id into new_id;

  insert into memberships (classroom_id, student, role) values (new_id, auth.uid(), 'teacher');
  return new_id;
end;
$$;

create or replace function public.join_classroom(p_code text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  target uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into target from classrooms where join_code = upper(trim(p_code));
  if target is null then raise exception 'no classroom with that code'; end if;
  insert into memberships (classroom_id, student, role)
  values (target, auth.uid(), 'student')
  on conflict do nothing;
  return target;
end;
$$;

revoke all on function public.create_classroom(text, text) from public, anon;
revoke all on function public.join_classroom(text) from public, anon;
grant execute on function public.create_classroom(text, text) to authenticated;
grant execute on function public.join_classroom(text) to authenticated;

-- ─────────────────────── Live updates ───────────────────────
-- Lectures going live show up for every member without a refresh.

do $$
begin
  alter publication supabase_realtime add table public.lectures;
exception when duplicate_object then null;
end;
$$;
