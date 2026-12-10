import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Megaphone, Pencil, Trash2, Send, BellRing } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { announcementsQuery, fmtDate, schoolsQuery } from "@/lib/queries";
import { ANNOUNCEMENT_KINDS } from "@/lib/domain";
import { dirAnnouncementsQuery } from "@/lib/hierarchy";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  head: () => ({ meta: [{ title: "إعلانات الإدارة | المشاركة المجتمعية" }, { name: "description", content: "إعلانات الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "إعلانات الإدارة | المشاركة المجتمعية" }, { property: "og:description", content: "إعلانات الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(announcementsQuery), context.queryClient.ensureQueryData(schoolsQuery)]),
  component: AnnouncementsPage,
});

const KINDS = ANNOUNCEMENT_KINDS;
const empty = { id: "", title: "", body: "", kind: "announcement", target_all: true, target_school_ids: [] as string[] };

function AnnouncementsPage() {
  const qc = useQueryClient();
  const { data: list } = useSuspenseQuery(announcementsQuery);
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: fromDir = [] } = useQuery(dirAnnouncementsQuery);
  const [f, setF] = useState(empty);
  const refresh = () => qc.invalidateQueries({ queryKey: ["announcements"] });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.target_all && f.target_school_ids.length === 0) { toast.error("اختر مدرسة واحدة على الأقل"); return; }
    const { id, ...payload } = f;
    const res = id ? await supabase.from("announcements").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id) : await supabase.from("announcements").insert(payload);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success(id ? "تم تعديل الإعلان" : "تم إرسال الإعلان");
    setF(empty);
    refresh();
  }
  async function del(id: string) {
    if (!confirm("حذف الإعلان؟")) return;
    await supabase.from("announcements").delete().eq("id", id);
    refresh();
  }
  async function alertIncomplete() {
    const ids = schools.filter((s) => s.progress < 100).map((s) => s.id);
    if (!ids.length) { toast.info("كل المدارس استكملت بياناتها"); return; }
    const { error } = await supabase.from("announcements").insert({ title: "تنبيه: بيانات ناقصة", body: "برجاء استكمال جميع تبويبات ملف المشاركة المجتمعية ورفع المستندات المطلوبة في أقرب وقت.", kind: "alert", target_all: false, target_school_ids: ids });
    if (error) { toast.error(error.message); return; }
    toast.success(`تم إرسال التنبيه إلى ${ids.length} مدرسة`);
    refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-bold"><Megaphone className="h-5 w-5 text-primary" /> {f.id ? "تعديل الإعلان" : "إعلان جديد"}</h3>
        <div className="space-y-1"><Label>النوع</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="space-y-1"><Label>العنوان</Label><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div className="space-y-1"><Label>النص</Label><Textarea rows={4} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" checked={f.target_all} onChange={() => setF({ ...f, target_all: true })} /> جميع المدارس</label>
          <label className="flex items-center gap-2"><input type="radio" checked={!f.target_all} onChange={() => setF({ ...f, target_all: false })} /> مدارس محددة</label>
        </div>
        {!f.target_all && (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2 text-sm">
            {schools.map((s) => (
              <label key={s.id} className="flex items-center gap-2"><input type="checkbox" checked={f.target_school_ids.includes(s.id)} onChange={(e) => setF({ ...f, target_school_ids: e.target.checked ? [...f.target_school_ids, s.id] : f.target_school_ids.filter((x) => x !== s.id) })} />{s.name}</label>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <Button type="submit"><Send className="h-4 w-4" /> {f.id ? "حفظ التعديل" : "إرسال"}</Button>
          {f.id && <Button type="button" variant="ghost" onClick={() => setF(empty)}>إلغاء</Button>}
        </div>
        <Button type="button" variant="secondary" className="w-full" onClick={alertIncomplete}><BellRing className="h-4 w-4" /> تنبيه المدارس ذات البيانات الناقصة</Button>
      </form>
      <div className="space-y-3">
        {fromDir.length > 0 && (
          <div className="space-y-2 rounded-xl border border-gold/40 bg-accent/30 p-4">
            <h3 className="font-bold">تعليمات وإعلانات واردة من المديرية</h3>
            {fromDir.map((a) => (
              <div key={a.id} className="rounded-lg border bg-card p-3">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{KINDS[a.kind] ?? a.kind}</span>
                <h4 className="mt-1 font-bold">{a.title}</h4>
                <p className="whitespace-pre-wrap text-sm">{a.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{fmtDate(a.created_at, true)}</p>
              </div>
            ))}
          </div>
        )}
        <h3 className="font-bold">إعلانات الإدارة للمدارس</h3>
        {list.length === 0 && <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">لا توجد إعلانات</p>}
        {list.map((a) => (
          <div key={a.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className={`rounded-full px-2 py-0.5 text-xs ${a.kind === "alert" ? "bg-destructive/10 text-destructive" : a.kind === "instruction" ? "bg-accent text-accent-foreground" : "bg-primary/10 text-primary"}`}>{KINDS[a.kind] ?? a.kind}</span>
                <h4 className="mt-2 font-bold">{a.title}</h4>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setF({ id: a.id, title: a.title, body: a.body, kind: a.kind, target_all: a.target_all, target_school_ids: a.target_school_ids })}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(a.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm">{a.body}</p>
            <p className="mt-2 text-xs text-muted-foreground">{a.target_all ? "جميع المدارس" : `${a.target_school_ids.length} مدرسة`} • {fmtDate(a.created_at, true)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
