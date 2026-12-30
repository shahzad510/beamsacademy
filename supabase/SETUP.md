# Alzua-lil-ilm on Supabase: setup steps

## 1. Make the project (5 minutes)
1. Go to https://supabase.com and sign up (free plan is enough to start).
2. Press **New project**. Name: `alzua-lil-ilm`. Pick a region near you (for Pakistan: Mumbai or Singapore).
3. Make a database password and save it somewhere safe. **Don't send it to anyone, Claude included.**

## 2. Make the database
1. In the left menu open **SQL Editor** and press **New query**.
2. Paste all of `migrations/0001_init.sql` and press **Run**. It should say "Success. No rows returned".
3. Press **New query** again, paste all of `migrations/0002_grants.sql` and press **Run**. This lets the app read and write the tables (new Supabase projects keep tables closed until you allow them).
4. Same again with `migrations/0003_sessions_streaks.sql` (tarjama, writing, attendance, holidays, streaks, star wall).
5. Same again with `migrations/0004_quran_marks.sql` (mistakes marked on the 16-line Quran).
6. Same again with `migrations/0005_notes_feedback.sql` (teachers' daily notes for parents; feedback to teachers and private messages to the principal).
7. Same again with `migrations/0006_fees.sql` (fees).
8. Same again with `migrations/0007_password_help.sql` (usernames for teachers, "Forgot password" requests to the principal).
9. Same again with `migrations/0008_tajweed_count.sql` (a tajweed-mistakes counter in the register).
10. Same again with `migrations/0009_announcements.sql` (announcements from the principal).
11. Same again with `migrations/0010_mark_tests.sql` (revision tests on marked words).
12. Same again with `migrations/0011_lesson_portions.sql` (exact surah, ayat and pages for each lesson).
13. Same again with `migrations/0012_edit_announcements.sql` (lets the principal edit an announcement).
14. Same again with `migrations/0013_award_note.sql` (a personal line from the teacher on an award).
15. Same again with `migrations/0014_pictures_reminders_notices.sql` (pictures of students and teachers, fee reminders, decorated announcements, the principal's awards).
16. Same again with `migrations/0015_principal_listens.sql` (the principal can listen to any student, tests, and who listened is shown in the progress).
17. Optional, to see the app full of sample data: run `seed/demo_data.sql`. Everything it adds shows a **Demo** tag. Remove it all with `seed/remove_demo_data.sql`; real records are never touched.

## 3. Add the login function (student and teacher usernames)
Whenever this file changes, open the function, press **Code**, replace everything with the new file, and press **Deploy** again.

1. Left menu: **Edge Functions**, then **Deploy a new function**, then **Via editor**.
2. Name it `manage-login`, paste all of `functions/manage-login/index.ts`, press **Deploy**.
3. Open the function's **Details** (settings) and turn **off** "Verify JWT with legacy secret", then save. The function checks who is calling by itself, and the legacy check blocks the new-style keys.

## 4. Send Claude two things (both are safe to share, they are meant to be public)
- **Project URL**, like `https://abcdefgh.supabase.co`
- **Publishable key**, starts with `sb_publishable_`

Find both with the **Connect** button at the top of the project, or in **Project Settings > API Keys**.
**Never send** the secret key (`sb_secret_...`), the `service_role` key, or the database password.

## 5. Later, once the app is online
- **Google sign-in**: needs a Google Cloud OAuth client. Claude will give step-by-step help.
- **Facebook sign-in**: needs a Meta developer app. Same.
- **Phone (SMS) sign-in**: needs an SMS provider like Twilio, which costs money per message.

## How roles work
- The **first account that signs up becomes the principal**. So sign up yourself first.
- Teachers and parents sign up themselves (email, later Google/Facebook). They wait as "pending" until the principal approves them and links them to a teacher record or to their children.
- Kids get a **username + 6-digit PIN** from the principal. No email needed.
- Graduated students stay in the records with status "graduated".

## Fixing a student login that shows as "pending"
Older copies of `manage-login` could leave a new student login pending. With the current
`manage-login` deployed, open that student's **Edit** form, type the same username and a PIN,
and press **Save**: the login gets linked. Or run `repair/link_student_login.sql`.

