-- Alzua-lil-ilm: version 12. Run after 0009. Safe to run twice.
-- The principal can edit an announcement that was already sent: its title, its
-- message and who gets it. The database writes down when it was changed, and the
-- app shows it as new again to people who had read the older version.
-- Nobody else can change an announcement.

alter table public.announcements add column if not exists edited_at timestamptz;

create or replace function public.announcement_edited() returns trigger
language plpgsql set search_path = public as $$
begin
  if (new.title, new.message, new.roles) is distinct from (old.title, old.message, old.roles) then
    new.edited_at := now();
  end if;
  return new;
end $$;
revoke all on function public.announcement_edited() from public, anon, authenticated;
drop trigger if exists announcement_edited on public.announcements;
create trigger announcement_edited before update on public.announcements
  for each row execute function public.announcement_edited();

drop policy if exists "announcements edit" on public.announcements;
create policy "announcements edit" on public.announcements for update to authenticated using (public.is_principal()) with check (public.is_principal());
grant update (title, message, roles) on public.announcements to authenticated;
