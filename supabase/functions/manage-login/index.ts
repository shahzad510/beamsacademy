// Alzua-lil-ilm: lets the principal create, reset or remove a username login
// for a student (username + PIN) or a teacher (username + password).
// Nobody needs an email address and no approval step is needed.
// Deploy: Supabase dashboard > Edge Functions > Deploy a new function >
// name it "manage-login", paste this file, Deploy.
import { createClient } from "npm:@supabase/supabase-js@2";

// Kids sign in with "username" + PIN. Under the hood that is an email of
// username@KID_DOMAIN that never receives mail. Keep this the same in the app.
const KID_DOMAIN = "kids.alzualililm.app";
const STAFF_DOMAIN = "staff.alzualililm.app";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function secretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (keys.default) return keys.default;
  } catch (_) { /* fall back to legacy key */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply("ok");
  if (req.method !== "POST") return reply({ error: "POST only" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { action, student_id, teacher_id, username, pin, email: newEmail } = await req.json().catch(() => ({}));

  // Sign in with a username after that person has added their own email
  // (their account email is then that email, not username@domain).
  if (action === "username_login") {
    const u = String(username ?? "").trim().toLowerCase();
    const bad = reply({ error: "Username or password is wrong." }, 400);
    if (!/^[a-z0-9._-]{3,30}$/.test(u) || !pin) return bad;
    const { data: p } = await admin.from("profiles").select("email").eq("username", u).maybeSingle();
    if (!p?.email || p.email.endsWith("@" + KID_DOMAIN) || p.email.endsWith("@" + STAFF_DOMAIN)) return bad;
    const anon = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await anon.auth.signInWithPassword({ email: p.email, password: String(pin) });
    if (error || !data.session) return bad;
    return reply({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
  }

  // Who is calling?
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  const { data: caller } = await admin.auth.getUser(jwt);
  if (!caller?.user) return reply({ error: "Please sign in again." }, 401);
  const { data: prof } = await admin.from("profiles").select("role,username").eq("id", caller.user.id).single();

  // A student or teacher adds (or removes) their own email for password resets.
  // They keep signing in with their username too.
  if (action === "set_my_email") {
    if (!prof?.username || !["student", "teacher"].includes(prof.role)) return reply({ error: "Only username logins need this." }, 400);
    const e = String(newEmail ?? "").trim().toLowerCase();
    const email = e || `${prof.username}@${prof.role === "teacher" ? STAFF_DOMAIN : KID_DOMAIN}`;
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return reply({ error: "That email does not look right." }, 400);
    if (e && (e.endsWith("@" + KID_DOMAIN) || e.endsWith("@" + STAFF_DOMAIN))) return reply({ error: "Please use your own email." }, 400);
    const { error } = await admin.auth.admin.updateUserById(caller.user.id, { email, email_confirm: true });
    if (error) return reply({ error: /already/i.test(error.message) ? "That email is already used by another account." : error.message }, 400);
    await admin.from("profiles").update({ email }).eq("id", caller.user.id);
    return reply({ ok: true, email: e || null });
  }

  // Everything below is for the principal only.
  if (prof?.role !== "principal") return reply({ error: "Only the principal can do this." }, 403);
  if (!student_id && !teacher_id) return reply({ error: "student_id or teacher_id is missing." }, 400);
  const isTeacher = !student_id;
  const role = isTeacher ? "teacher" : "student";
  const link = isTeacher ? { teacher_id } : { student_id };
  const who = isTeacher ? "teacher" : "student";

  const { data: person } = await admin.from(isTeacher ? "teachers" : "students").select("id,name").eq("id", isTeacher ? teacher_id : student_id).single();
  if (!person) return reply({ error: (isTeacher ? "Teacher" : "Student") + " not found." }, 404);
  const { data: existing } = await admin.from("profiles").select("id,email,username").eq(isTeacher ? "teacher_id" : "student_id", person.id).eq("role", role).maybeSingle();

  const user = String(username ?? "").trim().toLowerCase();
  const pinOk = isTeacher ? String(pin ?? "").length >= 6 : /^\d{6,8}$/.test(String(pin ?? ""));
  const pinMsg = isTeacher ? "Password must be at least 6 characters." : "PIN must be 6 to 8 digits.";
  const domain = isTeacher ? STAFF_DOMAIN : KID_DOMAIN;

  if (action === "create") {
    if (!/^[a-z0-9._-]{3,30}$/.test(user)) return reply({ error: "Username: 3 to 30 letters or numbers, no spaces." }, 400);
    if (!pinOk) return reply({ error: pinMsg }, 400);
    if (existing) return reply({ error: `This ${who} already has a login. Set a new ${isTeacher ? "password" : "PIN"} instead.` }, 409);
    const email = `${user}@${domain}`;
    const { data: taken } = await admin.from("profiles").select("id").eq("username", user).maybeSingle();
    if (taken) return reply({ error: "That username is taken." }, 400);

    // An earlier attempt may have left an unlinked, pending login with this
    // username. If so, reuse it instead of failing.
    const { data: orphan } = await admin.from("profiles").select("id").eq("email", email).eq("role", "pending").is("student_id", null).maybeSingle();
    let userId: string | undefined = orphan?.id;
    let created = false;
    if (userId) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        password: String(pin), user_metadata: { temp_password: true }, app_metadata: { role, ...link, full_name: person.name },
      });
      if (error) return reply({ error: error.message }, 400);
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email, password: String(pin), email_confirm: true, user_metadata: { temp_password: true },
        app_metadata: { role, ...link, full_name: person.name },
      });
      if (error) return reply({ error: /already/i.test(error.message) ? "That username is taken." : error.message }, 400);
      userId = data.user?.id; created = true;
    }
    if (!userId) return reply({ error: "Could not make the login." }, 500);

    // Set the profile directly: the sign-up trigger may not see app_metadata.
    const { error: pErr } = await admin.from("profiles").upsert({
      id: userId, role, ...link, full_name: person.name, email, username: user,
    }, { onConflict: "id" });
    if (pErr) {
      if (created) await admin.auth.admin.deleteUser(userId);
      return reply({ error: `Could not link the login to the ${who}: ` + pErr.message }, 500);
    }
    return reply({ ok: true, user_id: userId, username: user });
  }

  if (action === "reset_pin") {
    if (!existing) return reply({ error: `This ${who} has no login yet.` }, 404);
    if (!pinOk) return reply({ error: pinMsg }, 400);
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password: String(pin), user_metadata: { temp_password: true } });
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  if (action === "delete") {
    if (!existing) return reply({ ok: true });
    // A teacher who signed up with their own email keeps that account; it is
    // only unlinked. Username logins made here are removed.
    if (isTeacher && !existing.username) {
      const { error } = await admin.from("profiles").update({ role: "pending", teacher_id: null }).eq("id", existing.id);
      return error ? reply({ error: error.message }, 400) : reply({ ok: true });
    }
    const { error } = await admin.auth.admin.deleteUser(existing.id);
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  return reply({ error: "Unknown action." }, 400);
});
