import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, UserCog } from "lucide-react";
import { updateAdminCredentials } from "@/lib/admin.functions";
import { useMe } from "@/hooks/use-me";
import { normalizePassword, normalizeUsername } from "@/lib/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/sb";
import { myDistrictQuery } from "@/lib/hierarchy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OFFICIAL_FIELDS } from "@/lib/official-settings";

export const Route = createFileRoute("/_authenticated/admin/settings")({ component: Settings, head: () => ({ meta: [{ title: "إعدادات الإدارة | منظومة المشاركة المجتمعية" }, { name: "description", content: "البيانات الوظيفية والإدارية والعام الدراسي للإدارة التعليمية." }, { property: "og:title", content: "إعدادات الإدارة | المشاركة المجتمعية" }, { property: "og:description", content: "إدارة أسماء المسؤولين وبيانات الإدارة التعليمية." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }) });

function Settings() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    const u = normalizeUsername(username);
    if (!u) { toast.error("اسم مستخدم غير صالح (أحرف إنجليزية وأرقام)"); return; }
    try {
      await updateAdminCredentials({ data: { username: u } });
      toast.success(`تم تغيير اسم المستخدم إلى ${u}. استخدمه في الدخول القادم.`);
      setUsername("");
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) { toast.error((err as Error).message); }
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    if (normalizePassword(pw) !== normalizePassword(pw2)) { toast.error("كلمتا المرور غير متطابقتين"); return; }
    try {
      await updateAdminCredentials({ data: { password: normalizePassword(pw) } });
      toast.success("تم تغيير كلمة المرور");
      setPw(""); setPw2("");
    } catch (err) { toast.error((err as Error).message); }
  }

  return (
    <div className="max-w-4xl space-y-5">
    <DistrictInfo />
    <PlanImage />
    <div className="grid gap-5 md:grid-cols-2">
      <form onSubmit={saveUser} className="space-y-3 rounded-xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-bold"><UserCog className="h-5 w-5 text-primary" /> اسم المستخدم</h3>
        <p className="text-sm text-muted-foreground">الحالي: <span className="font-mono" dir="ltr">{me?.username}</span></p>
        <div className="space-y-1"><Label>اسم المستخدم الجديد (أحرف إنجليزية وأرقام)</Label><Input dir="ltr" required value={username} onChange={(e) => setUsername(e.target.value)} /></div>
        <Button type="submit">حفظ</Button>
      </form>
      <form onSubmit={savePw} className="space-y-3 rounded-xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-bold"><KeyRound className="h-5 w-5 text-primary" /> كلمة المرور</h3>
        <div className="space-y-1"><Label>كلمة المرور الجديدة</Label><Input dir="ltr" type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div className="space-y-1"><Label>تأكيد كلمة المرور</Label><Input dir="ltr" type="password" minLength={6} required value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        <Button type="submit">تغيير كلمة المرور</Button>
      </form>
    </div>
    </div>
  );
}

const DISTRICT_FIELDS = [
  ...OFFICIAL_FIELDS,
  ["manager_name", "مدير عام الإدارة"],
  ["head_name", "رئيس قسم المشاركة المجتمعية"],
] as const;

function DistrictInfo() {
  const qc = useQueryClient();
  const { data: d } = useQuery(myDistrictQuery);
  if (!d) return null;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!d) return;
    const fd = new FormData(e.currentTarget);
    const upd = Object.fromEntries(DISTRICT_FIELDS.map(([k]) => [k, String(fd.get(k) ?? "").trim()])) as { manager_name: string };
    const { error } = await supabase.from("districts").update(upd).eq("id", d.id);
    if (error) toast.error(error.message); else { toast.success("تم حفظ بيانات الإدارة"); qc.invalidateQueries({ queryKey: ["my_district"] }); qc.invalidateQueries({ queryKey: ["footer_settings"] }); }
  }
  return (
    <form key={d.updated_at} onSubmit={save} className="grid gap-3 rounded-xl border bg-card p-5 md:grid-cols-2">
      <h3 className="font-bold md:col-span-2">البيانات الوظيفية والإدارية – {d.name}</h3>
      {DISTRICT_FIELDS.map(([k, l]) => <div key={k} className="space-y-1"><Label htmlFor={`district-${k}`}>{l}</Label><Input id={`district-${k}`} name={k} defaultValue={String(d[k] ?? "")} /></div>)}
      <p className="text-sm text-muted-foreground md:col-span-2">مصمم البرنامج الأستاذ / محمد نجم — إدارة أبوحماد التعليمية</p>
      <div className="md:col-span-2"><Button type="submit">حفظ البيانات</Button></div>
    </form>
  );
}

function PlanImage() {
  const qc = useQueryClient();
  const { data: d } = useQuery(myDistrictQuery);
  const path = d?.plan_image_path ?? "";
  const { data: url } = useQuery({
    queryKey: ["plan_url", path], enabled: !!path,
    queryFn: async () => (await supabase.storage.from("district-plans").createSignedUrl(path, 3600)).data?.signedUrl ?? "",
  });
  const [busy, setBusy] = useState(false);
  if (!d) return null;
  async function upload(file: File) {
    if (!d) return;
    setBusy(true);
    const newPath = `${d.id}/plan-${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("district-plans").upload(newPath, file, { contentType: file.type });
    if (!error) {
      const { error: e2 } = await supabase.from("districts").update({ plan_image_path: newPath }).eq("id", d.id);
      if (e2) toast.error(e2.message); else { toast.success("تم رفع صورة الخطة، وستُرسل مع التقرير القادم للمديرية"); qc.invalidateQueries({ queryKey: ["my_district"] }); }
    } else toast.error(error.message);
    setBusy(false);
  }
  return (
    <div className="space-y-3 rounded-xl border bg-card p-5">
      <h3 className="font-bold">صورة خطة الإدارة</h3>
      {url ? <img src={url} alt="صورة خطة الإدارة" className="max-h-96 rounded-lg border object-contain" /> : <p className="text-sm text-muted-foreground">لم تُرفع صورة للخطة بعد.</p>}
      <Label htmlFor="plan-file">{path ? "استبدال الصورة" : "رفع صورة الخطة"}</Label>
      <Input id="plan-file" type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
    </div>
  );
}
