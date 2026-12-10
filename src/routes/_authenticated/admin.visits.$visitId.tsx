import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, X, Save, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { schoolsQuery, logActivity } from "@/lib/queries";
import { VISIT_ITEMS } from "@/lib/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/visits/$visitId")({
  head: () => ({ meta: [{ title: "تفاصيل الزيارة المدرسية | المشاركة المجتمعية" }, { name: "description", content: "تفاصيل الزيارة المدرسية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "تفاصيل الزيارة المدرسية | المشاركة المجتمعية" }, { property: "og:description", content: "تفاصيل الزيارة المدرسية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (s: Record<string, unknown>) => ({ school: typeof s["school"] === "string" ? s["school"] : undefined }),
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(schoolsQuery);
    if (params.visitId === "new") return { visit: null };
    const { data, error } = await supabase.from("visits").select("*").eq("id", params.visitId).single();
    if (error) throw error;
    return { visit: data };
  },
  component: VisitForm,
});

function VisitForm() {
  const { visit } = Route.useLoaderData();
  const { school: preSchool } = Route.useSearch();
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const pre = schools.find((s) => s.id === preSchool);
  const [f, setF] = useState({
    school_id: visit?.school_id ?? pre?.id ?? "",
    visit_date: visit?.visit_date ?? new Date().toISOString().slice(0, 10),
    principal_name: visit?.principal_name ?? pre?.principal_name ?? "",
    officer_name: visit?.officer_name ?? pre?.officer_name ?? "",
    items: (visit?.items ?? {}) as Record<string, string | undefined>,
    notes: visit?.notes ?? "",
    recommendations: visit?.recommendations ?? "",
    actions: visit?.actions ?? "",
    next_followup: visit?.next_followup ?? "",
  });
  const school = schools.find((s) => s.id === f.school_id);

  function pickSchool(id: string) {
    const s = schools.find((x) => x.id === id);
    setF({ ...f, school_id: id, principal_name: s?.principal_name ?? "", officer_name: s?.officer_name ?? "" });
  }

  async function save() {
    if (!f.school_id) { toast.error("اختر المدرسة"); return; }
    const payload = { ...f, next_followup: f.next_followup || null, created_by_name: "الإدارة", updated_at: new Date().toISOString() };
    const res = visit
      ? await supabase.from("visits").update(payload).eq("id", visit.id).select("id").single()
      : await supabase.from("visits").insert(payload).select("id").single();
    if (res.error) { toast.error(res.error.message); return; }
    if (!visit) await logActivity(f.school_id, `سُجلت زيارة ميدانية بتاريخ ${f.visit_date}`, "الإدارة");
    toast.success("تم حفظ الزيارة");
    qc.invalidateQueries({ queryKey: ["visits"] });
    if (!visit) navigate({ to: "/admin/visits/$visitId", params: { visitId: res.data.id }, search: { school: undefined }, replace: true });
  }
  async function remove() {
    if (!visit || !confirm("حذف هذه الزيارة؟")) return;
    await supabase.from("visits").delete().eq("id", visit.id);
    qc.invalidateQueries({ queryKey: ["visits"] });
    navigate({ to: "/admin/visits" });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 rounded-xl border bg-card p-5 md:p-8">
      <div className="text-center">
        <p className="text-xs text-muted-foreground">مديرية التربية والتعليم بالشرقية – إدارة أبو حماد التعليمية – قسم المشاركة المجتمعية</p>
        <h2 className="mt-1 text-2xl font-bold">نموذج متابعة وزيارة ميدانية</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1"><Label>المدرسة</Label>
          <select className="no-print h-9 w-full rounded-md border bg-background px-2 text-sm" value={f.school_id} onChange={(e) => pickSchool(e.target.value)}>
            <option value="">اختر المدرسة</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <p className="hidden font-semibold print:block">{school?.name}</p>
        </div>
        <div className="space-y-1"><Label>تاريخ الزيارة</Label><Input type="date" value={f.visit_date} onChange={(e) => setF({ ...f, visit_date: e.target.value })} /></div>
        <div className="space-y-1"><Label>اسم مدير المدرسة</Label><Input value={f.principal_name} onChange={(e) => setF({ ...f, principal_name: e.target.value })} /></div>
        <div className="space-y-1"><Label>اسم مسؤول المشاركة المجتمعية</Label><Input value={f.officer_name} onChange={(e) => setF({ ...f, officer_name: e.target.value })} /></div>
      </div>
      <div>
        <h3 className="mb-2 font-bold">عناصر المتابعة</h3>
        <ul className="divide-y rounded-lg border">
          {VISIT_ITEMS.map((item, i) => {
            const v = f.items[i];
            const set = (val: string) => setF({ ...f, items: { ...f.items, [i]: v === val ? undefined : val } });
            return (
              <li key={i} className="flex items-center justify-between gap-2 p-3 text-sm">
                <span>{item}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => set("yes")} className={`flex items-center gap-1 rounded-md border px-3 py-1 text-xs ${v === "yes" ? "border-success bg-success text-success-foreground" : ""}`}><Check className="h-3.5 w-3.5" /> موجود</button>
                  <button type="button" onClick={() => set("no")} className={`flex items-center gap-1 rounded-md border px-3 py-1 text-xs ${v === "no" ? "border-destructive bg-destructive text-destructive-foreground" : ""}`}><X className="h-3.5 w-3.5" /> غير موجود</button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {(["notes", "recommendations", "actions"] as const).map((k) => (
        <div key={k} className="space-y-1"><Label>{{ notes: "الملاحظات", recommendations: "التوصيات", actions: "الإجراءات المطلوبة" }[k]}</Label><Textarea rows={3} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
      ))}
      <div className="space-y-1 md:w-1/2"><Label>موعد المتابعة القادمة</Label><Input type="date" value={f.next_followup} onChange={(e) => setF({ ...f, next_followup: e.target.value })} /></div>
      <div className="hidden grid-cols-2 gap-8 pt-10 text-center text-sm print:grid"><p>توقيع القائم بالزيارة</p><p>توقيع مدير المدرسة</p></div>
      <div className="no-print flex flex-wrap gap-2">
        <Button onClick={save}><Save className="h-4 w-4" /> حفظ الزيارة</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة التقرير</Button>
        {visit && <Button variant="ghost" className="text-destructive" onClick={remove}><Trash2 className="h-4 w-4" /> حذف</Button>}
      </div>
    </div>
  );
}
