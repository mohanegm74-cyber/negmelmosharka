import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Download, Plus, Printer, Search, Trash2, Users } from "lucide-react";
import { supabase } from "@/lib/sb";
import { MEMBER_FIELDS, membersQuery } from "@/lib/hierarchy";
import { exportExcel } from "@/lib/excel";
import { DistrictPlans } from "@/components/app/DistrictPlans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/members")({
  head: () => ({ meta: [{ title: "أعضاء القسم | المشاركة المجتمعية" }, { name: "description", content: "بيانات أعضاء قسم المشاركة المجتمعية بالإدارة." }, { property: "og:title", content: "أعضاء القسم | المشاركة المجتمعية" }, { property: "og:description", content: "بيانات أعضاء قسم المشاركة المجتمعية بالإدارة." }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(membersQuery),
  component: Members,
});

const empty = { name: "", code: "", specialty: "", hire_date: "", phone: "", address: "" };

function Members() {
  const qc = useQueryClient();
  const { data: members } = useSuspenseQuery(membersQuery);
  const [f, setF] = useState(empty);
  const [q, setQ] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["department_members"] });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("department_members").insert({ ...f, hire_date: f.hire_date || null });
    if (error) { toast.error(error.message); return; }
    toast.success("تمت إضافة العضو"); setF(empty); refresh();
  }
  async function save(id: string, k: string, v: string) {
    const { error } = await supabase.from("department_members").update({ [k]: k === "hire_date" ? v || null : v } as { name: string }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("تم الحفظ"); refresh(); }
  }
  async function remove(id: string) {
    if (!confirm("حذف هذا العضو؟")) return;
    const { error } = await supabase.from("department_members").delete().eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }
  const rows = members.filter((m) => !q || [m.name, m.code, m.specialty, m.phone].some((v) => (v ?? "").includes(q)));

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="no-print grid gap-3 rounded-xl border bg-card p-5 md:grid-cols-3">
        <h3 className="flex items-center gap-2 font-bold md:col-span-3"><Users className="h-5 w-5 text-primary" /> إضافة عضو بالقسم</h3>
        {MEMBER_FIELDS.map(([k, l]) => (
          <div key={k} className="space-y-1"><Label htmlFor={`m-${k}`}>{l}</Label>
            <Input id={`m-${k}`} type={k === "hire_date" ? "date" : "text"} required={k === "name"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
        ))}
        <div className="md:col-span-3"><Button type="submit"><Plus className="h-4 w-4" /> إضافة</Button></div>
      </form>
      <div className="no-print flex flex-wrap items-center gap-2">
        <div className="relative"><Search className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="h-9 w-64 pr-8" placeholder="بحث بالاسم أو الكود أو التخصص" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex-1" />
        <Button variant="secondary" onClick={() => exportExcel(rows.map((m) => Object.fromEntries(MEMBER_FIELDS.map(([k, l]) => [l, m[k] ?? ""]))), "أعضاء القسم")}><Download className="h-4 w-4" /> تصدير Excel</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted"><tr><th className="p-2 text-right">م</th>{MEMBER_FIELDS.map(([, l]) => <th key={l} className="p-2 text-right">{l}</th>)}<th className="no-print p-2" /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">لا يوجد أعضاء</td></tr>}
            {rows.map((m, i) => (
              <tr key={m.id} className="border-t">
                <td className="p-2">{i + 1}</td>
                {MEMBER_FIELDS.map(([k]) => (
                  <td key={k} className="p-1"><Input type={k === "hire_date" ? "date" : "text"} defaultValue={m[k] ?? ""} onBlur={(e) => e.target.value !== (m[k] ?? "") && save(m.id, k, e.target.value)} /></td>
                ))}
                <td className="no-print p-1"><Button size="sm" variant="ghost" className="text-destructive" aria-label="حذف" onClick={() => remove(m.id)}><Trash2 className="h-4 w-4" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DistrictPlans />
      <p className="text-xs text-muted-foreground">تُرسل هذه البيانات تلقائيًا مع التقرير عند الضغط على «إرسال للمديرية».</p>
    </div>
  );
}
