-- Alzua-lil-ilm: version 6. Run after 0001 to 0005. Safe to run twice.
-- Fees: parents and students send a screenshot of the fee they paid.
--   The principal sees everything and confirms or rejects each one.
--   A sender sees only what they sent themselves, with its status.
--   Teachers and other families see nothing, even through the database directly.
-- Screenshots can show bank details, so they are kept in a PRIVATE bucket.

-- ---------------------------------------------------------- how much is due (principal only)
-- student_id empty = the usual fee for everyone. Otherwise a special fee for one student.
-- A row counts from from_month until a later row replaces it, so changing the
-- fee never changes months that are already past.
create table if not exists public.fee_plans (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid references public.students(id) on delete cascade,
  from_month  date not null check (extract(day from from_month) = 1),
  amount      numeric(12,2) check (amount >= 0),            -- 0 = free. Empty (student only) = back to the usual fee
  due_day     int check (due_day between 1 and 28),         -- usual fee only
  tz          text not null default 'UTC',                  -- the principal's time zone, so "late" starts at their midnight
  note        text check (length(note) <= 500),             -- private to the principal
  updated_at  timestamptz not null default now(),
  check (student_id is not null or (amount is not null and due_day is not null)),
  unique nulls not distinct (student_id, from_month)
);

-- ---------------------------------------------------------- payments
create table if not exists public.fee_payments (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id) on delete cascade,
  fee_month   date not null check (extract(day from fee_month) = 1),
  amount      numeric(12,2) not null check (amount > 0),
  method      text check (length(method) <= 60),
  paid_on     date,                                         -- as typed by the sender
  note        text check (length(note) <= 500),
  image_path  text unique,                                  -- file in the private "fee-proofs" bucket
  status      text not null default 'waiting' check (status in ('waiting','confirmed','rejected')),
  reason      text check (length(reason) <= 500),           -- shown to the sender
  sent_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  sent_at     timestamptz not null default now(),           -- the real time it arrived; decides "late"
  decided_at  timestamptz
);
create index if not exists fee_payments_month   on public.fee_payments (fee_month, student_id);
create index if not exists fee_payments_sender  on public.fee_payments (sent_by);

-- ---------------------------------------------------------- who is family
-- True only for the student's own login or a linked parent. Never for a teacher.
create or replace function public.is_fee_family(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p where p.id = auth.uid() and (
      (p.role = 'student' and p.student_id = sid)
      or (p.role = 'parent' and exists (
            select 1 from parent_students ps where ps.parent_id = p.id and ps.student_id = sid))))
$$;

