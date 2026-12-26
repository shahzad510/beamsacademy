-- Alzua-lil-ilm: Supabase database, version 1
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Safe to read top to bottom: tables, then helper functions, then security rules.


-- ============================================================ tables

-- One row per signed-in person. Created automatically when someone signs up.
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        text not null default 'pending'
              check (role in ('pending','principal','teacher','student','parent')),
  full_name   text,
  email       text,
  teacher_id  uuid,            -- set when role = teacher
  student_id  uuid,            -- set when role = student
  created_at  timestamptz not null default now()
);

create table public.teachers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  subject     text,            -- Hifz, Nazra, Tajweed, Calligraphy, Other
  phone       text,
  joined_on   date,
  active      boolean not null default true,
  notes       text,
  created_at  timestamptz not null default now()
);

create table public.classes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  teacher_id  uuid references public.teachers(id) on delete set null,
  timing      text,
  notes       text,
  created_at  timestamptz not null default now()
);

create table public.students (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  father_name   text,
  date_of_birth date,
  age           int,
  class_id      uuid references public.classes(id) on delete set null,
  guardian_phone text,
  admission_on  date default current_date,
  paras_done    int not null default 0 check (paras_done between 0 and 30),
  status        text not null default 'active' check (status in ('active','graduated','left')),
  graduated_on  date,
  notes         text,
  created_at    timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_teacher_fk foreign key (teacher_id) references public.teachers(id) on delete set null,
  add constraint profiles_student_fk foreign key (student_id) references public.students(id) on delete set null;

-- Parents can be linked to one or more children.
create table public.parent_students (
  parent_id   uuid not null references public.profiles(id) on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  primary key (parent_id, student_id)
);

-- Daily lesson log. Grades: 4 Excellent, 3 Good, 2 Average, 1 Weak.
create table public.lessons (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students(id) on delete cascade,
  lesson_date   date not null default current_date,
  sabaq_para    int check (sabaq_para between 1 and 30),
  sabaq         text,
  lines         numeric,
  sabaq_grade   int check (sabaq_grade between 1 and 4),
  sabqi         text,
  sabqi_grade   int check (sabqi_grade between 1 and 4),
  manzil        text,
  manzil_grade  int check (manzil_grade between 1 and 4),
  mistakes      int,
  atkan         int,
  revision      text,
  calligraphy   numeric check (calligraphy between 0 and 10),
  calligraphy_note text,
  remarks       text,
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (student_id, lesson_date)
);
create index lessons_student_date on public.lessons (student_id, lesson_date);

-- Awards and milestones (finished a para, full hifz, calligraphy prize ...).
-- share_code makes a public link that can be posted on social media.
create table public.awards (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id) on delete cascade,
  kind        text not null default 'para' check (kind in ('para','hifz_complete','calligraphy','attendance','other')),
  title       text not null,
  para        int check (para between 1 and 30),
  awarded_on  date not null default current_date,
  image_path  text,            -- file in the "awards" storage bucket
  is_public   boolean not null default false,
  share_code  text not null unique default replace(gen_random_uuid()::text,'-',''),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- Each user's last screen, filters and chart range.
create table public.ui_state (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  state       jsonb not null default '{}',
  updated_at  timestamptz not null default now()
);

-- ============================================================ helper functions
-- security definer so the rules below can look up the caller's role
-- without being blocked by the rules themselves.

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()), 'none')
$$;

create or replace function public.is_principal() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'principal'
$$;

-- Can the caller see this student?
create or replace function public.can_see_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'principal'
      or (p.role = 'student' and p.student_id = sid)
      or (p.role = 'teacher' and exists (
            select 1 from students s join classes c on c.id = s.class_id
            where s.id = sid and c.teacher_id = p.teacher_id))
      or (p.role = 'parent' and exists (
            select 1 from parent_students ps where ps.parent_id = p.id and ps.student_id = sid))
    ))
$$;

-- Can the caller write lessons and awards for this student?
create or replace function public.can_teach_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'principal'
      or (p.role = 'teacher' and exists (
            select 1 from students s join classes c on c.id = s.class_id
            where s.id = sid and c.teacher_id = p.teacher_id))
    ))
$$;

