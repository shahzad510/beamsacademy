-- Alzua-lil-ilm: version 5. Run after 0001 to 0004. Safe to run twice.
-- 1. Daily note from the teacher about a child, for the parents.
--    Seen by: the class teacher, the child's parents, the principal. NOT the student.
-- 2. Parent feedback about a teacher. Seen ONLY by the principal.
--    Teachers cannot read it, even through the database directly.

-- ---------------------------------------------------------- daily notes
create table if not exists public.daily_notes (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id) on delete cascade,
  note_date   date not null default current_date,
  note        text not null check (length(note) between 1 and 2000),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  unique (student_id, note_date)
);
create index if not exists daily_notes_student_date on public.daily_notes (student_id, note_date);

-- staff = principal or the child's class teacher; parents of the child
create or replace function public.can_read_daily_note(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_teach_student(sid) or exists (
    select 1 from parent_students ps join profiles p on p.id = ps.parent_id
    where ps.student_id = sid and ps.parent_id = auth.uid() and p.role = 'parent')
$$;
revoke all on function public.can_read_daily_note(uuid) from public, anon;
grant execute on function public.can_read_daily_note(uuid) to authenticated, service_role;

alter table public.daily_notes enable row level security;
drop policy if exists "notes read"   on public.daily_notes;
drop policy if exists "notes insert" on public.daily_notes;
drop policy if exists "notes update" on public.daily_notes;
drop policy if exists "notes delete" on public.daily_notes;
create policy "notes read"   on public.daily_notes for select to authenticated using (public.can_read_daily_note(student_id));
create policy "notes insert" on public.daily_notes for insert to authenticated with check (public.can_teach_student(student_id));
create policy "notes update" on public.daily_notes for update to authenticated using (public.can_teach_student(student_id)) with check (public.can_teach_student(student_id));
create policy "notes delete" on public.daily_notes for delete to authenticated using (public.can_teach_student(student_id));
grant select, insert, update, delete on public.daily_notes to authenticated, service_role;

-- ---------------------------------------------------------- feedback messages
-- Three kinds:
--   parent  -> teacher   : seen by that teacher, the principal and the parent who sent it
--   parent  -> principal : private. Seen only by the principal and the parent who sent it
--   teacher -> principal : private. Seen only by the principal and the teacher who sent it
-- Teachers never see private messages, and never see messages to other teachers.
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  audience    text not null check (audience in ('teacher','principal')),
  teacher_id  uuid references public.teachers(id) on delete cascade,   -- the teacher it is to, or about
  student_id  uuid references public.students(id) on delete set null,  -- the child it is about (parents)
  rating      int check (rating between 1 and 5),
  message     text not null check (length(message) between 1 and 3000),
  created_at  timestamptz not null default now(),
  read_at     timestamptz,                                              -- read by the principal
  check (audience <> 'teacher' or teacher_id is not null)
);
create index if not exists feedback_teacher on public.feedback (teacher_id, audience);

-- Is this the caller's own child, in a class taught by this teacher?
create or replace function public.parent_child_with_teacher(sid uuid, tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p
    join parent_students ps on ps.parent_id = p.id
    join students s on s.id = ps.student_id
    join classes c on c.id = s.class_id
    where p.id = auth.uid() and p.role = 'parent' and s.id = sid and c.teacher_id = tid)
$$;
create or replace function public.is_my_child(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from parent_students ps join profiles p on p.id = ps.parent_id
                 where ps.parent_id = auth.uid() and p.role = 'parent' and ps.student_id = sid)
$$;
create or replace function public.my_teacher_id() returns uuid
language sql stable security definer set search_path = public as $$
  select teacher_id from profiles where id = auth.uid() and role = 'teacher'
$$;
revoke all on function public.parent_child_with_teacher(uuid,uuid), public.is_my_child(uuid), public.my_teacher_id() from public, anon;
grant execute on function public.parent_child_with_teacher(uuid,uuid), public.is_my_child(uuid), public.my_teacher_id() to authenticated, service_role;

alter table public.feedback enable row level security;
drop policy if exists "feedback read"   on public.feedback;
drop policy if exists "feedback send"   on public.feedback;
drop policy if exists "feedback update" on public.feedback;
drop policy if exists "feedback delete" on public.feedback;
create policy "feedback read" on public.feedback for select to authenticated using (
  public.is_principal()
  or sender_id = auth.uid()
  or (audience = 'teacher' and teacher_id = public.my_teacher_id())
);
create policy "feedback send" on public.feedback for insert to authenticated with check (
  sender_id = auth.uid() and read_at is null and (
    -- parent to teacher: about their own child in that teacher's class
    (public.my_role() = 'parent' and audience = 'teacher' and public.parent_child_with_teacher(student_id, teacher_id))
    -- parent to principal, privately: optionally about their child and/or the child's teacher
    or (public.my_role() = 'parent' and audience = 'principal'
        and (student_id is null or public.is_my_child(student_id))
        and (teacher_id is null or (student_id is not null and public.parent_child_with_teacher(student_id, teacher_id))))
    -- teacher to principal, privately
    or (public.my_role() = 'teacher' and audience = 'principal' and student_id is null
        and (teacher_id is null or teacher_id = public.my_teacher_id()))
  ));
create policy "feedback update" on public.feedback for update to authenticated using (public.is_principal()) with check (public.is_principal());
create policy "feedback delete" on public.feedback for delete to authenticated using (public.is_principal());
grant select, insert, update, delete on public.feedback to authenticated, service_role;

-- an earlier draft of this script used another table name; remove it if it exists
drop table if exists public.teacher_feedback;
drop function if exists public.parent_can_rate(uuid);
