-- Links a student login that was left "pending" to its student.
-- Change the two values in the first lines, then Run in the SQL Editor.
-- It only changes a login whose email is username@kids.alzualililm.app,
-- that is still pending, and only if exactly one student has that name.
with input as (
  select 'USERNAME_HERE'::text   as username,      -- the login username, e.g. ahmed
         'STUDENT NAME HERE'::text as student_name  -- the student's full name, exactly as in the app
), match as (
  select s.id, s.name from public.students s, input i where s.name = i.student_name
)
update public.profiles p
set role = 'student', student_id = m.id, full_name = m.name
from input i, match m
where p.email = i.username || '@kids.alzualililm.app'
  and p.role = 'pending'
  and (select count(*) from match) = 1
returning p.email, p.role, p.full_name;
-- If it returns no rows: the name didn't match exactly one student, or the login is already linked.
