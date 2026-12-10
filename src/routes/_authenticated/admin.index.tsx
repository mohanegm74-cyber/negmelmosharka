import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { School, CheckCircle2, AlertCircle, ClipboardCheck, BellRing, Search } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { StatCard, ProgressBar } from "@/components/app/StatCard";
import { activityQuery, fmtDate, schoolsQuery, visitsQuery } from "@/lib/queries";
import { STAGES, computeStats, needsFollowUp } from "@/lib/domain";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "إحصائيات الإدارة | المشاركة المجتمعية" }, { name: "description", content: "إحصائيات الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "إحصائيات الإدارة | المشاركة المجتمعية" }, { property: "og:description", content: "إحصائيات الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(schoolsQuery),
    context.queryClient.ensureQueryData(visitsQuery),
    context.queryClient.ensureQueryData(activityQuery),
  ]),
  component: Dashboard,
});

function Dashboard() {
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: visits } = useSuspenseQuery(visitsQuery);
  const { data: activity } = useSuspenseQuery(activityQuery);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");

  const rows = useMemo(() => schools.map((s) => ({ ...s, stats: computeStats(s) })), [schools]);
  const complete = rows.filter((r) => r.stats.completion === 100).length;
  const follow = rows.filter((r) => needsFollowUp(r.stats.completion, r.updated_at));
  const filtered = rows.filter((r) => (!q || r.name.includes(q) || r.code.includes(q)) && (!stage || r.stage === stage));

  const buckets = [
    { name: "أقل من 25%", v: rows.filter((r) => r.stats.completion < 25).length },
    { name: "25-49%", v: rows.filter((r) => r.stats.completion >= 25 && r.stats.completion < 50).length },
    { name: "50-79%", v: rows.filter((r) => r.stats.completion >= 50 && r.stats.completion < 80).length },
    { name: "80-99%", v: rows.filter((r) => r.stats.completion >= 80 && r.stats.completion < 100).length },
    { name: "مكتمل", v: complete },
  ];
  const colors = ["var(--destructive)", "var(--warning)", "var(--gold)", "var(--primary)", "var(--success)"];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={School} label="إجمالي المدارس" value={rows.length} />
        <StatCard icon={CheckCircle2} label="استكملت البيانات" value={complete} tone="success" />
        <StatCard icon={AlertCircle} label="لم تستكمل البيانات" value={rows.length - complete} tone="destructive" />
        <StatCard icon={ClipboardCheck} label="الزيارات المنفذة" value={visits.length} tone="gold" />
        <StatCard icon={BellRing} label="تحتاج متابعة" value={follow.length} tone="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 lg:col-span-2">
          <h3 className="mb-4 font-bold">توزيع المدارس حسب نسبة الاستكمال</h3>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={buckets}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="v" name="عدد المدارس" radius={[6, 6, 0, 0]}>
                  {buckets.map((_, i) => <Cell key={i} fill={colors[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h3 className="mb-3 font-bold">آخر التحديثات من المدارس</h3>
          <ul className="max-h-56 space-y-3 overflow-y-auto text-sm">
            {activity.length === 0 && [...rows].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6).map((r) => (
              <li key={r.id} className="border-b pb-2"><p className="font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">تحديث بواسطة {r.updated_by_name ?? "—"} • {fmtDate(r.updated_at, true)}</p></li>
            ))}
            {activity.map((a) => (
              <li key={a.id} className="border-b pb-2"><p className="font-semibold">{a.schools?.name ?? "الإدارة"}</p><p className="text-xs">{a.action}</p><p className="text-xs text-muted-foreground">{a.by_name} • {fmtDate(a.created_at, true)}</p></li>
            ))}
            {activity.length === 0 && rows.length === 0 && <li className="text-muted-foreground">لا توجد تحديثات بعد</li>}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h3 className="flex-1 font-bold">المدارس</h3>
          <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="w-60 pr-9" placeholder="بحث بالاسم أو الكود" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="h-9 rounded-md border bg-background px-3 text-sm" value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">كل المراحل</option>
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <SchoolsTable rows={filtered} />
      </div>
    </div>
  );
}

function SchoolsTable({ rows }: { rows: (ReturnType<typeof computeStats> extends infer S ? { id: string; name: string; code: string; stage: string; officer_name: string; updated_at: string; active: boolean; stats: S } : never)[] }) {
  if (!rows.length) return <p className="py-8 text-center text-muted-foreground">لا توجد مدارس. أضف المدارس من صفحة "المدارس والحسابات".</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b text-right text-muted-foreground"><th className="p-2">المدرسة</th><th className="p-2">المرحلة</th><th className="p-2">مسؤول المشاركة</th><th className="p-2 w-48">الاستكمال</th><th className="p-2">آخر تحديث</th><th className="p-2">الحالة</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b hover:bg-muted/50">
              <td className="p-2"><Link to="/admin/schools/$id" params={{ id: r.id }} className="font-semibold text-primary hover:underline">{r.name}</Link></td>
              <td className="p-2">{r.stage || "—"}</td>
              <td className="p-2">{r.officer_name || "—"}</td>
              <td className="p-2"><ProgressBar value={r.stats.completion} /></td>
              <td className="p-2 text-xs">{fmtDate(r.updated_at)}</td>
              <td className="p-2">{needsFollowUp(r.stats.completion, r.updated_at) ? <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs text-warning-foreground">تحتاج متابعة</span> : <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">جيد</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
