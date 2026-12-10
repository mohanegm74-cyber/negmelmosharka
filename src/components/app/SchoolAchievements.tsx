import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Plus, Printer, Send, Trash2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { logActivity, fmtDate } from "@/lib/queries";
import { ACH_FIELDS, emptyAchievement, schoolAchievementsQuery, toRow, type Achievement } from "@/lib/achievements";
import { AchievementsTable } from "./AchievementsTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SchoolAchievements({ schoolId, schoolName, byName, mode }: { schoolId: string; schoolName: string; byName: string; mode: "admin" | "school" }) {
  const qc = useQueryClient();
  const { data: rows = [], isLoading } = useQuery(schoolAchievementsQuery(schoolId));
  const [form, setForm] = useState<Record<string, string | number>>(emptyAchievement());
  const [editId, setEditId] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["achievements"] });

  const save = useMutation({
    mutationFn: async () => {
      if (!String(form["activity_name"] ?? "").trim()) throw new Error("اكتب اسم النشاط أو المبادرة");
      const row = { ...toRow(form), updated_at: new Date().toISOString(), created_by_name: byName };
      const res = editId
        ? await supabase.from("school_achievements").update(row as never).eq("id", editId)
        : await supabase.from("school_achievements").insert({ ...row, school_id: schoolId } as never);
      if (res.error) throw res.error;
    },
    onSuccess: () => { toast.success(editId ? "تم تعديل النشاط" : "تمت إضافة النشاط"); setForm(emptyAchievement()); setEditId(null); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  async function remove(id: string) {
    if (!confirm("حذف هذا النشاط؟")) return;
    const { error } = await supabase.from("school_achievements").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    refresh();
  }

  async function submitAll() {
    if (!rows.length) { toast.error("لا توجد أنشطة للإرسال"); return; }
    const { error } = await supabase.from("school_achievements").update({ submitted_at: new Date().toISOString() } as never).eq("school_id", schoolId);
    if (error) { toast.error(error.message); return; }
    await logActivity(schoolId, `أرسلت المدرسة بيان إنجازات المشاركة المجتمعية (${rows.length} نشاط)`, byName);
    toast.success("تم إرسال الإنجازات للإدارة");
    refresh();
  }

  function edit(a: Achievement) {
    setEditId(a.id);
    setForm(Object.fromEntries(ACH_FIELDS.map((f) => [f.key, (a as Record<string, string | number | null>)[f.key] ?? ""])));
  }

  const lastSent = rows.map((r) => r.submitted_at).filter(Boolean).sort().pop();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">إنجازات المشاركة المجتمعية</h3>
          <p className="text-xs text-muted-foreground">{rows.length} نشاط • آخر إرسال: {fmtDate(lastSent, true)}</p>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="outline" onClick={() => window.print()} disabled={!rows.length}><Printer className="h-4 w-4" /> طباعة البيان</Button>
          {mode === "school" && <Button onClick={submitAll}><Send className="h-4 w-4" /> إرسال الإنجازات للإدارة</Button>}
        </div>
      </div>

      <div className="no-print rounded-lg border bg-muted/30 p-4">
        <p className="mb-3 font-semibold">{editId ? "تعديل نشاط" : "إضافة نشاط / مبادرة جديدة"}</p>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {ACH_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1">
              <Label htmlFor={`ach-${f.key}`} className="text-xs">{f.group ? `${f.group}: ${f.label}` : f.label}</Label>
              <Input id={`ach-${f.key}`} type={f.type} min={f.type === "number" ? 0 : undefined} value={form[f.key] ?? ""} onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{editId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {editId ? "حفظ التعديل" : "إضافة النشاط"}</Button>
          {editId && <Button variant="ghost" onClick={() => { setEditId(null); setForm(emptyAchievement()); }}><X className="h-4 w-4" /> إلغاء</Button>}
        </div>
      </div>

      {isLoading ? <p className="text-sm text-muted-foreground">جارٍ التحميل...</p> : (
        <AchievementsTable rows={rows} title={`بيان إنجازات المشاركة المجتمعية – ${schoolName}`}
          actions={(a) => (
            <div className="flex gap-1">
              <button onClick={() => edit(a)} className="rounded p-1 hover:bg-muted" aria-label="تعديل"><Pencil className="h-3.5 w-3.5" /></button>
              <button onClick={() => remove(a.id)} className="rounded p-1 text-destructive hover:bg-destructive/10" aria-label="حذف"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          )} />
      )}
    </div>
  );
}
