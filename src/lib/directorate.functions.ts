import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { authErrorAr, generatePassword, normalizePassword, normalizeUsername, usernameToEmail } from "./domain";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function assertDirectorate(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "directorate" });
  if (error || !data) throw new Error("غير مصرح: هذه العملية للمديرية فقط");
}

/** Creates the first directorate account (mudiria / MN202612) only when none exists; the user must change it in settings. */
export const ensureDirectorate = createServerFn({ method: "POST" }).handler(async () => {
  const sb = await admin();
  const { count } = await sb.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "directorate");
  if ((count ?? 0) > 0) return { created: false };
  const password = "MN202612";
  const { data, error } = await sb.auth.admin.createUser({
    email: usernameToEmail("mudiria"),
    password,
    email_confirm: true,
    user_metadata: { display_name: "المديرية", username: "mudiria" },
  });
  if (error || !data.user) throw new Error(error?.message ?? "تعذر إنشاء حساب المديرية");
  await sb.from("user_roles").insert({ user_id: data.user.id, role: "directorate" });
  return { created: true };
});

async function insertDistrict(sb: any, d: { name: string; username: string; manager_name: string; head_name: string }) {
  const password = generatePassword();
  const { data: u, error } = await sb.auth.admin.createUser({
    email: usernameToEmail(d.username), password, email_confirm: true,
    user_metadata: { display_name: d.name, username: d.username },
  });
  if (error || !u.user) throw new Error(authErrorAr(error?.message ?? "تعذر إنشاء الحساب"));
  const { data: ins, error: e2 } = await sb.from("districts").insert({ name: d.name, username: d.username, user_id: u.user.id, manager_name: d.manager_name, head_name: d.head_name }).select("id").single();
  if (e2 || !ins) { await sb.auth.admin.deleteUser(u.user.id); throw new Error(e2?.message ?? "تعذر حفظ الإدارة"); }
  await sb.from("district_credentials").insert({ district_id: ins.id, password });
  await sb.from("user_roles").insert({ user_id: u.user.id, role: "admin" });
  return { name: d.name, username: d.username, password };
}

/** Adds many districts at once (one name per line) with generated usernames and passwords. */
export const createDistrictsBulk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { names: string[] }) => {
    const names = [...new Set((d?.names ?? []).map((n) => String(n).trim()).filter(Boolean))].slice(0, 200);
    if (!names.length) throw new Error("اكتب اسم إدارة واحدة على الأقل");
    return { names };
  })
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const created: { name: string; username: string; password: string }[] = [];
    const failed: { name: string; error: string }[] = [];
    for (const name of data.names) {
      let done = false;
      for (let attempt = 0; attempt < 3 && !done; attempt++) {
        const username = "dist" + String(100000 + Math.floor(Math.random() * 900000));
        try { created.push(await insertDistrict(sb, { name, username, manager_name: "", head_name: "" })); done = true; }
        catch (e) { if (attempt === 2) failed.push({ name, error: (e as Error).message }); }
      }
    }
    return { created, failed };
  });

export const createDistrict = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { name: string; username: string; manager_name?: string; head_name?: string }) => {
    const name = String(d?.name ?? "").trim();
    const username = normalizeUsername(String(d?.username ?? ""));
    if (!name) throw new Error("اكتب اسم الإدارة");
    if (!username) throw new Error("اسم مستخدم غير صالح (أحرف إنجليزية وأرقام)");
    return { name, username, manager_name: String(d.manager_name ?? "").trim(), head_name: String(d.head_name ?? "").trim() };
  })
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const password = generatePassword();
    const { data: u, error } = await sb.auth.admin.createUser({
      email: usernameToEmail(data.username),
      password,
      email_confirm: true,
      user_metadata: { display_name: data.name, username: data.username },
    });
    if (error || !u.user) throw new Error(authErrorAr(error?.message ?? "تعذر إنشاء الحساب"));
    const { data: ins, error: e2 } = await sb.from("districts").insert({
      name: data.name, username: data.username, user_id: u.user.id, manager_name: data.manager_name, head_name: data.head_name,
    }).select("id").single();
    if (e2 || !ins) {
      await sb.auth.admin.deleteUser(u.user.id);
      throw new Error(e2?.message ?? "تعذر حفظ الإدارة");
    }
    await sb.from("district_credentials").insert({ district_id: ins.id, password });
    await sb.from("user_roles").insert({ user_id: u.user.id, role: "admin" });
    return { username: data.username, password };
  });

export const setDistrictPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { districtId: string; password?: string }) => {
    const password = d.password ? normalizePassword(d.password) : "";
    if (password && password.length < 6) throw new Error("كلمة المرور 6 أحرف على الأقل");
    return { districtId: d.districtId, password };
  })
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const { data: d } = await sb.from("districts").select("user_id, username").eq("id", data.districtId).single();
    if (!d?.user_id) throw new Error("الإدارة غير موجودة");
    const password = data.password || generatePassword();
    const { error } = await sb.auth.admin.updateUserById(d.user_id, { password });
    if (error) throw new Error(authErrorAr(error.message));
    await sb.from("district_credentials").upsert({ district_id: data.districtId, password, updated_at: new Date().toISOString() });
    return { username: d.username, password };
  });

