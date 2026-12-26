// Alzua-lil-ilm: lets the principal create, reset or remove a student's
// username + PIN login. Kids under 13 never need an email address.
// Deploy: Supabase dashboard > Edge Functions > Deploy a new function >
// name it "manage-login", paste this file, Deploy.
import { createClient } from "npm:@supabase/supabase-js@2";

// Kids sign in with "username" + PIN. Under the hood that is an email of
// username@KID_DOMAIN that never receives mail. Keep this the same in the app.
const KID_DOMAIN = "kids.alzualililm.app";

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

  // Who is calling? Must be the principal.
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  const { data: caller } = await admin.auth.getUser(jwt);
  if (!caller?.user) return reply({ error: "Please sign in again." }, 401);
  const { data: prof } = await admin.from("profiles").select("role").eq("id", caller.user.id).single();
  if (prof?.role !== "principal") return reply({ error: "Only the principal can do this." }, 403);

  const { action, student_id, username, pin } = await req.json().catch(() => ({}));
  if (!student_id) return reply({ error: "student_id is missing." }, 400);

  const { data: student } = await admin.from("students").select("id,name").eq("id", student_id).single();
  if (!student) return reply({ error: "Student not found." }, 404);
  const { data: existing } = await admin.from("profiles").select("id,email").eq("student_id", student_id).eq("role", "student").maybeSingle();

  const user = String(username ?? "").trim().toLowerCase();
  const pinOk = /^\d{6,8}$/.test(String(pin ?? ""));

  if (action === "create") {
    if (!/^[a-z0-9._-]{3,30}$/.test(user)) return reply({ error: "Username: 3 to 30 letters or numbers, no spaces." }, 400);
    if (!pinOk) return reply({ error: "PIN must be 6 to 8 digits." }, 400);
    if (existing) return reply({ error: "This student already has a login. Reset the PIN instead." }, 409);
    const email = `${user}@${KID_DOMAIN}`;

    // An earlier attempt may have left an unlinked, pending login with this
    // username. If so, reuse it instead of failing.
    const { data: orphan } = await admin.from("profiles").select("id").eq("email", email).eq("role", "pending").is("student_id", null).maybeSingle();
    let userId: string | undefined = orphan?.id;
    let created = false;
    if (userId) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        password: String(pin), app_metadata: { role: "student", student_id, full_name: student.name },
      });
      if (error) return reply({ error: error.message }, 400);
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email, password: String(pin), email_confirm: true,
        app_metadata: { role: "student", student_id, full_name: student.name },
      });
      if (error) return reply({ error: /already/i.test(error.message) ? "That username is taken." : error.message }, 400);
      userId = data.user?.id; created = true;
    }
    if (!userId) return reply({ error: "Could not make the login." }, 500);

    // Set the profile directly: the sign-up trigger may not see app_metadata.
    const { error: pErr } = await admin.from("profiles").upsert({
      id: userId, role: "student", student_id, full_name: student.name, email,
    }, { onConflict: "id" });
    if (pErr) {
      if (created) await admin.auth.admin.deleteUser(userId);
      return reply({ error: "Could not link the login to the student: " + pErr.message }, 500);
    }
    return reply({ ok: true, user_id: userId, username: user });
  }

  if (action === "reset_pin") {
    if (!existing) return reply({ error: "This student has no login yet." }, 404);
    if (!pinOk) return reply({ error: "PIN must be 6 to 8 digits." }, 400);
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password: String(pin) });
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  if (action === "delete") {
    if (!existing) return reply({ ok: true });
    const { error } = await admin.auth.admin.deleteUser(existing.id);
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  return reply({ error: "Unknown action." }, 400);
});
