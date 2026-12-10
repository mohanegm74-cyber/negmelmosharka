import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { authErrorAr, generatePassword, normalizePassword, normalizeUsername, usernameToEmail } from "./domain";

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (error || !data) throw new Error("غير مصرح: هذه العملية للمدير فقط");
}

async function myDistrictId(sb: any, userId: string): Promise<string> {
  const { data } = await sb.from("districts").select("id, active").eq("user_id", userId).maybeSingle();
  if (!data?.id || !data.active) throw new Error("حساب الإدارة غير مرتبط بإدارة تعليمية فعّالة");
  return data.id as string;
}

async function assertSchoolInDistrict(sb: any, userId: string, schoolId: string) {
  const did = await myDistrictId(sb, userId);
  const { data } = await sb.from("schools").select("district_id").eq("id", schoolId).maybeSingle();
  if (!data || data.district_id !== did) throw new Error("هذه المدرسة لا تتبع إدارتك");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Creates the initial super admin (admin / 123456) only when no admin exists yet. */
export const ensureAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const sb = await admin();
  const { count } = await sb.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if ((count ?? 0) > 0) return { created: false };
  const { data, error } = await sb.auth.admin.createUser({
    email: usernameToEmail("admin"),
    password: "123456",
    email_confirm: true,
    user_metadata: { display_name: "المدير الرئيسي", username: "admin" },
  });
  if (error || !data.user) throw new Error(error?.message ?? "تعذر إنشاء حساب المدير");
  await sb.from("user_roles").insert({ user_id: data.user.id, role: "admin" });
  return { created: true };
});

type NewSchool = {
  code?: string;
  name: string;
  stage?: string;
  school_type?: string;
  address?: string;
  principal_name?: string;
  phone?: string;
};

export const createSchools = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { schools: NewSchool[] }) => {
    if (!Array.isArray(d?.schools) || d.schools.length === 0) throw new Error("لا توجد مدارس");
    if (d.schools.length > 500) throw new Error("الحد الأقصى 500 مدرسة في المرة الواحدة");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = await admin();
    const districtId = await myDistrictId(sb, context.userId);
    const results: { name: string; username: string; password: string; ok: boolean; error?: string }[] = [];
    for (const s of data.schools) {
      const name = String(s.name ?? "").trim();
      if (!name) continue;
      let username = normalizeUsername(String(s.code ?? ""));
      if (!username) username = "sch" + Math.floor(100000 + Math.random() * 900000);
      const password = generatePassword();
      const { data: u, error } = await sb.auth.admin.createUser({
        email: usernameToEmail(username),
        password,
        email_confirm: true,
        user_metadata: { display_name: name, username },
      });
      if (error || !u.user) {
        results.push({ name, username, password: "", ok: false, error: error?.message?.includes("already") ? "اسم المستخدم مستخدم بالفعل" : (error?.message ?? "خطأ غير معروف") });
        continue;
      }
      const { data: ins, error: e2 } = await sb.from("schools").insert({
        code: username,
        username,
        name,
        stage: s.stage ?? "",
        school_type: s.school_type ?? "",
        address: s.address ?? "",
        principal_name: s.principal_name ?? "",
        phone: s.phone ?? "",
        user_id: u.user.id,
        district_id: districtId,
        updated_by_name: "الإدارة",
      }).select("id").single();
      if (e2) {
        await sb.auth.admin.deleteUser(u.user.id);
        results.push({ name, username, password: "", ok: false, error: e2.message });
        continue;
      }
      if (ins) await sb.from("school_credentials").insert({ school_id: ins.id, password });
      await sb.from("user_roles").insert({ user_id: u.user.id, role: "school" });
      results.push({ name, username, password, ok: true });
    }
    return { results };
  });

