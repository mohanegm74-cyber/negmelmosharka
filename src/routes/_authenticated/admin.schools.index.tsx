import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Plus, ListPlus, Search, FileSpreadsheet, Download, KeyRound, Trash2, Power, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { schoolsQuery, credentialsQuery, logActivity } from "@/lib/queries";
import { createSchools, deleteSchool, fillMissingPasswords, setSchoolActive, setSchoolPassword } from "@/lib/admin.functions";
import { STAGES, SCHOOL_TYPES } from "@/lib/domain";
import { exportExcel, readExcel } from "@/lib/excel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProgressBar } from "@/components/app/StatCard";

export const Route = createFileRoute("/_authenticated/admin/schools/")({
  head: () => ({ meta: [{ title: "المدارس والحسابات | المشاركة المجتمعية" }, { name: "description", content: "المدارس والحسابات في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "المدارس والحسابات | المشاركة المجتمعية" }, { property: "og:description", content: "المدارس والحسابات في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(schoolsQuery), context.queryClient.ensureQueryData(credentialsQuery)]),
  component: SchoolsPage,
});

type Cred = { name: string; username: string; password: string; ok: boolean; error?: string };

const COLS: Record<string, string> = { code: "كود المدرسة", name: "اسم المدرسة", stage: "المرحلة", school_type: "النوع", address: "العنوان", principal_name: "مدير المدرسة", phone: "هاتف المدرسة" };

function SchoolsPage() {
  const qc = useQueryClient();
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: pw } = useSuspenseQuery(credentialsQuery);
  const [addOpen, setAddOpen] = useState(false);
  const [creds, setCreds] = useState<Cred[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [pwFor, setPwFor] = useState<{ id: string; name: string } | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [q, setQ] = useState("");
  const [fStage, setFStage] = useState("");
  const [fType, setFType] = useState("");
  const qq = q.trim().toLowerCase();
  const filtered = schools.filter((s) =>
    (!fStage || s.stage === fStage) && (!fType || s.school_type === fType) &&
    (!qq || s.name.toLowerCase().includes(qq) || s.username.toLowerCase().includes(qq) || s.code.toLowerCase().includes(qq)));
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["schools"] }); qc.invalidateQueries({ queryKey: ["school_credentials"] }); };
  useEffect(() => { fillMissingPasswords().then((r) => { if (r.filled) refresh(); }).catch(() => {}); }, []);

  async function create(list: Record<string, string | undefined>[]) {
    setBusy(true);
    try {
      const { results } = await createSchools({ data: { schools: list as never } });
      setCreds(results);
      const ok = results.filter((r) => r.ok).length;
      toast.success(`تم إنشاء ${ok} مدرسة`);
      await logActivity(null, `أضافت الإدارة ${ok} مدرسة`, "الإدارة");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function importExcel(f: File | undefined) {
    if (!f) return;
    const rows = await readExcel(f);
    const inv = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [v, k]));
    const list = rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [inv[k.trim()] ?? k, String(v).trim()]))).filter((r) => r["name"]);
    if (!list.length) { toast.error("لم يتم العثور على عمود 'اسم المدرسة' في الملف"); return; }
    await create(list);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function resetPw(id: string, password?: string) {
    try {
      const r = await setSchoolPassword({ data: { schoolId: id, password } });
      const s = schools.find((x) => x.id === id);
      setCreds([{ name: s?.name ?? "", username: r.username, password: r.password, ok: true }]);
      refresh();
      setPwFor(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function toggle(id: string, active: boolean) {
    await setSchoolActive({ data: { schoolId: id, active } });
    toast.success(active ? "تم تفعيل الحساب" : "تم إيقاف الحساب");
    refresh();
  }

  async function remove(id: string, name: string) {
    if (!confirm(`حذف مدرسة "${name}" وجميع بياناتها نهائيًا؟`)) return;
    await deleteSchool({ data: { schoolId: id } });
    toast.success("تم الحذف");
    refresh();
  }

  const accountsRows = () => schools.map((s) => ({ "اسم المدرسة": s.name, "الكود": s.code, "اسم المستخدم": s.username, "كلمة المرور": pw[s.id] ?? "", "المرحلة": s.stage, "مسؤول المشاركة": s.officer_name, "الحالة": s.active ? "نشط" : "موقوف" }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 no-print">
        <Button onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> إضافة مدرسة</Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => importExcel(e.target.files?.[0])} />
        <Button variant="secondary" onClick={() => setBulkOpen(true)}><ListPlus className="h-4 w-4" /> إضافة دفعة واحدة</Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} استيراد من Excel</Button>
        <Button variant="outline" onClick={() => exportExcel([Object.fromEntries(Object.values(COLS).map((v) => [v, ""]))], "نموذج-استيراد-المدارس")}><Download className="h-4 w-4" /> تحميل نموذج Excel</Button>
        <Button variant="outline" onClick={() => schools.length && exportExcel(accountsRows(), "حسابات-المدارس")}><Download className="h-4 w-4" /> تصدير الحسابات</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة</Button>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pr-8" placeholder="بحث بالاسم أو اسم المستخدم" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="h-9 rounded-md border bg-background px-2 text-sm" value={fStage} onChange={(e) => setFStage(e.target.value)}><option value="">كل المراحل</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="h-9 rounded-md border bg-background px-2 text-sm" value={fType} onChange={(e) => setFType(e.target.value)}><option value="">كل الأنواع</option>{SCHOOL_TYPES.map((s) => <option key={s}>{s}</option>)}</select>
        <span className="self-center text-sm text-muted-foreground">{filtered.length} من {schools.length}</span>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50 text-right"><th className="p-3">المدرسة</th><th className="p-3">اسم المستخدم</th><th className="p-3">كلمة المرور</th><th className="p-3">المرحلة</th><th className="p-3 w-40">الاستكمال</th><th className="p-3">الحساب</th><th className="p-3 no-print">إجراءات</th></tr></thead>
          <tbody>
            {schools.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">لا توجد مدارس بعد</td></tr>}
            {schools.length > 0 && filtered.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">لا توجد نتائج مطابقة</td></tr>}
            {filtered.map((s) => (
              <tr key={s.id} className="border-b">
                <td className="p-3"><Link to="/admin/schools/$id" params={{ id: s.id }} className="font-semibold text-primary hover:underline">{s.name}</Link></td>
                <td className="p-3 font-mono" dir="ltr">{s.username}</td>
                <td className="p-3 font-mono" dir="ltr">{pw[s.id] ?? "—"}</td>
                <td className="p-3">{s.stage || "—"}</td>
                <td className="p-3"><ProgressBar value={s.progress} /></td>
                <td className="p-3">{s.active ? <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">نشط</span> : <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">موقوف</span>}</td>
                <td className="p-3 no-print">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" title="كلمة المرور" onClick={() => setPwFor({ id: s.id, name: s.name })}><KeyRound className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" title={s.active ? "إيقاف" : "تفعيل"} onClick={() => toggle(s.id, !s.active)}><Power className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" title="حذف" className="text-destructive" onClick={() => remove(s.id, s.name)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BulkDialog open={bulkOpen} onOpenChange={setBulkOpen} busy={busy} onSubmit={async (list) => { await create(list); setBulkOpen(false); }} />
      <AddDialog open={addOpen} onOpenChange={setAddOpen} busy={busy} onSubmit={async (s) => { await create([s]); setAddOpen(false); }} />

      <Dialog open={!!pwFor} onOpenChange={(o) => !o && setPwFor(null)}>
        <DialogContent dir="rtl">
          <DialogHeader><DialogTitle>كلمة مرور: {pwFor?.name}</DialogTitle></DialogHeader>
          <PwForm onAuto={() => pwFor && resetPw(pwFor.id)} onManual={(p) => pwFor && resetPw(pwFor.id, p)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!creds} onOpenChange={(o) => !o && setCreds(null)}>
        <DialogContent dir="rtl" className="max-w-2xl">
          <DialogHeader><DialogTitle>بيانات الدخول</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">كلمات المرور مولّدة تلقائيًا ومحفوظة وتظهر دائمًا في جدول المدارس، ولا يغيّرها إلا مسؤول الإدارة.</p>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-right"><th className="p-2">المدرسة</th><th className="p-2">اسم المستخدم</th><th className="p-2">كلمة المرور</th></tr></thead>
              <tbody>{creds?.map((c, i) => (
                <tr key={i} className="border-b"><td className="p-2">{c.name}</td><td className="p-2 font-mono" dir="ltr">{c.username}</td><td className="p-2 font-mono" dir="ltr">{c.ok ? c.password : <span className="text-destructive">{c.error}</span>}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <Button onClick={() => creds && exportExcel(creds.filter((c) => c.ok).map((c) => ({ "اسم المدرسة": c.name, "اسم المستخدم": c.username, "كلمة المرور": c.password })), "بيانات-دخول-المدارس")}><Download className="h-4 w-4" /> تصدير Excel</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PwForm({ onAuto, onManual }: { onAuto: () => void; onManual: (p: string) => void }) {
  const [p, setP] = useState("");
  return (
    <div className="space-y-4">
      <Button className="w-full" onClick={onAuto}>توليد كلمة مرور جديدة تلقائيًا</Button>
      <div className="flex gap-2">
        <Input dir="ltr" placeholder="أو اكتب كلمة مرور (6 أحرف على الأقل)" value={p} onChange={(e) => setP(e.target.value)} />
        <Button variant="secondary" disabled={p.length < 6} onClick={() => onManual(p)}>حفظ</Button>
      </div>
    </div>
  );
}

function AddDialog({ open, onOpenChange, onSubmit, busy }: { open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (s: Record<string, string | undefined>) => void; busy: boolean }) {
  const [f, setF] = useState<Record<string, string | undefined>>({});
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl">
        <DialogHeader><DialogTitle>إضافة مدرسة</DialogTitle></DialogHeader>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); onSubmit(f); setF({}); }}>
          <div className="space-y-1"><Label>اسم المدرسة *</Label><Input required value={f["name"] ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-1"><Label>كود المدرسة (يصبح اسم المستخدم – أحرف إنجليزية/أرقام، اتركه فارغًا للتوليد)</Label><Input dir="ltr" value={f["code"] ?? ""} onChange={(e) => setF({ ...f, code: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>المرحلة</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f["stage"] ?? ""} onChange={(e) => setF({ ...f, stage: e.target.value })}><option value="">—</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="space-y-1"><Label>النوع</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={f["school_type"] ?? ""} onChange={(e) => setF({ ...f, school_type: e.target.value })}><option value="">—</option>{SCHOOL_TYPES.map((s) => <option key={s}>{s}</option>)}</select></div>
          </div>
          <div className="space-y-1"><Label>مدير المدرسة</Label><Input value={f["principal_name"] ?? ""} onChange={(e) => setF({ ...f, principal_name: e.target.value })} /></div>
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} إضافة وتوليد الحساب</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BulkDialog({ open, onOpenChange, onSubmit, busy }: { open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (list: Record<string, string | undefined>[]) => void; busy: boolean }) {
  const [text, setText] = useState("");
  const [stage, setStage] = useState("");
  const [type, setType] = useState("");
  // Each line = one school. Pasted Excel rows are tab-separated: name [TAB code]
  const list = text.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim())).filter((c) => c[0]).map((c) => ({ name: c[0], code: c[1] || undefined, stage, school_type: type }));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-xl">
        <DialogHeader><DialogTitle>إضافة مدارس دفعة واحدة</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><Label>المرحلة (لكل المدارس)</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={stage} onChange={(e) => setStage(e.target.value)}><option value="">—</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="space-y-1"><Label>النوع (لكل المدارس)</Label><select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}><option value="">—</option>{SCHOOL_TYPES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="space-y-1">
          <Label>أسماء المدارس – كل مدرسة في سطر (يمكن لصق عمود من Excel، ويمكن لصق عمودين: الاسم ثم الكود)</Label>
          <textarea className="min-h-48 w-full rounded-md border bg-background p-2 text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={"مدرسة النور الابتدائية\nمدرسة الأمل الإعدادية"} />
        </div>
        <Button disabled={busy || !list.length} onClick={() => { onSubmit(list); setText(""); }}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} إضافة {list.length} مدرسة وتوليد الحسابات</Button>
      </DialogContent>
    </Dialog>
  );
}
