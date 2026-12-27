-- Alzua-lil-ilm: version 10. Run after 0004. Safe to run twice.
-- Revision tests on words marked before: the teacher hears each word again and
-- records whether it is right now. One row is one test. Only the student's own
-- class teacher can save or remove one; the principal, student and parents see it.
create table if not exists public.mark_tests (
  id          uuid primary key,          -- made on the phone, so a re-send can't count twice
  student_id  uuid not null references public.students(id) on delete cascade,
  tested_on   date not null default current_date,
  results     jsonb not null check (jsonb_typeof(results) = 'array'),  -- [{"k":"2:255:3","ok":true}] surah:ayah:word
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  heard_at    timestamptz not null default now()
);
create index if not exists mark_tests_student on public.mark_tests (student_id, heard_at desc);

alter table public.mark_tests enable row level security;
drop policy if exists "mark tests read"   on public.mark_tests;
drop policy if exists "mark tests insert" on public.mark_tests;
drop policy if exists "mark tests delete" on public.mark_tests;
create policy "mark tests read"   on public.mark_tests for select to authenticated using (public.can_see_student(student_id));
create policy "mark tests insert" on public.mark_tests for insert to authenticated with check (public.is_class_teacher(student_id));
create policy "mark tests delete" on public.mark_tests for delete to authenticated using (public.is_class_teacher(student_id));

revoke all on public.mark_tests from anon, authenticated;
grant select, insert, delete on public.mark_tests to authenticated;
grant select, insert, update, delete on public.mark_tests to service_role;
