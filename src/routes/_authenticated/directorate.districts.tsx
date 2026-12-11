import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Building2, KeyRound, Download, Power, UserCog, Trash2, Save } from "lucide-react";
import { createDistrict, createDistrictsBulk, deleteDistricts, fillMissingDistrictPasswords, setDistrictActive, setDistrictPassword, setDistrictUsername } from "@/lib/directorate.functions";
import { districtCredsQuery, districtsQuery } from "@/lib/hierarchy";
import { supabase } from "@/lib/sb";
import { exportExcel } from "@/lib/excel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/directorate/districts")({
  head: () => ({ meta: [{ title: "الإدارات والحسابات | المشاركة المجتمعية" }, { name: "description", content: "الإدارات والحسابات في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "الإدارات والحسابات | المشاركة المجتمعية" }, { property: "og:description", content: "الإدارات والحسابات في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(districtsQuery), context.queryClient.ensureQueryData(districtCredsQuery)]),
  component: Districts,
});

function Districts() {
  const qc = useQueryClient();
  const { data: districts } = useSuspenseQuery(districtsQuery);
  const { data: creds } = useSuspenseQuery(districtCredsQuery);
  const create = useServerFn(createDistrict);
  const setPw = useServerFn(setDistrictPassword);
  const setUser = useServerFn(setDistrictUsername);
  const setActive = useServerFn(setDistrictActive);
  const fill = useServerFn(fillMissingDistrictPasswords);
  const bulk = useServerFn(createDistrictsBulk);
  const del = useServerFn(deleteDistricts);
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const edit = (id: string, k: string, v: string) => setEdits((e) => ({ ...e, [id]: { ...e[id], [k]: v } }));
  async function saveAll() {
    const entries = Object.entries(edits);
    if (!entries.length) { toast.info("لا توجد تعديلات غير محفوظة"); return; }
    setBusy(true);
    let failed = 0;
    for (const [id, upd] of entries) {
      const { error } = await supabase.from("districts").update(upd as { name: string }).eq("id", id);
      if (error) failed++;
    }
    setBusy(false); setEdits({});
    if (failed) toast.error(`تعذر حفظ ${failed} إدارة`); else toast.success("تم حفظ جميع التعديلات");
    refresh();
  }
  async function runDelete(input: { districtId?: string; all?: boolean }, msg: string) {
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      const r = await del({ data: input });
      if (r.deleted) toast.success(`تم حذف ${r.deleted} إدارة`);
      if (r.kept.length) toast.error(`لم تُحذف: ${r.kept.map((k) => `${k.name} (${k.reason})`).join("، ")}`, { duration: 12000 });
      refresh();
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }
  const [bulkText, setBulkText] = useState("");
  const [bulkResult, setBulkResult] = useState<{ name: string; username: string; password: string }[]>([]);
  async function addBulk() {
    setBusy(true);
    try {
      const r = await bulk({ data: { names: bulkText.split(/\r?\n/) } });
      setBulkResult(r.created);
      setBulkText("");
      toast.success(`تمت إضافة ${r.created.length} إدارة`);
      if (r.failed.length) toast.error(`تعذر إضافة: ${r.failed.map((f) => f.name).join("، ")}`);
      refresh();
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }
  const [f, setF] = useState({ name: "", username: "", manager_name: "", head_name: "" });
  const [busy, setBusy] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["districts"] }); qc.invalidateQueries({ queryKey: ["district_credentials"] }); };

  useEffect(() => {
    if (districts.some((d) => !creds[d.id])) fill().then((r) => { if (r.filled) refresh(); }).catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await create({ data: f });
      toast.success(`تمت إضافة الإدارة. المستخدم: ${r.username} • كلمة المرور: ${r.password}`, { duration: 15000 });
      setF({ name: "", username: "", manager_name: "", head_name: "" });
      refresh();
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }
  async function resetPw(id: string) {
    const manual = prompt("اكتب كلمة مرور جديدة، أو اتركها فارغة لتوليد كلمة تلقائيًا:") ;
    if (manual === null) return;
    try { const r = await setPw({ data: { districtId: id, password: manual } }); toast.success(`كلمة المرور الجديدة: ${r.password}`, { duration: 15000 }); refresh(); }
    catch (err) { toast.error((err as Error).message); }
  }
  async function changeUser(id: string, cur: string) {
    const u = prompt("اسم المستخدم الجديد (أحرف إنجليزية وأرقام):", cur);
    if (!u) return;
    try { const r = await setUser({ data: { districtId: id, username: u } }); toast.success(`اسم المستخدم الجديد: ${r.username}`); refresh(); }
    catch (err) { toast.error((err as Error).message); }
  }
  async function toggle(id: string, active: boolean) {
    if (!confirm(active ? "تفعيل حساب الإدارة؟" : "إيقاف حساب الإدارة؟ لن تتمكن من الدخول.")) return;
    await setActive({ data: { districtId: id, active } });
    refresh();
  }
  async function saveField(id: string, key: "name" | "manager_name" | "head_name" | "phone", value: string) {
    const { error } = await supabase.from("districts").update({ [key]: value } as { name: string }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("تم الحفظ"); refresh(); }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="grid gap-3 rounded-xl border bg-card p-5 md:grid-cols-5">
        <h3 className="flex items-center gap-2 font-bold md:col-span-5"><Building2 className="h-5 w-5 text-primary" /> إضافة إدارة تعليمية</h3>
        <div className="space-y-1"><Label>اسم الإدارة</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="space-y-1"><Label>اسم المستخدم (إنجليزي)</Label><Input dir="ltr" required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></div>
        <div className="space-y-1"><Label>مدير عام الإدارة</Label><Input value={f.manager_name} onChange={(e) => setF({ ...f, manager_name: e.target.value })} /></div>
        <div className="space-y-1"><Label>رئيس قسم المشاركة</Label><Input value={f.head_name} onChange={(e) => setF({ ...f, head_name: e.target.value })} /></div>
        <div className="flex items-end"><Button type="submit" className="w-full" disabled={busy}>إضافة وتوليد كلمة المرور</Button></div>
      </form>

      <div className="space-y-3 rounded-xl border bg-card p-5">
        <h3 className="flex items-center gap-2 font-bold"><Building2 className="h-5 w-5 text-primary" /> إضافة إدارات دفعة واحدة</h3>
        <p className="text-sm text-muted-foreground">اكتب أو الصق اسم كل إدارة في سطر (يمكن النسخ من عمود في Excel)، وسيتم توليد اسم المستخدم وكلمة المرور تلقائيًا.</p>
        <textarea className="min-h-36 w-full rounded-md border bg-background p-2 text-sm" value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder={"إدارة الزقازيق التعليمية\nإدارة بلبيس التعليمية"} />
        <Button onClick={addBulk} disabled={busy || !bulkText.trim()}>إضافة الكل وتوليد الحسابات</Button>
        {bulkResult.length > 0 && (
          <div className="space-y-2">
            <table className="w-full text-sm"><thead className="bg-muted"><tr>{["الإدارة", "اسم المستخدم", "كلمة المرور"].map((h) => <th key={h} className="p-2 text-right">{h}</th>)}</tr></thead>
              <tbody>{bulkResult.map((r) => <tr key={r.username} className="border-t"><td className="p-2">{r.name}</td><td className="p-2 font-mono" dir="ltr">{r.username}</td><td className="p-2 font-mono" dir="ltr">{r.password}</td></tr>)}</tbody></table>
            <Button variant="secondary" size="sm" onClick={() => exportExcel(bulkResult.map((r) => ({ "الإدارة": r.name, "اسم المستخدم": r.username, "كلمة المرور": r.password })), "الإدارات المضافة")}><Download className="h-4 w-4" /> تصدير Excel</Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={saveAll} disabled={busy}><Save className="h-4 w-4" /> حفظ الكل</Button>
        <Button variant="destructive" disabled={busy || !districts.length} onClick={() => runDelete({ all: true }, "حذف جميع حسابات الإدارات؟ الإدارات المرتبطة بمدارس لن تُحذف حفاظًا على البيانات.")}><Trash2 className="h-4 w-4" /> حذف الكل</Button>
        <Button variant="secondary" onClick={() => exportExcel(districts.map((d) => ({ "الإدارة": d.name, "اسم المستخدم": d.username, "كلمة المرور": creds[d.id] ?? "", "مدير الإدارة": d.manager_name, "رئيس القسم": d.head_name, "الحالة": d.active ? "مفعّل" : "موقوف" })), "حسابات الإدارات")}><Download className="h-4 w-4" /> تصدير الحسابات Excel</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted"><tr>{["الإدارة", "مدير عام الإدارة", "رئيس القسم", "اسم المستخدم", "كلمة المرور", "الحالة", "إجراءات"].map((h) => <th key={h} className="p-3 text-right">{h}</th>)}</tr></thead>
          <tbody>
            {districts.map((d) => (
              <tr key={d.id} className="border-t">
                <td className="p-2"><Input defaultValue={d.name} onChange={(e) => edit(d.id, "name", e.target.value)} onBlur={(e) => { if (e.target.value !== d.name) { saveField(d.id, "name", e.target.value); setEdits(({ [d.id]: _, ...rest }) => rest); } }} /></td>
                <td className="p-2"><Input defaultValue={d.manager_name} onChange={(e) => edit(d.id, "manager_name", e.target.value)} onBlur={(e) => { if (e.target.value !== d.manager_name) { saveField(d.id, "manager_name", e.target.value); setEdits(({ [d.id]: _, ...rest }) => rest); } }} /></td>
                <td className="p-2"><Input defaultValue={d.head_name} onChange={(e) => edit(d.id, "head_name", e.target.value)} onBlur={(e) => { if (e.target.value !== d.head_name) { saveField(d.id, "head_name", e.target.value); setEdits(({ [d.id]: _, ...rest }) => rest); } }} /></td>
                <td className="p-2 font-mono" dir="ltr">{d.username}</td>
                <td className="p-2 font-mono" dir="ltr">{creds[d.id] ?? "—"}</td>
                <td className="p-2">{d.active ? <span className="text-success">مفعّل</span> : <span className="text-destructive">موقوف</span>}</td>
                <td className="p-2">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" title="تغيير/إعادة تعيين كلمة المرور" onClick={() => resetPw(d.id)}><KeyRound className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" title="تغيير اسم المستخدم" onClick={() => changeUser(d.id, d.username)}><UserCog className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" title={d.active ? "إيقاف" : "تفعيل"} onClick={() => toggle(d.id, !d.active)}><Power className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" className="text-destructive" title="حذف" aria-label={`حذف ${d.name}`} onClick={() => runDelete({ districtId: d.id }, `حذف حساب ${d.name}؟`)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
