import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Landmark, KeyRound, UserCog } from "lucide-react";
import { supabase } from "@/lib/sb";
import { dirSettingsQuery } from "@/lib/hierarchy";
import { updateDirectorateCredentials } from "@/lib/directorate.functions";
import { useMe } from "@/hooks/use-me";
import { normalizePassword } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OFFICIAL_FIELDS } from "@/lib/official-settings";

export const Route = createFileRoute("/_authenticated/directorate/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dirSettingsQuery),
  head: () => ({ meta: [{ title: "إعدادات المديرية | منظومة المشاركة المجتمعية" }, { name: "description", content: "البيانات الوظيفية والإدارية والعام الدراسي للمديرية." }, { property: "og:title", content: "إعدادات المديرية | المشاركة المجتمعية" }, { property: "og:description", content: "إدارة أسماء المسؤولين وبيانات المديرية." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DirSettings,
});

const FIELDS = [
  ...OFFICIAL_FIELDS,
  ["general_manager_name", "مدير عام المديرية"],
  ["department_head_name", "رئيس قسم المشاركة المجتمعية بالمديرية"],
] as const;

function DirSettings() {
  const qc = useQueryClient();
  const { data: settings } = useSuspenseQuery(dirSettingsQuery);
  const { data: me } = useMe();
  const upd = useServerFn(updateDirectorateCredentials);
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map(([k]) => [k, String(settings?.[k] ?? "")])));
  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("directorate_settings").update({ ...v, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) toast.error(error.message); else { toast.success("تم حفظ بيانات المديرية"); qc.invalidateQueries({ queryKey: ["directorate_settings"] }); qc.invalidateQueries({ queryKey: ["footer_settings"] }); }
  }
  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    try { await upd({ data: { username } }); toast.success("تم تغيير اسم المستخدم"); setUsername(""); qc.invalidateQueries({ queryKey: ["me"] }); }
    catch (err) { toast.error((err as Error).message); }
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    if (normalizePassword(pw) !== normalizePassword(pw2)) { toast.error("كلمتا المرور غير متطابقتين"); return; }
    try { await upd({ data: { password: pw } }); toast.success("تم تغيير كلمة المرور"); setPw(""); setPw2(""); }
    catch (err) { toast.error((err as Error).message); }
  }

  return (
    <div className="max-w-4xl space-y-5">
      <form onSubmit={save} className="grid gap-3 rounded-xl border bg-card p-5 md:grid-cols-2">
        <h3 className="flex items-center gap-2 font-bold md:col-span-2"><Landmark className="h-5 w-5 text-primary" /> البيانات الوظيفية والإدارية للمديرية</h3>
        {FIELDS.map(([k, l]) => <div key={k} className="space-y-1"><Label htmlFor={`dir-${k}`}>{l}</Label><Input id={`dir-${k}`} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>)}
        <p className="text-sm text-muted-foreground md:col-span-2">مصمم البرنامج الأستاذ / محمد نجم — إدارة أبوحماد التعليمية</p>
        <div className="md:col-span-2"><Button type="submit">حفظ البيانات</Button></div>
      </form>
      <div className="grid gap-5 md:grid-cols-2">
        <form onSubmit={saveUser} className="space-y-3 rounded-xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-bold"><UserCog className="h-5 w-5 text-primary" /> اسم المستخدم</h3>
          <p className="text-sm text-muted-foreground">الحالي: <span className="font-mono" dir="ltr">{me?.username}</span></p>
          <div className="space-y-1"><Label>اسم المستخدم الجديد</Label><Input dir="ltr" required value={username} onChange={(e) => setUsername(e.target.value)} /></div>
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
