-- Alzua-lil-ilm: version 14. Run after 0006, 0009 and 0012. Safe to run twice.
-- 1. A picture for each student and teacher: a photo or one of the drawn avatars.
-- 2. Fee reminders the principal sends to one family or to everyone who has not paid.
-- 3. Decorated announcements (support a student, donations, graduation, Eid ...)
--    and the private "I would like to help" answers to them.
-- 4. The Kohinoor awards: only the principal can give them.

-- ---------------------------------------------------------- 1. pictures
-- 'av:' and a name is a drawn avatar. Anything else is a file in the "people" bucket.
alter table public.students add column if not exists photo text check (char_length(photo) <= 200);
alter table public.teachers add column if not exists photo text check (char_length(photo) <= 200);

-- These are children, so the bucket is private. A photo opens only for the people
-- who may see that student: the principal, the class teacher, the student, the parents.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('people', 'people', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_see_photo(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_principal()
      or (split_part(path, '/', 1) = 'teachers' and public.my_role() in ('teacher','student','parent'))
      or (split_part(path, '/', 1) = 'students' and exists (
            select 1 from students s where s.id::text = split_part(path, '/', 2) and public.can_see_student(s.id)))
$$;
revoke all on function public.can_see_photo(text) from public, anon;
grant execute on function public.can_see_photo(text) to authenticated, service_role;

drop policy if exists "people photos read"   on storage.objects;
drop policy if exists "people photos upload" on storage.objects;
drop policy if exists "people photos delete" on storage.objects;
create policy "people photos read"   on storage.objects for select to authenticated using (bucket_id = 'people' and public.can_see_photo(name));
create policy "people photos upload" on storage.objects for insert to authenticated with check (bucket_id = 'people' and public.is_principal());
create policy "people photos delete" on storage.objects for delete to authenticated using (bucket_id = 'people' and public.is_principal());

-- ---------------------------------------------------------- 2. fee reminders
create table if not exists public.fee_reminders (
  student_id  uuid not null references public.students(id) on delete cascade,
  fee_month   date not null check (extract(day from fee_month) = 1),
  sent_at     timestamptz not null default now(),
  primary key (student_id, fee_month)
);
alter table public.fee_reminders enable row level security;
drop policy if exists "fee reminders principal" on public.fee_reminders;
create policy "fee reminders principal" on public.fee_reminders for all to authenticated
  using (public.is_principal()) with check (public.is_principal());
revoke all on public.fee_reminders from anon, authenticated;
grant select, insert, update, delete on public.fee_reminders to authenticated, service_role;

-- What a family sees: months past the last day to pay (as before), and months the
-- principal sent a reminder for. A month drops off as soon as a screenshot is waiting
-- or the fee is confirmed. No amounts are given out, and only their own children.
create or replace function public.my_fee_notices()
returns table (student_id uuid, fee_month date, due_date date, was_rejected boolean, reminded_at timestamptz)
language sql stable security definer set search_path = public as $$
  with kids as (
    select s.id, s.admission_on from students s where s.status = 'active' and public.is_fee_family(s.id)
  ), clock as (
    select (now() at time zone coalesce((select tz from fee_plans f where f.student_id is null order by f.from_month desc limit 1), 'UTC'))::date as today
  ), months as (
    select (date_trunc('month', c.today) - make_interval(months => n))::date as m, c.today from clock c, generate_series(-3, 11) n
  )
  select k.id, x.m, x.m + (u.due_day - 1),
         exists (select 1 from fee_payments r where r.student_id = k.id and r.fee_month = x.m and r.status = 'rejected'),
         rem.sent_at
  from kids k cross join months x
  cross join lateral (select f.amount, f.due_day from fee_plans f where f.student_id is null and f.from_month <= x.m order by f.from_month desc limit 1) u
  left join lateral (select f.amount from fee_plans f where f.student_id = k.id and f.from_month <= x.m order by f.from_month desc limit 1) o on true
  left join fee_reminders rem on rem.student_id = k.id and rem.fee_month = x.m
  where (x.today > x.m + (u.due_day - 1) or rem.sent_at is not null)
    and (k.admission_on is null or k.admission_on < (x.m + interval '1 month'))
    and not exists (select 1 from fee_payments w where w.student_id = k.id and w.fee_month = x.m and w.status = 'waiting')
    and coalesce((select sum(p.amount) from fee_payments p where p.student_id = k.id and p.fee_month = x.m and p.status = 'confirmed'), 0) < coalesce(o.amount, u.amount)
  order by k.id, x.m
$$;
revoke all on function public.my_fee_notices() from public, anon;
grant execute on function public.my_fee_notices() to authenticated, service_role;

-- ---------------------------------------------------------- 3. decorated announcements
-- design: which layout (empty = a plain announcement). details: what the layout shows,
-- such as an amount, a date or a list of names.
alter table public.announcements add column if not exists design  text  check (design ~ '^[a-z]{2,20}$');
alter table public.announcements add column if not exists details jsonb check (jsonb_typeof(details) = 'object' and length(details::text) <= 4000);
grant insert (design, details) on public.announcements to authenticated;
grant update (design, details) on public.announcements to authenticated;

create or replace function public.announcement_edited() returns trigger
language plpgsql set search_path = public as $$
begin
  if (new.title, new.message, new.roles, new.design, new.details) is distinct from (old.title, old.message, old.roles, old.design, old.details) then
    new.edited_at := now();
  end if;
  return new;
end $$;
revoke all on function public.announcement_edited() from public, anon, authenticated;

-- "I would like to help": one answer from each person for each announcement.
-- Only the principal and the person who sent it can read it.
create or replace function public.can_answer_announcement(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from announcements a where a.id = aid and a.design in ('support','donate') and public.my_role() = any (a.roles))
$$;
revoke all on function public.can_answer_announcement(uuid) from public, anon;
grant execute on function public.can_answer_announcement(uuid) to authenticated, service_role;

create table if not exists public.announcement_offers (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  profile_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  message         text check (char_length(message) <= 500),
  created_at      timestamptz not null default now(),
  primary key (announcement_id, profile_id)
);
alter table public.announcement_offers enable row level security;
drop policy if exists "offers read"   on public.announcement_offers;
drop policy if exists "offers send"   on public.announcement_offers;
drop policy if exists "offers remove" on public.announcement_offers;
create policy "offers read"   on public.announcement_offers for select to authenticated using (profile_id = auth.uid() or public.is_principal());
create policy "offers send"   on public.announcement_offers for insert to authenticated with check (profile_id = auth.uid() and public.can_answer_announcement(announcement_id));
create policy "offers remove" on public.announcement_offers for delete to authenticated using (profile_id = auth.uid() or public.is_principal());
revoke all on public.announcement_offers from anon, authenticated;
grant select, delete on public.announcement_offers to authenticated;
grant insert (announcement_id, message) on public.announcement_offers to authenticated;
grant all on public.announcement_offers to service_role;

-- ---------------------------------------------------------- 4. the principal's awards
create or replace function public.award_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_principal() then return coalesce(new, old); end if;
  if (tg_op <> 'DELETE' and new.title like '%, Kohinoor') or (tg_op <> 'INSERT' and old.title like '%, Kohinoor') then
    raise exception 'Only the principal can give or change a Kohinoor award.';
  end if;
  return coalesce(new, old);
end $$;
revoke all on function public.award_guard() from public, anon, authenticated;
drop trigger if exists award_guard on public.awards;
create trigger award_guard before insert or update or delete on public.awards
  for each row execute function public.award_guard();
