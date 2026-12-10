import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { allAchievementsQuery, achievementToExport } from "@/lib/achievements";
import { schoolsQuery, fmtDate } from "@/lib/queries";
import { STAGES, SCHOOL_TYPES } from "@/lib/domain";
import { exportExcel } from "@/lib/excel";
import { AchievementsTable } from "@/components/app/AchievementsTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/achievements")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(allAchievementsQuery), context.queryClient.ensureQueryData(schoolsQuery)]),
  head: () => ({ meta: [{ title: "إنجازات المدارس | المشاركة المجتمعية" }, { name: "description", content: "إنجازات المدارس في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "إنجازات المدارس | المشاركة المجتمعية" }, { property: "og:description", content: "إنجازات المدارس في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AchievementsPage,
});

const VIEWS = { list: "كشف تفصيلي لكل الأنشطة", bySchool: "تقرير مجمع حسب المدرسة", missing: "مدارس لم تسجل إنجازات" } as const;
const sel = "h-9 rounded-md border bg-background px-3 text-sm";

function AchievementsPage() {
  const { data: all } = useSuspenseQuery(allAchievementsQuery);
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const [view, setView] = useState<keyof typeof VIEWS>("list");
  const [q, setQ] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [stage, setStage] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sent, setSent] = useState("");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((a) => {
      if (schoolId && a.school_id !== schoolId) return false;
      if (stage && a.schools?.stage !== stage) return false;
      if (type && a.schools?.school_type !== type) return false;
      if (sent === "yes" && !a.submitted_at) return false;
      if (sent === "no" && a.submitted_at) return false;
      if (from && (a.start_date ?? "") < from) return false;
      if (to && (a.start_date ?? "9999") > to) return false;
      if (t) {
        const hay = [a.schools?.name, a.schools?.code, a.activity_name, a.supporter_name, a.funder, a.place, a.notice_number, a.goal].join(" ").toLowerCase();
        if (!hay.includes(t)) return false;
      }
      return true;
    });
  }, [all, q, schoolId, stage, type, from, to, sent]);

  const bySchool = useMemo(() => {
    const m = new Map<string, { name: string; count: number; s: number; te: number; st: number; p: number; f: number }>();
    for (const a of rows) {
      const e = m.get(a.school_id) ?? { name: a.schools?.name ?? "", count: 0, s: 0, te: 0, st: 0, p: 0, f: 0 };
      e.count++; e.s += +a.ben_schools; e.te += +a.ben_teachers; e.st += +a.ben_students; e.p += +a.ben_parents; e.f += +a.funding_amount;
      m.set(a.school_id, e);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  }, [rows]);

  const missing = useMemo(() => {
    const has = new Set(all.map((a) => a.school_id));
    return schools.filter((s) => !has.has(s.id) && (!stage || s.stage === stage) && (!type || s.school_type === type) && (!q || s.name.includes(q)));
  }, [all, schools, stage, type, q]);

  const period = from || to ? `من ${from ? fmtDate(from) : "…"} إلى ${to ? fmtDate(to) : "…"}` : undefined;
  const title = view === "list" ? "بيان إنجازات المشاركة المجتمعية" : VIEWS[view];

  function doExport() {
    if (view === "list") exportExcel(rows.map((a) => achievementToExport(a, a.schools?.name ?? "")), title);
    else if (view === "bySchool") exportExcel(bySchool.map((b) => ({ "المدرسة": b.name, "عدد الأنشطة": b.count, "مدارس": b.s, "معلمون": b.te, "طلاب": b.st, "أولياء أمور": b.p, "إجمالي التمويل": b.f })), title);
    else exportExcel(missing.map((s) => ({ "المدرسة": s.name, "الكود": s.code, "المرحلة": s.stage, "النوع": s.school_type, "مسؤول المشاركة": s.officer_name, "الهاتف": s.officer_phone })), title);
  }

  const totals = { count: rows.length, schools: new Set(rows.map((r) => r.school_id)).size, funding: rows.reduce((s, r) => s + Number(r.funding_amount), 0), students: rows.reduce((s, r) => s + Number(r.ben_students), 0) };
  const th = "border p-2 font-bold";
  const td = "border p-2";

  return (
    <div className="space-y-4">
      <div className="no-print grid gap-3 sm:grid-cols-4">
        {[["عدد الأنشطة", totals.count], ["مدارس سجلت إنجازات", totals.schools], ["إجمالي التمويل (جنيه)", totals.funding.toLocaleString("ar-EG")], ["الطلاب المستفيدون", totals.students.toLocaleString("ar-EG")]].map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="font-display text-2xl font-bold">{v}</p></div>
        ))}
      </div>

      <div className="no-print space-y-2 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select className={sel} value={view} onChange={(e) => setView(e.target.value as keyof typeof VIEWS)}>
            {Object.entries(VIEWS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pr-8" placeholder="بحث بالمدرسة أو النشاط أو جهة الدعم أو المكان..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex-1" />
          <Button variant="secondary" onClick={doExport}><Download className="h-4 w-4" /> تصدير Excel</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة / PDF</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select className={sel} value={schoolId} onChange={(e) => setSchoolId(e.target.value)}><option value="">كل المدارس</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select className={sel} value={stage} onChange={(e) => setStage(e.target.value)}><option value="">كل المراحل</option>{STAGES.map((x) => <option key={x}>{x}</option>)}</select>
          <select className={sel} value={type} onChange={(e) => setType(e.target.value)}><option value="">كل الأنواع</option>{SCHOOL_TYPES.map((x) => <option key={x}>{x}</option>)}</select>
          <select className={sel} value={sent} onChange={(e) => setSent(e.target.value)}><option value="">الكل</option><option value="yes">مُرسل للإدارة</option><option value="no">غير مُرسل</option></select>
          <label className="flex items-center gap-1">من <Input type="date" className="h-9 w-40" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="flex items-center gap-1">إلى <Input type="date" className="h-9 w-40" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <p className="mb-2 text-center text-xs text-muted-foreground">مديرية التربية والتعليم بالشرقية – إدارة أبو حماد التعليمية – قسم المشاركة المجتمعية</p>
        {view === "list" && <AchievementsTable rows={rows} title={title} showSchool period={period} />}
        {view === "bySchool" && (
          <>
            <h4 className="mb-2 text-center font-bold underline">{title}{period && ` — ${period}`}</h4>
            <table className="w-full border-collapse text-center text-sm">
              <thead className="bg-muted/60"><tr>{["م", "المدرسة", "عدد الأنشطة", "مدارس", "معلمون", "طلاب", "أولياء أمور", "إجمالي التمويل"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {bySchool.length === 0 && <tr><td className={td} colSpan={8}>لا توجد بيانات</td></tr>}
                {bySchool.map((b, i) => <tr key={b.name + i}><td className={td}>{i + 1}</td><td className={td}>{b.name}</td><td className={td}>{b.count}</td><td className={td}>{b.s}</td><td className={td}>{b.te}</td><td className={td}>{b.st}</td><td className={td}>{b.p}</td><td className={td}>{b.f.toLocaleString("ar-EG")}</td></tr>)}
              </tbody>
            </table>
          </>
        )}
        {view === "missing" && (
          <>
            <h4 className="mb-2 text-center font-bold underline">{title} ({missing.length})</h4>
            <table className="w-full border-collapse text-center text-sm">
              <thead className="bg-muted/60"><tr>{["م", "المدرسة", "الكود", "المرحلة", "النوع", "مسؤول المشاركة", "الهاتف"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{missing.map((s, i) => <tr key={s.id}><td className={td}>{i + 1}</td><td className={td}>{s.name}</td><td className={td}>{s.code}</td><td className={td}>{s.stage}</td><td className={td}>{s.school_type}</td><td className={td}>{s.officer_name}</td><td className={td} dir="ltr">{s.officer_phone}</td></tr>)}</tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
