import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Megaphone, Pencil, Trash2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { fmtDate } from "@/lib/queries";
import { dirAnnouncementsQuery, districtsQuery } from "@/lib/hierarchy";
import { ANNOUNCEMENT_KINDS } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/directorate/announcements")({
  head: () => ({ meta: [{ title: "إعلانات المديرية | المشاركة المجتمعية" }, { name: "description", content: "إعلانات المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "إعلانات المديرية | المشاركة المجتمعية" }, { property: "og:description", content: "إعلانات المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(dirAnnouncementsQuery), context.queryClient.ensureQueryData(districtsQuery)]),
  component: DirAnnouncements,
});

const empty = { id: "", title: "", body: "", kind: "announcement", target_all: true, target_district_ids: [] as string[] };

function DirAnnouncements() {
  const qc = useQueryClient();
  const { data: list } = useSuspenseQuery(dirAnnouncementsQuery);
  const { data: districts } = useSuspenseQuery(districtsQuery);
  const [f, setF] = useState(empty);
  const refresh = () => qc.invalidateQueries({ queryKey: ["directorate_announcements"] });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.target_all && !f.target_district_ids.length) { toast.error("اختر إدارة واحدة على الأقل"); return; }
    const { id, ...payload } = f;
    const res = id ? await supabase.from("directorate_announcements").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id) : await supabase.from("directorate_announcements").insert(payload);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success(id ? "تم التعديل" : "تم الإرسال للإدارات");
    setF(empty);
    refresh();
  }
  async function del(id: string) {
    if (!confirm("حذف الإعلان؟")) return;
    await supabase.from("directorate_announcements").delete().eq("id", id);
    refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-bold"><Megaphone className="h-5 w-5 text-primary" /> {f.id ? "تعديل" : "إعلان / تعليمات للإدارات"}</h3>
        <div className="space-y-1"><Label>النوع</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(ANNOUNCEMENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="space-y-1"><Label>العنوان</Label><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div className="space-y-1"><Label>النص</Label><Textarea rows={4} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" checked={f.target_all} onChange={() => setF({ ...f, target_all: true })} /> جميع الإدارات</label>
          <label className="flex items-center gap-2"><input type="radio" checked={!f.target_all} onChange={() => setF({ ...f, target_all: false })} /> إدارات محددة</label>
        </div>
        {!f.target_all && (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2 text-sm">
            {districts.map((d) => <label key={d.id} className="flex items-center gap-2"><input type="checkbox" checked={f.target_district_ids.includes(d.id)} onChange={(e) => setF({ ...f, target_district_ids: e.target.checked ? [...f.target_district_ids, d.id] : f.target_district_ids.filter((x) => x !== d.id) })} />{d.name}</label>)}
          </div>
        )}
        <div className="flex gap-2">
          <Button type="submit"><Send className="h-4 w-4" /> {f.id ? "حفظ" : "إرسال"}</Button>
          {f.id && <Button type="button" variant="ghost" onClick={() => setF(empty)}>إلغاء</Button>}
        </div>
      </form>
      <div className="space-y-3">
        {list.length === 0 && <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">لا توجد إعلانات</p>}
        {list.map((a) => (
          <div key={a.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div><span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{ANNOUNCEMENT_KINDS[a.kind] ?? a.kind}</span><h4 className="mt-2 font-bold">{a.title}</h4></div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setF({ id: a.id, title: a.title, body: a.body, kind: a.kind, target_all: a.target_all, target_district_ids: a.target_district_ids })}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(a.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm">{a.body}</p>
            <p className="mt-2 text-xs text-muted-foreground">{a.target_all ? "جميع الإدارات" : `${a.target_district_ids.length} إدارة`} • {fmtDate(a.created_at, true)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