export const setDistrictUsername = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { districtId: string; username: string }) => {
    const username = normalizeUsername(d.username ?? "");
    if (!username) throw new Error("اسم مستخدم غير صالح (أحرف إنجليزية وأرقام)");
    return { districtId: d.districtId, username };
  })
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const { data: d } = await sb.from("districts").select("user_id").eq("id", data.districtId).single();
    if (!d?.user_id) throw new Error("الإدارة غير موجودة");
    const { error } = await sb.auth.admin.updateUserById(d.user_id, { email: usernameToEmail(data.username), email_confirm: true, user_metadata: { username: data.username } });
    if (error) throw new Error(authErrorAr(error.message));
    await sb.from("districts").update({ username: data.username }).eq("id", data.districtId);
    return { username: data.username };
  });

export const setDistrictActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { districtId: string; active: boolean }) => d)
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const { data: d } = await sb.from("districts").update({ active: data.active }).eq("id", data.districtId).select("user_id").single();
    if (d?.user_id) await sb.auth.admin.updateUserById(d.user_id, { ban_duration: data.active ? "none" : "876000h" });
    return { ok: true };
  });

/** Fills stored passwords for districts that have none (e.g. the original admin account). */
export const fillMissingDistrictPasswords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const { data: ds } = await sb.from("districts").select("id, user_id");
    const { data: creds } = await sb.from("district_credentials").select("district_id");
    const have = new Set((creds ?? []).map((c: any) => c.district_id));
    let filled = 0;
    for (const d of ds ?? []) {
      if (!d.user_id || have.has(d.id)) continue;
      const password = generatePassword();
      const { error } = await sb.auth.admin.updateUserById(d.user_id, { password });
      if (error) continue;
      await sb.from("district_credentials").upsert({ district_id: d.id, password, updated_at: new Date().toISOString() });
      filled++;
    }
    return { filled };
  });

export const updateDirectorateCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { username?: string; password?: string }) => {
    const out: { username?: string; password?: string } = {};
    if (d.username !== undefined) {
      const u = normalizeUsername(d.username);
      if (!u) throw new Error("اسم مستخدم غير صالح (أحرف إنجليزية وأرقام)");
      out.username = u;
    }
    if (d.password !== undefined) {
      const p = normalizePassword(d.password);
      if (p.length < 6) throw new Error("كلمة المرور 6 أحرف على الأقل");
      out.password = p;
    }
    return out;
  })
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    const update: { email?: string; password?: string; user_metadata?: Record<string, string>; email_confirm?: boolean } = {};
    if (data.username) {
      update.email = usernameToEmail(data.username);
      update.email_confirm = true;
      update.user_metadata = { display_name: "المديرية", username: data.username };
    }
    if (data.password) update.password = data.password;
    const { error } = await sb.auth.admin.updateUserById(context.userId, update);
    if (error) throw new Error(authErrorAr(error.message));
    return { ok: true };
  });

async function removeDistrict(sb: any, districtId: string) {
  const { count } = await sb.from("schools").select("id", { count: "exact", head: true }).eq("district_id", districtId);
  if ((count ?? 0) > 0) return { ok: false as const, reason: `بها ${count} مدرسة مرتبطة؛ لا يمكن حذفها حفاظًا على بيانات المدارس` };
  const { data: d } = await sb.from("districts").select("user_id").eq("id", districtId).maybeSingle();
  if (!d) return { ok: false as const, reason: "غير موجودة" };
  await sb.from("district_reports").delete().eq("district_id", districtId);
  await sb.from("announcements").delete().eq("district_id", districtId);
  await sb.from("district_credentials").delete().eq("district_id", districtId);
  const { error } = await sb.from("districts").delete().eq("id", districtId);
  if (error) return { ok: false as const, reason: error.message };
  if (d.user_id) { await sb.from("user_roles").delete().eq("user_id", d.user_id); await sb.auth.admin.deleteUser(d.user_id); }
  return { ok: true as const };
}

/** Deletes one district account, or all of them; districts that still own schools are kept. */
export const deleteDistricts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { districtId?: string; all?: boolean }) => ({ districtId: d?.districtId ? String(d.districtId) : undefined, all: !!d?.all }))
  .handler(async ({ data, context }) => {
    await assertDirectorate(context);
    const sb = await admin();
    let ids: string[] = data.districtId ? [data.districtId] : [];
    if (data.all) { const { data: rows } = await sb.from("districts").select("id"); ids = (rows ?? []).map((r: { id: string }) => r.id); }
    const { data: names } = await sb.from("districts").select("id, name").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    const nameOf = Object.fromEntries((names ?? []).map((r: { id: string; name: string }) => [r.id, r.name]));
    let deleted = 0; const kept: { name: string; reason: string }[] = [];
    for (const id of ids) { const r = await removeDistrict(sb, id); if (r.ok) deleted++; else kept.push({ name: nameOf[id] ?? id, reason: r.reason }); }
    return { deleted, kept };
  });
