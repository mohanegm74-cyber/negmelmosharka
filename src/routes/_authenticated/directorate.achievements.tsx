import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { districtReportsQuery, districtsQuery } from "@/lib/hierarchy";
import { sentAchievements, filterSentAchievements, districtAchievementTotals } from "@/lib/directorate-achievements";
import { achievementToExport } from "@/lib/achievements";
import { exportExcel } from "@/lib/excel";
import { AchievementsTable } from "@/components/app/AchievementsTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/directorate/achievements")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(districtReportsQuery), context.queryClient.ensureQueryData(districtsQuery)]),
  head: () => ({ meta: [{ title: "إنجازات الإدارات | المشاركة المجتمعية" }, { name: "description", content: "كشوف إنجازات المشاركة المرسلة من الإدارات إلى المديرية وإجمالياتها." }, { property: "og:title", content: "إنجازات الإدارات | المشاركة المجتمعية" }, { property: "og:description", content: "كشوف الإنجازات وإجماليات الإدارات المرسلة للمديرية." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DirectorateAchievements,
});

function DirectorateAchievements() {
  const { data: reports } = useSuspenseQuery(districtReportsQuery);
  const { data: districts } = useSuspenseQuery(districtsQuery);
  const [q, setQ] = useState(""); const [district, setDistrict] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [view, setView] = useState("detail");
  const rows = filterSentAchievements(sentAchievements(reports), q, district, from, to);
  const totals = districtAchievementTotals(rows);
  const summary = totals.map((g) => ({ "الإدارة": g.name, "عدد الأنشطة": g.count, "مدارس": g.schools, "معلمون": g.teachers, "طلاب": g.students, "أولياء أمور": g.parents, "إجمالي التمويل": g.funding }));
  const funding = rows.reduce((n, a) => n + Number(a.funding_amount), 0);
  const title = view === "detail" ? "بيان إنجازات المشاركة المجتمعية بالإدارات" : "إجمالي إنجازات الإدارات التعليمية";
  const older = reports.some((r) => r.payload.achievement_rows === undefined);
  return <div className="space-y-5">
    <div className="no-print flex flex-wrap items-center gap-3">
      <select aria-label="طريقة العرض" className="h-10 rounded-md border bg-background px-3" value={view} onChange={(e) => setView(e.target.value)}><option value="detail">كشف تفصيلي</option><option value="totals">إجمالي الإدارات</option></select>
      <select aria-label="الإدارة التعليمية" className="h-10 max-w-full rounded-md border bg-background px-3" value={district} onChange={(e) => setDistrict(e.target.value)}><option value="">كل الإدارات</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      <div className="relative min-w-48 flex-1"><Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="بحث في الإنجازات" className="pr-9" placeholder="بحث بالإدارة أو المدرسة أو النشاط أو جهة الدعم" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <label className="flex items-center gap-2">من<Input aria-label="من تاريخ" type="date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      <label className="flex items-center gap-2">إلى<Input aria-label="إلى تاريخ" type="date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      <Button variant="secondary" onClick={() => exportExcel(view === "detail" ? rows.map((a) => ({ "الإدارة": a.district_name, ...achievementToExport(a, a.schools.name) })) : summary, title)}><Download />تصدير Excel</Button>
      <Button variant="outline" onClick={() => window.print()}><Printer />طباعة / PDF</Button>
    </div>
    <p className="text-sm font-semibold">{rows.length} نشاط • {totals.length} إدارة • إجمالي التمويل: {funding.toLocaleString("ar-EG")} جنيه</p>
    {older && <p className="no-print text-sm text-muted-foreground">التقارير القديمة لا تحتوي على الكشف التفصيلي؛ يظهر بعد إرسال الإدارة تقريرًا جديدًا.</p>}
    {view === "detail" ? <AchievementsTable rows={rows} title={title} showSchool showDistrict period={from || to ? `${from || "…"} — ${to || "…"}` : undefined} /> : <div className="overflow-x-auto">
      <h2 className="mb-3 text-center font-bold">{title}</h2>
      <table className="w-full border-collapse text-center text-sm"><thead className="bg-muted"><tr>{["الإدارة", "عدد الأنشطة", "مدارس", "معلمون", "طلاب", "أولياء أمور", "إجمالي التمويل"].map((h) => <th key={h} className="border p-3">{h}</th>)}</tr></thead>
        <tbody>{summary.map((g) => <tr key={g["الإدارة"]}>{Object.values(g).map((v, i) => <td key={i} className="border p-3">{v}</td>)}</tr>)}
        {summary.length === 0 && <tr><td colSpan={7} className="p-6 text-muted-foreground">لا توجد إنجازات مرسلة</td></tr>}</tbody>
        <tfoot className="bg-muted font-bold"><tr><td className="border p-3">الإجمالي</td><td className="border p-3">{rows.length}</td>{(["ben_schools", "ben_teachers", "ben_students", "ben_parents", "funding_amount"] as const).map((k) => <td key={k} className="border p-3">{rows.reduce((n, a) => n + Number(a[k]), 0).toLocaleString("ar-EG")}</td>)}</tr></tfoot>
      </table>
    </div>}
  </div>;
}