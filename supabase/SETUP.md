# Alzua-lil-ilm on Supabase: setup steps

## 1. Make the project (5 minutes)
1. Go to https://supabase.com and sign up (free plan is enough to start).
2. Press **New project**. Name: `alzua-lil-ilm`. Pick a region near you (for Pakistan: Mumbai or Singapore).
3. Make a database password and save it somewhere safe. **Don't send it to anyone, Claude included.**

## 2. Make the database
1. In the left menu open **SQL Editor** and press **New query**.
2. Paste all of `migrations/0001_init.sql` and press **Run**. It should say "Success. No rows returned".

## 3. Add the kids' login function
1. Left menu: **Edge Functions**, then **Deploy a new function**, then **Via editor**.
2. Name it `manage-login`, paste all of `functions/manage-login/index.ts`, press **Deploy**.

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
