import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/sb";
import { useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { MEMBER_FIELDS, TOTAL_LABELS, districtReportsQuery, districtsQuery, latestByDistrict, schoolRowsForExport } from "@/lib/hierarchy";
import { fmtDate } from "@/lib/queries";
import { exportExcel } from "@/lib/excel";
import { PlanThumb, groupByMonth, monthLabel } from "@/components/app/DistrictPlans";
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
  const [view, setView] = useState<"stats" | "members" | "plans">("stats");

  const list = reports.filter((r) => !district || r.district_id === district);
  const latest = latestByDistrict(reports);
  const selected = list.find((r) => r.id === reportId) ?? (district ? latest[district] : undefined);

  const summary = useMemo(() => districts.map((d) => {
    const r = latest[d.id];
    return { "الإدارة": d.name, "تاريخ آخر تقرير": r ? fmtDate(r.created_at) : "لم ترسل", ...Object.fromEntries(TOTAL_LABELS.map(([k, l]) => [l, r?.payload.totals[k] ?? "—"])) };
  }), [districts, latest]);

  const scoped = districts.filter((d) => !district || d.id === district).map((d) => ({ d, r: selected && selected.district_id === d.id ? selected : latest[d.id] }));
  const memberRows = scoped.flatMap(({ d, r }) => (r?.payload.members ?? []).map((m) => ({ "الإدارة": d.name, ...Object.fromEntries(MEMBER_FIELDS.map(([k, l]) => [l, m[k] ?? ""])) })))
    .filter((r) => !q || Object.values(r).some((v) => String(v).includes(q)));
  const plans = scoped.map(({ d, r }) => ({ id: d.id, name: d.name, path: r?.payload.plan_path ?? "", list: r?.payload.plans ?? (r?.payload.plan_path ? [{ month: "", path: r.payload.plan_path }] : []) }));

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
        <div className="flex gap-1 rounded-md border p-1" role="tablist">
          {([["stats", "الإحصائيات والمدارس"], ["members", "أعضاء الأقسام"], ["plans", "خطط الإدارات"]] as const).map(([k, l]) => (
            <Button key={k} size="sm" role="tab" aria-selected={view === k} variant={view === k ? "default" : "ghost"} onClick={() => setView(k)}>{l}</Button>
          ))}
        </div>
        {(selected || view === "members") && <div className="relative"><Search className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="h-9 w-56 pr-8" placeholder="بحث باسم المدرسة أو الكود" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
        <div className="flex-1" />
        <Button variant="secondary" onClick={() => exportExcel(view === "members" ? memberRows : selected ? schoolRows : summary, view === "members" ? "أعضاء أقسام الإدارات" : title)}><Download className="h-4 w-4" /> تصدير Excel</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة / حفظ PDF</Button>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 text-center">
          <p className="text-xs text-muted-foreground">مديرية التربية والتعليم بالشرقية – المشاركة المجتمعية</p>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-xs text-muted-foreground">تاريخ الطباعة: {fmtDate(new Date().toISOString())}</p>
        </div>
        {view === "members" ? <Table rows={memberRows} /> : view === "plans" ? <Plans plans={plans} /> : selected ? (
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

function Plans({ plans }: { plans: { id: string; name: string; list: { month: string; path: string }[] }[] }) {
  const [month, setMonth] = useState("");
  const months = [...new Set(plans.flatMap((p) => p.list.map((x) => x.month)))].sort().reverse();
  return (
    <div className="space-y-4">
      <div className="no-print flex items-center gap-2"><span className="text-sm">أرشيف الخطط حسب الشهر:</span>
        <select aria-label="الشهر" className="h-9 rounded-md border bg-background px-2 text-sm" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">كل الشهور</option>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
        </select></div>
      {plans.map((p) => {
        const list = p.list.filter((x) => !month || x.month === month);
        return (
          <div key={p.id} className="break-inside-avoid rounded-lg border p-3">
            <p className="mb-2 font-bold">{p.name}</p>
            {list.length === 0 ? <p className="text-sm text-muted-foreground">لم تُرسل صور للخطة</p> : groupByMonth(list).map(([m, rows]) => (
              <div key={m} className="mb-3"><p className="mb-1 text-sm font-semibold">{monthLabel(m)}</p>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{rows.map((x) => <PlanThumb key={x.path} path={x.path} alt={`خطة ${p.name}`} />)}</div></div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