-- Teachers may update a student's para count, nothing else on the student.
create or replace function public.set_paras_done(sid uuid, n int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_teach_student(sid) then raise exception 'not allowed'; end if;
  update students set paras_done = greatest(0, least(30, n)) where id = sid;
end $$;

-- Public view of one shared award, for the social media link. Works signed out.
create or replace function public.get_shared_award(code text)
returns table (title text, kind text, para int, awarded_on date, image_path text, student_first_name text)
language sql stable security definer set search_path = public as $$
  select a.title, a.kind, a.para, a.awarded_on, a.image_path, split_part(s.name, ' ', 1)
  from awards a join students s on s.id = a.student_id
  where a.share_code = code and a.is_public
$$;

-- New sign-up: make a profile. The very first account becomes the principal.
-- Accounts made by the principal for kids carry their role in app_metadata.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text; sid uuid; tid uuid;
begin
  r := coalesce(new.raw_app_meta_data->>'role', 'pending');
  if not exists (select 1 from profiles where role = 'principal') then r := 'principal'; end if;
  sid := nullif(new.raw_app_meta_data->>'student_id','')::uuid;
  tid := nullif(new.raw_app_meta_data->>'teacher_id','')::uuid;
  insert into profiles (id, role, full_name, email, student_id, teacher_id)
  values (new.id, r,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.raw_app_meta_data->>'full_name'),
          new.email, sid, tid);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================ security rules (RLS)

alter table public.profiles        enable row level security;
alter table public.teachers        enable row level security;
alter table public.classes         enable row level security;
alter table public.students        enable row level security;
alter table public.parent_students enable row level security;
alter table public.lessons         enable row level security;
alter table public.awards          enable row level security;
alter table public.ui_state        enable row level security;

-- profiles: you see your own; the principal sees and manages everyone.
create policy "profiles read"   on public.profiles for select to authenticated using (id = auth.uid() or public.is_principal());
create policy "profiles manage" on public.profiles for update to authenticated using (public.is_principal()) with check (public.is_principal());
create policy "profiles delete" on public.profiles for delete to authenticated using (public.is_principal());

-- teachers and classes: everyone signed in (and approved) can read; principal writes.
create policy "teachers read"  on public.teachers for select to authenticated using (public.my_role() <> 'pending' and public.my_role() <> 'none');
create policy "teachers write" on public.teachers for all    to authenticated using (public.is_principal()) with check (public.is_principal());
create policy "classes read"   on public.classes  for select to authenticated using (public.my_role() <> 'pending' and public.my_role() <> 'none');
create policy "classes write"  on public.classes  for all    to authenticated using (public.is_principal()) with check (public.is_principal());

-- students: visible to principal, their class teacher, themselves, their parents.
create policy "students read"  on public.students for select to authenticated using (public.can_see_student(id));
create policy "students write" on public.students for all    to authenticated using (public.is_principal()) with check (public.is_principal());

-- parent links: principal manages, parents see their own.
create policy "parent links read"  on public.parent_students for select to authenticated using (parent_id = auth.uid() or public.is_principal());
create policy "parent links write" on public.parent_students for all    to authenticated using (public.is_principal()) with check (public.is_principal());

-- lessons: read like students; principal and the class teacher write.
create policy "lessons read"   on public.lessons for select to authenticated using (public.can_see_student(student_id));
create policy "lessons insert" on public.lessons for insert to authenticated with check (public.can_teach_student(student_id));
create policy "lessons update" on public.lessons for update to authenticated using (public.can_teach_student(student_id)) with check (public.can_teach_student(student_id));
create policy "lessons delete" on public.lessons for delete to authenticated using (public.can_teach_student(student_id));

-- awards: same as lessons. Public sharing goes through get_shared_award().
create policy "awards read"   on public.awards for select to authenticated using (public.can_see_student(student_id));
create policy "awards insert" on public.awards for insert to authenticated with check (public.can_teach_student(student_id));
create policy "awards update" on public.awards for update to authenticated using (public.can_teach_student(student_id)) with check (public.can_teach_student(student_id));
create policy "awards delete" on public.awards for delete to authenticated using (public.can_teach_student(student_id));

-- ui_state: only your own.
create policy "ui own" on public.ui_state for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- signed-out visitors can only call the shared-award function
revoke all on function public.get_shared_award(text) from public;
grant execute on function public.get_shared_award(text) to anon, authenticated;
revoke all on function public.set_paras_done(uuid,int) from public, anon;
grant execute on function public.set_paras_done(uuid,int) to authenticated;

-- ============================================================ storage for award pictures
-- Public bucket: a picture can be opened by anyone who has its (random) link,
-- which is what social sharing needs. Only principal and teachers can upload.
insert into storage.buckets (id, name, public) values ('awards', 'awards', true)
on conflict (id) do nothing;

create policy "award images upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'awards' and public.my_role() in ('principal','teacher'));
create policy "award images change" on storage.objects for update to authenticated
  using (bucket_id = 'awards' and public.my_role() in ('principal','teacher'));
create policy "award images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'awards' and public.my_role() in ('principal','teacher'));
