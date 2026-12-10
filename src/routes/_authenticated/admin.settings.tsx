import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, UserCog } from "lucide-react";
import { updateAdminCredentials } from "@/lib/admin.functions";
import { useMe } from "@/hooks/use-me";
import { normalizePassword, normalizeUsername } from "@/lib/domain";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/settings")({ component: Settings });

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
    <div className="grid max-w-4xl gap-5 md:grid-cols-2">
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
  );
}
