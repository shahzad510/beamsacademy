-- Alzua-lil-ilm: version 3. Run after 0001 and 0002.
-- Adds: tarjama and Quran writing to the daily log, attendance (present /
-- absent / leave / holiday), academy holidays and weekly off days for
-- streaks, a demo flag for sample data, and a class "star wall".

-- ---------------------------------------------------------- daily log
alter table public.lessons
  add column if not exists status        text not null default 'present'
      check (status in ('present','absent','leave','holiday')),
  add column if not exists tarjama       text,
  add column if not exists tarjama_grade int check (tarjama_grade between 1 and 4),
  add column if not exists writing_done  boolean,
  add column if not exists writing_grade int check (writing_grade between 1 and 4);

-- ---------------------------------------------------------- demo flag
alter table public.teachers add column if not exists is_demo boolean not null default false;
alter table public.classes  add column if not exists is_demo boolean not null default false;
alter table public.students add column if not exists is_demo boolean not null default false;

-- ---------------------------------------------------------- awards: more kinds
alter table public.awards drop constraint if exists awards_kind_check;
alter table public.awards add constraint awards_kind_check
  check (kind in ('para','hifz_complete','calligraphy','attendance','streak','writing','tarjama','other'));

-- ---------------------------------------------------------- calendar
-- weekly_off: days of the week with no class (0 = Sunday ... 5 = Friday, 6 = Saturday)
create table if not exists public.academy_settings (
  id          int primary key default 1 check (id = 1),
  weekly_off  int[] not null default '{5}',
  updated_at  timestamptz not null default now()
);
insert into public.academy_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.holidays (
  holiday_date date primary key,
  name         text not null
);

alter table public.academy_settings enable row level security;
alter table public.holidays         enable row level security;
drop policy if exists "settings read"  on public.academy_settings;
drop policy if exists "settings write" on public.academy_settings;
drop policy if exists "holidays read"  on public.holidays;
drop policy if exists "holidays write" on public.holidays;
create policy "settings read"  on public.academy_settings for select to authenticated using (public.my_role() not in ('pending','none'));
create policy "settings write" on public.academy_settings for update to authenticated using (public.is_principal()) with check (public.is_principal());
create policy "holidays read"  on public.holidays for select to authenticated using (public.my_role() not in ('pending','none'));
create policy "holidays write" on public.holidays for all    to authenticated using (public.is_principal()) with check (public.is_principal());

grant select, insert, update, delete on public.academy_settings, public.holidays to authenticated, service_role;

-- ---------------------------------------------------------- star wall
-- Classmates' encouragement board. Shows first names only, for one class,
-- to people who belong to that class (its teacher, its students, their
-- parents) and the principal.
create or replace function public.class_wall(cid uuid)
returns table (first_name text, paras_done int, days_present_30 int, lines_30 numeric, awards_30 int, is_me boolean)
language sql stable security definer set search_path = public as $$
  select split_part(s.name, ' ', 1),
         s.paras_done,
         (select count(*)::int from lessons l where l.student_id = s.id and l.status = 'present' and l.lesson_date > current_date - 30),
         (select coalesce(sum(l.lines),0) from lessons l where l.student_id = s.id and l.lesson_date > current_date - 30),
         (select count(*)::int from awards a where a.student_id = s.id and a.awarded_on > current_date - 30),
         exists (select 1 from profiles p where p.id = auth.uid() and p.student_id = s.id)
  from students s
  where s.class_id = cid and s.status = 'active'
    and exists (
      select 1 from profiles p where p.id = auth.uid() and (
        p.role = 'principal'
        or (p.role = 'teacher' and exists (select 1 from classes c where c.id = cid and c.teacher_id = p.teacher_id))
        or (p.role = 'student' and exists (select 1 from students me where me.id = p.student_id and me.class_id = cid))
        or (p.role = 'parent'  and exists (select 1 from parent_students ps join students k on k.id = ps.student_id
                                           where ps.parent_id = p.id and k.class_id = cid))
      ))
$$;
revoke all on function public.class_wall(uuid) from public, anon;
grant execute on function public.class_wall(uuid) to authenticated, service_role;
