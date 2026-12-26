-- Alzua-lil-ilm: version 2. Run this after 0001_init.sql.
-- New Supabase projects no longer open new tables and functions to the app
-- automatically, so this gives signed-in users access. The security rules
-- (row level security) from 0001 still decide which rows each person sees.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles, public.teachers, public.classes, public.students,
  public.parent_students, public.lessons, public.awards, public.ui_state
to authenticated, service_role;

-- helper functions used by the security rules and the app
grant execute on function public.my_role()                 to authenticated, service_role;
grant execute on function public.is_principal()            to authenticated, service_role;
grant execute on function public.can_see_student(uuid)     to authenticated, service_role;
grant execute on function public.can_teach_student(uuid)   to authenticated, service_role;
grant execute on function public.set_paras_done(uuid,int)  to authenticated, service_role;
grant execute on function public.get_shared_award(text)    to anon, authenticated, service_role;

-- Anyone who signed up before this fix and has no profile gets one.
-- If there is no principal yet, the earliest account becomes the principal.
insert into public.profiles (id, role, full_name, email, student_id, teacher_id)
select u.id,
       coalesce(u.raw_app_meta_data->>'role', 'pending'),
       coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', u.raw_app_meta_data->>'full_name'),
       u.email,
       nullif(u.raw_app_meta_data->>'student_id','')::uuid,
       nullif(u.raw_app_meta_data->>'teacher_id','')::uuid
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

update public.profiles set role = 'principal'
where id = (select id from public.profiles order by created_at limit 1)
  and not exists (select 1 from public.profiles where role = 'principal');
