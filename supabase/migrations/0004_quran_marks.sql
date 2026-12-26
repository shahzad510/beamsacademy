-- Alzua-lil-ilm: version 4. Run after 0003.
-- Adds: recitations heard on the 16-line Quran, and the words marked in them.
-- A mark is tied to surah + ayah + word number, never to a place on a page,
-- so it stays right even if another print is used later.

create table if not exists public.recitations (
  id           uuid primary key,            -- made on the phone, so a re-send can't count twice
  student_id   uuid not null references public.students(id) on delete cascade,
  lesson_date  date not null default current_date,
  session      text not null check (session in ('sabaq','sabqi','manzil')),
  from_page    int  not null check (from_page between 1 and 2000),
  to_page      int  not null check (to_page between 1 and 2000),
  mistakes     int  not null default 0,     -- words marked mistake or tajweed
  atkan        int  not null default 0,     -- words marked as a stop
  created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  heard_at     timestamptz not null default now(),
  check (to_page >= from_page),
  unique (id, student_id)
);
create index if not exists recitations_student on public.recitations (student_id, heard_at desc);

create table if not exists public.word_marks (
  recitation_id uuid not null,
  student_id    uuid not null,
  surah         int  not null check (surah between 1 and 114),
  ayah          int  not null check (ayah between 1 and 286),
  word          int  not null check (word between 1 and 200),
  page          int  not null,
  kind          text not null check (kind in ('mistake','atkan','tajweed')),
  note          text check (length(note) <= 300),
  primary key (recitation_id, surah, ayah, word),
  foreign key (recitation_id, student_id) references public.recitations (id, student_id) on delete cascade
);
create index if not exists word_marks_student on public.word_marks (student_id);

alter table public.recitations enable row level security;
alter table public.word_marks  enable row level security;

drop policy if exists "recitations read"   on public.recitations;
drop policy if exists "recitations insert" on public.recitations;
drop policy if exists "recitations delete" on public.recitations;
drop policy if exists "marks read"         on public.word_marks;
drop policy if exists "marks insert"       on public.word_marks;
drop policy if exists "marks delete"       on public.word_marks;
create policy "recitations read"   on public.recitations for select to authenticated using (public.can_see_student(student_id));
create policy "recitations insert" on public.recitations for insert to authenticated with check (public.can_teach_student(student_id));
create policy "recitations delete" on public.recitations for delete to authenticated using (public.can_teach_student(student_id));
create policy "marks read"         on public.word_marks for select to authenticated using (public.can_see_student(student_id));
create policy "marks insert"       on public.word_marks for insert to authenticated with check (public.can_teach_student(student_id));
create policy "marks delete"       on public.word_marks for delete to authenticated using (public.can_teach_student(student_id));

revoke all on public.recitations, public.word_marks from anon;
grant select, insert, delete on public.recitations, public.word_marks to authenticated;
grant select, insert, update, delete on public.recitations, public.word_marks to service_role;

-- Saves one recitation, its marks, and adds the counts to that day's lesson,
-- all together or not at all. Sending the same recitation again does nothing.
-- Runs with the caller's own rights, so the rules above still decide who may.
create or replace function public.save_recitation(r jsonb) returns boolean
language plpgsql security invoker set search_path = public as $$
declare
  rid uuid := (r->>'id')::uuid;
  sid uuid := (r->>'student_id')::uuid;
  d   date := (r->>'lesson_date')::date;
  m int; a int;
begin
  if not public.can_teach_student(sid) then raise exception 'not allowed'; end if;

  select count(*) filter (where x->>'kind' in ('mistake','tajweed')), count(*) filter (where x->>'kind' = 'atkan')
    into m, a from jsonb_array_elements(coalesce(r->'marks','[]'::jsonb)) x;

  insert into recitations (id, student_id, lesson_date, session, from_page, to_page, mistakes, atkan, heard_at)
  values (rid, sid, d, r->>'session', (r->>'from_page')::int, (r->>'to_page')::int, m, a, coalesce((r->>'heard_at')::timestamptz, now()))
  on conflict (id) do nothing;
  if not found then return false; end if;

  insert into word_marks (recitation_id, student_id, surah, ayah, word, page, kind, note)
  select rid, sid, (x->>'surah')::int, (x->>'ayah')::int, (x->>'word')::int, (x->>'page')::int, x->>'kind', nullif(x->>'note','')
  from jsonb_array_elements(coalesce(r->'marks','[]'::jsonb)) x;

  insert into lessons (student_id, lesson_date, status, mistakes, atkan) values (sid, d, 'present', m, a)
  on conflict (student_id, lesson_date) do update
    set status = 'present', mistakes = coalesce(lessons.mistakes,0) + m, atkan = coalesce(lessons.atkan,0) + a;
  return true;
end $$;

-- Removes a recitation saved by mistake and takes its counts back off the lesson.
create or replace function public.delete_recitation(rid uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare x recitations;
begin
  delete from recitations where id = rid returning * into x;
  if x.id is null then raise exception 'not found or not allowed'; end if;
  update lessons set mistakes = greatest(0, coalesce(mistakes,0) - x.mistakes), atkan = greatest(0, coalesce(atkan,0) - x.atkan)
  where student_id = x.student_id and lesson_date = x.lesson_date;
end $$;

revoke all on function public.save_recitation(jsonb), public.delete_recitation(uuid) from public, anon;
grant execute on function public.save_recitation(jsonb), public.delete_recitation(uuid) to authenticated, service_role;