-- Files are named  student id / sender id / random name.
-- True when the file is in the caller's own folder for their own child.
create or replace function public.is_my_fee_file(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select split_part(path, '/', 2) = auth.uid()::text
     and exists (select 1 from students s where s.id::text = split_part(path, '/', 1) and public.is_fee_family(s.id))
$$;
revoke all on function public.is_fee_family(uuid), public.is_my_fee_file(text) from public, anon;
grant execute on function public.is_fee_family(uuid), public.is_my_fee_file(text) to authenticated, service_role;

-- The database fills in who sent it, when, and the status. The app can't fake them.
create or replace function public.fee_payment_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;            -- SQL Editor or server
  if tg_op = 'INSERT' then
    new.sent_by := auth.uid();
    new.sent_at := now();
    if not public.is_principal() then new.status := 'waiting'; new.reason := null; end if;
    new.decided_at := case when new.status = 'waiting' then null else now() end;
  else
    new.sent_by := old.sent_by; new.sent_at := old.sent_at;
    new.student_id := old.student_id; new.image_path := old.image_path;
    if new.status is distinct from old.status then
      new.decided_at := case when new.status = 'waiting' then null else now() end;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.fee_payment_guard() from public, anon, authenticated;
drop trigger if exists fee_payment_guard on public.fee_payments;
create trigger fee_payment_guard before insert or update on public.fee_payments
  for each row execute function public.fee_payment_guard();

-- ---------------------------------------------------------- late reminders
-- For the signed-in family only: which of their own children's months are past
-- the last day to pay. A month drops off as soon as a screenshot is waiting for
-- the principal, or the fee is fully confirmed. No amounts are given out.
create or replace function public.my_fee_reminders()
returns table (student_id uuid, fee_month date, due_date date, was_rejected boolean)
language sql stable security definer set search_path = public as $$
  with kids as (
    select s.id, s.admission_on from students s where s.status = 'active' and public.is_fee_family(s.id)
  ), clock as (
    select (now() at time zone coalesce((select tz from fee_plans f where f.student_id is null order by f.from_month desc limit 1), 'UTC'))::date as today
  ), months as (
    select (date_trunc('month', c.today) - make_interval(months => n))::date as m, c.today from clock c, generate_series(0, 11) n
  )
  select k.id, x.m, x.m + (u.due_day - 1),
         exists (select 1 from fee_payments r where r.student_id = k.id and r.fee_month = x.m and r.status = 'rejected')
  from kids k cross join months x
  cross join lateral (select f.amount, f.due_day from fee_plans f where f.student_id is null and f.from_month <= x.m order by f.from_month desc limit 1) u
  left join lateral (select f.amount from fee_plans f where f.student_id = k.id and f.from_month <= x.m order by f.from_month desc limit 1) o on true
  where x.today > x.m + (u.due_day - 1)
    and (k.admission_on is null or k.admission_on < (x.m + interval '1 month'))
    and not exists (select 1 from fee_payments w where w.student_id = k.id and w.fee_month = x.m and w.status = 'waiting')
    and coalesce((select sum(p.amount) from fee_payments p where p.student_id = k.id and p.fee_month = x.m and p.status = 'confirmed'), 0) < coalesce(o.amount, u.amount)
  order by k.id, x.m
$$;
revoke all on function public.my_fee_reminders() from public, anon;
grant execute on function public.my_fee_reminders() to authenticated, service_role;

-- ---------------------------------------------------------- security rules
alter table public.fee_plans    enable row level security;
alter table public.fee_payments enable row level security;
drop policy if exists "fee plans principal"  on public.fee_plans;
drop policy if exists "fee payments read"    on public.fee_payments;
drop policy if exists "fee payments send"    on public.fee_payments;
drop policy if exists "fee payments decide"  on public.fee_payments;
drop policy if exists "fee payments delete"  on public.fee_payments;

create policy "fee plans principal" on public.fee_plans for all to authenticated
  using (public.is_principal()) with check (public.is_principal());

create policy "fee payments read" on public.fee_payments for select to authenticated
  using (public.is_principal() or (sent_by = auth.uid() and public.is_fee_family(student_id)));
-- families must attach a screenshot from their own folder; the principal can record cash
create policy "fee payments send" on public.fee_payments for insert to authenticated
  with check (public.is_principal()
    or (public.is_fee_family(student_id) and image_path is not null
        and split_part(image_path, '/', 1) = student_id::text and public.is_my_fee_file(image_path)));
create policy "fee payments decide" on public.fee_payments for update to authenticated
  using (public.is_principal()) with check (public.is_principal());
create policy "fee payments delete" on public.fee_payments for delete to authenticated
  using (public.is_principal());

revoke all on public.fee_plans, public.fee_payments from anon;
grant select, insert, update, delete on public.fee_plans, public.fee_payments to authenticated, service_role;

-- ---------------------------------------------------------- private storage for screenshots
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fee-proofs', 'fee-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fee proofs read"   on storage.objects;
drop policy if exists "fee proofs upload" on storage.objects;
drop policy if exists "fee proofs delete" on storage.objects;
create policy "fee proofs read" on storage.objects for select to authenticated
  using (bucket_id = 'fee-proofs' and (public.is_principal() or public.is_my_fee_file(name)));
create policy "fee proofs upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'fee-proofs' and public.is_my_fee_file(name));
create policy "fee proofs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'fee-proofs' and public.is_principal());
