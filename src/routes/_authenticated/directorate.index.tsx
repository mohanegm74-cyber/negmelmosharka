import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Building2, School, CheckCircle2, FileBarChart, Trophy } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { StatCard, ProgressBar } from "@/components/app/StatCard";
import { districtReportsQuery, districtsQuery, latestByDistrict } from "@/lib/hierarchy";
import { fmtDate } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/directorate/")({
  head: () => ({ meta: [{ title: "إحصائيات المديرية | المشاركة المجتمعية" }, { name: "description", content: "إحصائيات المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "إحصائيات المديرية | المشاركة المجتمعية" }, { property: "og:description", content: "إحصائيات المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(districtsQuery), context.queryClient.ensureQueryData(districtReportsQuery)]),
  component: DirDashboard,
});

function DirDashboard() {
  const { data: districts } = useSuspenseQuery(districtsQuery);
  const { data: reports } = useSuspenseQuery(districtReportsQuery);
  const latest = latestByDistrict(reports);
  const rows = districts.map((d) => ({ d, r: latest[d.id] }));
  const sum = (k: "schools" | "complete" | "achievements") => rows.reduce((t, x) => t + (x.r?.payload.totals[k] ?? 0), 0);
  const chart = rows.map((x) => ({ name: x.d.name, v: x.r?.payload.totals.avgCompletion ?? 0 }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Building2} label="الإدارات التعليمية" value={districts.length} />
        <StatCard icon={FileBarChart} label="إدارات أرسلت تقارير" value={Object.keys(latest).length} tone="gold" />
        <StatCard icon={School} label="المدارس (حسب التقارير)" value={sum("schools")} />
        <StatCard icon={CheckCircle2} label="مدارس مستكملة" value={sum("complete")} tone="success" />
        <StatCard icon={Trophy} label="أنشطة ومبادرات" value={sum("achievements")} tone="warning" />
      </div>
      <div className="rounded-xl border bg-card p-5">
        <h3 className="mb-4 font-bold">متوسط نسبة الاستكمال لكل إدارة (آخر تقرير)</h3>
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart data={chart}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} orientation="right" tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="v" name="متوسط الاستكمال %" fill="var(--primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted"><tr>{["الإدارة", "آخر تقرير", "المدارس", "مستكملة", "متوسط الاستكمال", "الأنشطة", ""].map((h) => <th key={h} className="p-3 text-right">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ d, r }) => (
              <tr key={d.id} className="border-t">
                <td className="p-3 font-semibold">{d.name}{!d.active && <span className="mr-2 text-xs text-destructive">(موقوفة)</span>}</td>
                <td className="p-3 text-xs">{r ? fmtDate(r.created_at, true) : <span className="text-muted-foreground">لم ترسل بعد</span>}</td>
                <td className="p-3">{r?.payload.totals.schools ?? "—"}</td>
                <td className="p-3">{r?.payload.totals.complete ?? "—"}</td>
                <td className="w-48 p-3">{r ? <ProgressBar value={r.payload.totals.avgCompletion} /> : "—"}</td>
                <td className="p-3">{r?.payload.totals.achievements ?? "—"}</td>
                <td className="p-3">{r && <Link to="/directorate/reports" search={{ district: d.id }} className="text-primary underline">عرض</Link>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
