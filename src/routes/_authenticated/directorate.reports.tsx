import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { TOTAL_LABELS, districtReportsQuery, districtsQuery, latestByDistrict, schoolRowsForExport } from "@/lib/hierarchy";
import { fmtDate } from "@/lib/queries";
import { exportExcel } from "@/lib/excel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/directorate/reports")({
  head: () => ({ meta: [{ title: "تقارير الإدارات لدى المديرية | المشاركة المجتمعية" }, { name: "description", content: "تقارير الإدارات لدى المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "تقارير الإدارات لدى المديرية | المشاركة المجتمعية" }, { property: "og:description", content: "تقارير الإدارات لدى المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (s: Record<string, unknown>): { district?: string } => (typeof s["district"] === "string" && s["district"] ? { district: s["district"] } : {}),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(districtsQuery), context.queryClient.ensureQueryData(districtReportsQuery)]),
  component: DirReports,
});

function DirReports() {
  const { district } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: districts } = useSuspenseQuery(districtsQuery);
  const { data: reports } = useSuspenseQuery(districtReportsQuery);
  const [reportId, setReportId] = useState("");
  const [q, setQ] = useState("");

  const list = reports.filter((r) => !district || r.district_id === district);
  const latest = latestByDistrict(reports);
  const selected = list.find((r) => r.id === reportId) ?? (district ? latest[district] : undefined);

  const summary = useMemo(() => districts.map((d) => {
    const r = latest[d.id];
    return { "الإدارة": d.name, "تاريخ آخر تقرير": r ? fmtDate(r.created_at) : "لم ترسل", ...Object.fromEntries(TOTAL_LABELS.map(([k, l]) => [l, r?.payload.totals[k] ?? "—"])) };
  }), [districts, latest]);

  const schoolRows = selected ? schoolRowsForExport(selected.payload).filter((r) => !q || String(r["المدرسة"]).includes(q) || String(r["الكود"]).includes(q)) : [];
  const title = selected ? `تقرير ${selected.districts?.name ?? ""} – ${selected.title || fmtDate(selected.created_at)}` : "تقرير مجمّع لجميع الإدارات";

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4">
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={district ?? ""} onChange={(e) => { setReportId(""); navigate({ search: e.target.value ? { district: e.target.value } : {} }); }}>
          <option value="">كل الإدارات (تقرير مجمّع)</option>
          {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {district && (
          <select className="h-9 rounded-md border bg-background px-3 text-sm" value={selected?.id ?? ""} onChange={(e) => setReportId(e.target.value)}>
            {list.length === 0 && <option value="">لا توجد تقارير مرسلة</option>}
            {list.map((r) => <option key={r.id} value={r.id}>{(r.title || "تقرير") + " – " + fmtDate(r.created_at, true)}</option>)}
          </select>
        )}
        {selected && <div className="relative"><Search className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="h-9 w-56 pr-8" placeholder="بحث باسم المدرسة أو الكود" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
        <div className="flex-1" />
        <Button variant="secondary" onClick={() => exportExcel(selected ? schoolRows : summary, title)}><Download className="h-4 w-4" /> تصدير Excel</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة / حفظ PDF</Button>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 text-center">
          <p className="text-xs text-muted-foreground">مديرية التربية والتعليم بالشرقية – المشاركة المجتمعية</p>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-xs text-muted-foreground">تاريخ الطباعة: {fmtDate(new Date().toISOString())}</p>
        </div>
        {selected ? (
          <>
            {selected.notes && <p className="mb-3 rounded-md bg-muted p-3 text-sm">ملاحظات الإدارة: {selected.notes}</p>}
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {TOTAL_LABELS.map(([k, l]) => <div key={k} className="rounded-lg border p-2 text-center"><p className="text-xs text-muted-foreground">{l}</p><p className="font-bold">{selected.payload.totals[k]}</p></div>)}
            </div>
            <Table rows={schoolRows} />
          </>
        ) : district ? <p className="py-8 text-center text-muted-foreground">لم ترسل هذه الإدارة أي تقرير بعد</p> : <Table rows={summary} />}
      </div>
    </div>
  );
}

function Table({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) return <p className="py-8 text-center text-muted-foreground">لا توجد بيانات</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead><tr>{Object.keys(rows[0]!).map((k) => <th key={k} className="border bg-muted p-2 text-right">{k}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j} className="border p-2">{String(v)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
