# Alzua-lil-ilm academy app

Quran and hifz academy management: student profiles, daily sabaq / sabqi / manzil
log, learning curve, classes, teachers, parents, awards with share links.

- `web/` the website (plain HTML/CSS/JS, no build step). Supabase URL and
  publishable key are in `web/config.js`.
- `supabase/migrations/0001_init.sql` database tables and security rules.
- `supabase/migrations/0006_fees.sql` fees: payments, private screenshots, late reminders. Screens are in `web/fees.js`.
- `supabase/migrations/0009_announcements.sql` announcements from the principal. Screens are in `web/announcements.js`.
- `supabase/migrations/0010_mark_tests.sql` revision tests on marked words. Screens are in `web/words.js`.
- `supabase/functions/manage-login/` makes kids' username + PIN logins.
- `supabase/SETUP.md` setup steps.
- `wrangler.jsonc` Cloudflare serves the `web/` folder. `netlify.toml` does the same on Netlify.
  Response headers for both are in `web/_headers`.

## Roles
Principal (first account to sign up), teacher, parent: email sign-up, approved by the principal.
Student: username + 6-digit PIN made by the principal.
