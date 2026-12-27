-- Alzua-lil-ilm 0007: "Forgot password" for username logins (students and
-- teachers have no email, so no reset link can reach them). The request goes
-- to the principal, who sets a new temporary password in the app.
-- Students and teachers can also add their own email, so they can reset a
-- forgotten password themselves with an emailed link.
-- Safe to run more than once.

-- The username a student or teacher signs in with. Kept separately because
-- the account's email changes if they add their own email.
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_key on public.profiles(username);
update public.profiles set username = split_part(email, '@', 1)
  where username is null and role in ('student', 'teacher')
    and (email like '%@kids.alzualililm.app' or email like '%@staff.alzualililm.app')
    and not exists (select 1 from public.profiles q where q.username = split_part(public.profiles.email, '@', 1));

create table if not exists public.password_requests (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  done_at     timestamptz
);
create unique index if not exists password_requests_open
  on public.password_requests(profile_id) where done_at is null;

alter table public.password_requests enable row level security;
drop policy if exists pwreq_principal_read on public.password_requests;
drop policy if exists pwreq_principal_update on public.password_requests;
drop policy if exists pwreq_principal_delete on public.password_requests;
create policy pwreq_principal_read on public.password_requests for select to authenticated using (public.is_principal());
create policy pwreq_principal_update on public.password_requests for update to authenticated using (public.is_principal()) with check (public.is_principal());
create policy pwreq_principal_delete on public.password_requests for delete to authenticated using (public.is_principal());
grant select, update, delete on public.password_requests to authenticated;
grant all on public.password_requests to service_role;

-- Called from the sign-in screen (not signed in). Says nothing about whether
-- the username exists, and keeps at most one open request per person.
create or replace function public.request_password_help(uname text)
returns void language plpgsql security definer set search_path = public as $$
declare u text := lower(trim(coalesce(uname, '')));
begin
  if u !~ '^[a-z0-9._-]{3,30}$' then return; end if;
  insert into public.password_requests(profile_id)
    select p.id from public.profiles p
    where p.username = u and p.role in ('student', 'teacher')
  on conflict (profile_id) where done_at is null do nothing;
end $$;
revoke all on function public.request_password_help(text) from public;
grant execute on function public.request_password_help(text) to anon, authenticated;
