-- Alzua-lil-ilm: version 9. Run after 0001 and 0002. Safe to run twice.
-- Announcements from the principal. Two groups: teachers, and students with their
-- parents. Each one goes to both groups or to one of them.
--   Only the principal can send, delete and see all of them.
--   Everyone else can read only the ones sent to their role, even through the
--   database directly. Students and parents can't read one for teachers.

create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text check (length(title) <= 120),
  message     text not null check (length(btrim(message)) between 1 and 3000),
  -- who gets it
  roles       text[] not null check (cardinality(roles) > 0 and roles <@ array['teacher','student','parent']),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists announcements_created on public.announcements (created_at desc);

alter table public.announcements enable row level security;
drop policy if exists "announcements read"   on public.announcements;
drop policy if exists "announcements send"   on public.announcements;
drop policy if exists "announcements delete" on public.announcements;
create policy "announcements read"   on public.announcements for select to authenticated using (public.is_principal() or public.my_role() = any (roles));
create policy "announcements send"   on public.announcements for insert to authenticated with check (public.is_principal());
create policy "announcements delete" on public.announcements for delete to authenticated using (public.is_principal());

-- The sender and the time are filled in by the database, so the app can't set them.
-- There is no editing: delete it and send a new one, so nobody misses a change.
revoke all on public.announcements from anon, authenticated;
grant select, delete on public.announcements to authenticated;
grant insert (title, message, roles) on public.announcements to authenticated;
grant all on public.announcements to service_role;