export const setSchoolPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { schoolId: string; password?: string | undefined }) => {
    if (d.password) d = { ...d, password: normalizePassword(d.password) };
    if (d.password && d.password.length < 6) throw new Error("كلمة المرور 6 أحرف على الأقل");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = await admin();
    await assertSchoolInDistrict(sb, context.userId, data.schoolId);
    const { data: s } = await sb.from("schools").select("user_id, username").eq("id", data.schoolId).single();
    if (!s?.user_id) throw new Error("المدرسة غير موجودة");
    const password = data.password || generatePassword();
    const { error } = await sb.auth.admin.updateUserById(s.user_id, { password });
    if (error) throw new Error(authErrorAr(error.message));
    await sb.from("school_credentials").upsert({ school_id: data.schoolId, password, updated_at: new Date().toISOString() });
    return { username: s.username, password };
  });

export const setSchoolActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { schoolId: string; active: boolean }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = await admin();
    await assertSchoolInDistrict(sb, context.userId, data.schoolId);
    const { data: s } = await sb.from("schools").update({ active: data.active }).eq("id", data.schoolId).select("user_id").single();
    if (s?.user_id) await sb.auth.admin.updateUserById(s.user_id, { ban_duration: data.active ? "none" : "876000h" });
    return { ok: true };
  });

export const deleteSchool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { schoolId: string }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = await admin();
    await assertSchoolInDistrict(sb, context.userId, data.schoolId);
    const { data: s } = await sb.from("schools").select("user_id").eq("id", data.schoolId).single();
    const { data: files } = await sb.storage.from("attachments").list(data.schoolId, { limit: 1000 });
    if (files) {
      for (const f of files) {
        const { data: inner } = await sb.storage.from("attachments").list(`${data.schoolId}/${f.name}`, { limit: 1000 });
        const paths = (inner ?? []).map((i) => `${data.schoolId}/${f.name}/${i.name}`);
        if (paths.length) await sb.storage.from("attachments").remove(paths);
      }
    }
    await sb.from("schools").delete().eq("id", data.schoolId);
    if (s?.user_id) await sb.auth.admin.deleteUser(s.user_id);
    return { ok: true };
  });

export const updateAdminCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { username?: string; password?: string }) => {
    if (d.username !== undefined && !normalizeUsername(d.username)) throw new Error("اسم مستخدم غير صالح (أحرف إنجليزية وأرقام)");
    if (d.password !== undefined) d = { ...d, password: normalizePassword(d.password) };
    if (d.password !== undefined && d.password.length < 6) throw new Error("كلمة المرور 6 أحرف على الأقل");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = await admin();
    const update: { email?: string; password?: string; user_metadata?: Record<string, string>; email_confirm?: boolean } = {};
    if (data.username) {
      const u = normalizeUsername(data.username);
      update.email = usernameToEmail(u);
      update.email_confirm = true;
      update.user_metadata = { display_name: "المدير الرئيسي", username: u };
    }
    if (data.password) update.password = data.password;
    const { error } = await sb.auth.admin.updateUserById(context.userId, update);
    if (error) throw new Error(authErrorAr(error.message));
    if (data.username) await sb.from("districts").update({ username: normalizeUsername(data.username) }).eq("user_id", context.userId);
    if (data.password) {
      const { data: d } = await sb.from("districts").select("id").eq("user_id", context.userId).maybeSingle();
      if (d) await sb.from("district_credentials").upsert({ district_id: d.id, password: data.password, updated_at: new Date().toISOString() });
    }
    return { ok: true };
  });

/** Generates and stores passwords for schools that have no stored credentials yet. */
export const fillMissingPasswords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const sb = await admin();
    const districtId = await myDistrictId(sb, context.userId);
    const { data: schools } = await sb.from("schools").select("id, user_id").eq("district_id", districtId);
    const { data: creds } = await sb.from("school_credentials").select("school_id");
    const have = new Set((creds ?? []).map((c: any) => c.school_id));
    let filled = 0;
    for (const s of schools ?? []) {
      if (!s.user_id || have.has(s.id)) continue;
      const password = generatePassword();
      const { error } = await sb.auth.admin.updateUserById(s.user_id, { password });
      if (error) continue;
      await sb.from("school_credentials").upsert({ school_id: s.id, password, updated_at: new Date().toISOString() });
      filled++;
    }
    return { filled };
  });
