-- Alzua-lil-ilm 0015. Run after 0010. Safe to run more than once.
-- * The principal can listen to any student and mark words, like the class teacher.
-- * Every recitation keeps who listened. The database writes that itself from the
--   signed-in account, so nobody can save one in the principal's name.
-- * A recitation can be a test, and has a grade.
-- * When the teacher and the principal both hear the same lesson on one day, its
--   mistakes count once (the teacher's), so a check by the principal never makes
--   the day look worse. A test is shown on its own and never adds to the day's count.
alter table public.recitations add column if not exists heard_role text not null default 'teacher';
alter table public.recitations add column if not exists grade int check (grade between 1 and 4);
alter table public.mark_tests  add column if not exists heard_role text not null default 'teacher';
alter table public.recitations drop constraint if exists recitations_session_check;
alter table public.recitations add  constraint recitations_session_check check (session in ('sabaq','sabqi','manzil','test'));
create index if not exists recitations_day on public.recitations (student_id, lesson_date);

create or replace function public.sign_listener() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- a restore or the SQL editor
  new.created_by := auth.uid();
  new.heard_role := case when public.is_principal() then 'principal' else 'teacher' end;
  return new;
end $$;
drop trigger if exists sign_listener on public.recitations;
drop trigger if exists sign_listener on public.mark_tests;
create trigger sign_listener before insert on public.recitations for each row execute function public.sign_listener();
create trigger sign_listener before insert on public.mark_tests  for each row execute function public.sign_listener();

-- Who may listen, and who may change what was saved: the principal always, the
-- class teacher for everything except what the principal heard.
create or replace function public.can_listen(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_principal() or public.is_class_teacher(sid)
$$;
create or replace function public.can_change_heard(sid uuid, heard_by text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_principal() or (heard_by <> 'principal' and public.is_class_teacher(sid))
$$;

drop policy if exists "recitations insert" on public.recitations;
drop policy if exists "recitations delete" on public.recitations;
drop policy if exists "marks insert"       on public.word_marks;
drop policy if exists "marks delete"       on public.word_marks;
drop policy if exists "mark tests insert"  on public.mark_tests;
drop policy if exists "mark tests delete"  on public.mark_tests;
create policy "recitations insert" on public.recitations for insert to authenticated with check (public.can_listen(student_id));
create policy "recitations delete" on public.recitations for delete to authenticated using (public.can_change_heard(student_id, heard_role));
create policy "marks insert"       on public.word_marks for insert to authenticated with check (
  exists (select 1 from public.recitations r where r.id = recitation_id and public.can_change_heard(r.student_id, r.heard_role)));
create policy "marks delete"       on public.word_marks for delete to authenticated using (
  exists (select 1 from public.recitations r where r.id = recitation_id and public.can_change_heard(r.student_id, r.heard_role)));
create policy "mark tests insert"  on public.mark_tests for insert to authenticated with check (public.can_listen(student_id));
create policy "mark tests delete"  on public.mark_tests for delete to authenticated using (public.can_change_heard(student_id, heard_role));

-- The day's mistakes from everything heard on the Quran: for each lesson the
-- teacher's listening, or the principal's when the teacher has not heard it.
create or replace function public.heard_counts(sid uuid, d date, out m int, out a int)
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(r.mistakes), 0)::int, coalesce(sum(r.atkan), 0)::int
  from recitations r
  where r.student_id = sid and r.lesson_date = d and r.session <> 'test'
    and (r.heard_role <> 'principal' or not exists (
      select 1 from recitations t where t.student_id = sid and t.lesson_date = d and t.session = r.session and t.heard_role <> 'principal'))
$$;

create or replace function public.save_recitation(r jsonb) returns boolean
language plpgsql security invoker set search_path = public as $$
declare
  rid uuid := (r->>'id')::uuid;
  sid uuid := (r->>'student_id')::uuid;
  d   date := (r->>'lesson_date')::date;
  ses text := r->>'session';
  g   int  := (r->>'grade')::int;
  boss boolean := public.is_principal();
  m int; a int; was record; now_ record;
begin
  if not public.can_listen(sid) then raise exception 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext(sid::text || d::text)); -- two people saving the same day take turns

  select count(*) filter (where x->>'kind' in ('mistake','tajweed')), count(*) filter (where x->>'kind' = 'atkan')
    into m, a from jsonb_array_elements(coalesce(r->'marks','[]'::jsonb)) x;
  select * into was from public.heard_counts(sid, d);

  insert into recitations (id, student_id, lesson_date, session, from_page, to_page, mistakes, atkan, grade, heard_at)
  values (rid, sid, d, ses, (r->>'from_page')::int, (r->>'to_page')::int, m, a, g, coalesce((r->>'heard_at')::timestamptz, now()))
  on conflict (id) do nothing;
  if not found then return false; end if;

  insert into word_marks (recitation_id, student_id, surah, ayah, word, page, kind, note)
  select rid, sid, (x->>'surah')::int, (x->>'ayah')::int, (x->>'word')::int, (x->>'page')::int, x->>'kind', nullif(x->>'note','')
  from jsonb_array_elements(coalesce(r->'marks','[]'::jsonb)) x;

  if ses = 'test' then return true; end if;        -- a test stands on its own

  select * into now_ from public.heard_counts(sid, d);
  insert into lessons as l (student_id, lesson_date, status, mistakes, atkan) values (sid, d, 'present', now_.m, now_.a)
  on conflict (student_id, lesson_date) do update
    set status = 'present', mistakes = greatest(0, coalesce(l.mistakes,0) + now_.m - was.m), atkan = greatest(0, coalesce(l.atkan,0) + now_.a - was.a);
  -- The grade goes to the day's lesson. The principal's fills an empty place only; the teacher's own grade stays.
  if g is not null then
    update lessons l set
      sabaq_grade  = case when ses = 'sabaq'  and not (boss and l.sabaq_grade  is not null) then g else l.sabaq_grade  end,
      sabqi_grade  = case when ses = 'sabqi'  and not (boss and l.sabqi_grade  is not null) then g else l.sabqi_grade  end,
      manzil_grade = case when ses = 'manzil' and not (boss and l.manzil_grade is not null) then g else l.manzil_grade end
    where l.student_id = sid and l.lesson_date = d;
  end if;
  -- Which ayat were read, from the pages, when nobody has written them.
  if r->'portion' ? 'from' and r->'portion' ? 'to' then
    update lessons l set portions = coalesce(l.portions, '{}'::jsonb) || jsonb_build_object(ses, r->'portion')
    where l.student_id = sid and l.lesson_date = d and not coalesce(l.portions, '{}'::jsonb) ? ses;
  end if;
  return true;
end $$;

create or replace function public.delete_recitation(rid uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare x recitations; was record; now_ record;
begin
  select * into x from recitations where id = rid;
  if x.id is null then raise exception 'not found or not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext(x.student_id::text || x.lesson_date::text));
  select * into was from public.heard_counts(x.student_id, x.lesson_date);
  delete from recitations where id = rid;
  if not found then raise exception 'not found or not allowed'; end if;
  select * into now_ from public.heard_counts(x.student_id, x.lesson_date);
  update lessons set mistakes = greatest(0, coalesce(mistakes,0) + now_.m - was.m), atkan = greatest(0, coalesce(atkan,0) + now_.a - was.a)
  where student_id = x.student_id and lesson_date = x.lesson_date and x.session <> 'test';
end $$;

create or replace function public.change_mark(rid uuid, s int, a int, w int, new_kind text, new_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r recitations; old text; was record; now_ record;
begin
  select * into r from recitations where id = rid for update;
  if r.id is null or not public.can_change_heard(r.student_id, r.heard_role) then raise exception 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext(r.student_id::text || r.lesson_date::text));
  select kind into old from word_marks where recitation_id = rid and surah = s and ayah = a and word = w;
  if old is null then raise exception 'mark not found'; end if;
  select * into was from public.heard_counts(r.student_id, r.lesson_date);
  if new_kind is null then
    delete from word_marks where recitation_id = rid and surah = s and ayah = a and word = w;
  else
    update word_marks set kind = new_kind, note = nullif(new_note,'') where recitation_id = rid and surah = s and ayah = a and word = w;
  end if;
  update recitations set
    atkan    = atkan    + (case when new_kind = 'atkan' then 1 else 0 end) - (case when old = 'atkan' then 1 else 0 end),
    mistakes = mistakes + (case when new_kind in ('mistake','tajweed') then 1 else 0 end) - (case when old in ('mistake','tajweed') then 1 else 0 end)
  where id = rid;
  select * into now_ from public.heard_counts(r.student_id, r.lesson_date);
  update lessons set mistakes = greatest(0, coalesce(mistakes,0) + now_.m - was.m), atkan = greatest(0, coalesce(atkan,0) + now_.a - was.a)
  where student_id = r.student_id and lesson_date = r.lesson_date and r.session <> 'test';
end $$;

revoke all on function public.sign_listener(), public.can_listen(uuid), public.can_change_heard(uuid, text), public.heard_counts(uuid, date) from public, anon;
grant execute on function public.can_listen(uuid), public.can_change_heard(uuid, text), public.heard_counts(uuid, date) to authenticated, service_role;
