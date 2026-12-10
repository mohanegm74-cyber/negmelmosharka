import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { fmtDate, schoolsQuery, visitsQuery } from "@/lib/queries";
import { BASIC_FIELDS, TABS, VISIT_ITEMS, computeStats, evaluationLabel } from "@/lib/domain";
import { exportExcel } from "@/lib/excel";
import { Button } from "@/components/ui/button";
import { SendToDirectorate } from "@/components/app/SendToDirectorate";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  head: () => ({ meta: [{ title: "تقارير الإدارة | المشاركة المجتمعية" }, { name: "description", content: "تقارير الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "تقارير الإدارة | المشاركة المجتمعية" }, { property: "og:description", content: "تقارير الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(schoolsQuery), context.queryClient.ensureQueryData(visitsQuery)]),
  component: Reports,
});

const TYPES = {
  all: "تقرير شامل لجميع المدارس",
  complete: "المدارس التي استكملت البيانات",
  incomplete: "المدارس التي لم تستكمل البيانات",
  progress: "تقرير نسب الإنجاز",
  visits: "تقرير الزيارات والمتابعات",
  school: "تقرير مدرسة محددة",
} as const;

function Reports() {
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: visits } = useSuspenseQuery(visitsQuery);
  const [type, setType] = useState<keyof typeof TYPES>("all");
  const [schoolId, setSchoolId] = useState("");

  const enriched = useMemo(() => schools.map((s) => ({ s, st: computeStats(s) })), [schools]);

  const table = useMemo((): Record<string, string | number>[] => {
    const schoolRow = ({ s, st }: (typeof enriched)[number]) => ({
      "المدرسة": s.name, "الكود": s.code, "المرحلة": s.stage, "النوع": s.school_type, "مدير المدرسة": s.principal_name, "مسؤول المشاركة": s.officer_name, "هاتف المسؤول": s.officer_phone,
      "نسبة الاستكمال": `${st.completion}%`, "نسبة التوافر": `${st.evaluation}%`, "التقييم": evaluationLabel(st.evaluation), "آخر تحديث": fmtDate(s.updated_at),
    });
    if (type === "all") return enriched.map(schoolRow);
    if (type === "complete") return enriched.filter((e) => e.st.completion === 100).map(schoolRow);
    if (type === "incomplete") return enriched.filter((e) => e.st.completion < 100).map(schoolRow);
    if (type === "progress") return [...enriched].sort((a, b) => b.st.completion - a.st.completion).map(({ s, st }) => ({
      "المدرسة": s.name, "نسبة الاستكمال": `${st.completion}%`, ...Object.fromEntries(TABS.map((t) => [t.title, `${st.perTab[t.key]?.yes ?? 0}/${st.perTab[t.key]?.total ?? 0}`])), "التقييم": evaluationLabel(st.evaluation),
    }));
    if (type === "visits") return visits.map((v) => {
      const it = (v.items ?? {}) as Record<string, string>;
      return { "التاريخ": fmtDate(v.visit_date), "المدرسة": v.schools?.name ?? "", "مسؤول المشاركة": v.officer_name, "العناصر الموجودة": `${VISIT_ITEMS.filter((_, i) => it[i] === "yes").length}/${VISIT_ITEMS.length}`, "التوصيات": v.recommendations, "الإجراءات المطلوبة": v.actions, "المتابعة القادمة": fmtDate(v.next_followup) };
    });
    return [];
  }, [type, enriched, visits]);

  const selected = enriched.find((e) => e.s.id === schoolId);
  const schoolTable = selected ? [
    ...BASIC_FIELDS.map((f) => ({ "البند": f.label, "القيمة": String((selected.s as Record<string, unknown>)[f.key] ?? "") })),
    ...TABS.flatMap((t) => t.items.map((item, i) => {
      const v = (selected.s.data as Record<string, { items?: Record<string, string> }>)?.[t.key]?.items?.[i];
      return { "البند": `${t.title} – ${item}`, "القيمة": v === "yes" ? "موجود ✓" : v === "no" ? "غير موجود ✗" : "لم يُحدد" };
    })),
    { "البند": "نسبة الاستكمال", "القيمة": `${selected.st.completion}%` },
    { "البند": "التقييم العام", "القيمة": `${evaluationLabel(selected.st.evaluation)} (${selected.st.evaluation}%)` },
  ] : [];
  const rows = type === "school" ? schoolTable : table;
  const title = type === "school" ? `تقرير مدرسة: ${selected?.s.name ?? ""}` : TYPES[type];

  return (
    <div className="space-y-4">
      <SendToDirectorate />
      <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4">
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={type} onChange={(e) => setType(e.target.value as keyof typeof TYPES)}>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {type === "school" && (
          <select className="h-9 rounded-md border bg-background px-3 text-sm" value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">اختر المدرسة</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <div className="flex-1" />
        <Button variant="secondary" disabled={!rows.length} onClick={() => exportExcel(rows, title)}><Download className="h-4 w-4" /> تصدير Excel</Button>
        <Button variant="outline" disabled={!rows.length} onClick={() => window.print()}><Printer className="h-4 w-4" /> طباعة / حفظ PDF</Button>
      </div>
      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 text-center">
          <p className="text-xs text-muted-foreground">مديرية التربية والتعليم بالشرقية – إدارة أبو حماد التعليمية – قسم المشاركة المجتمعية</p>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-xs text-muted-foreground">تاريخ التقرير: {fmtDate(new Date().toISOString())} • عدد السجلات: {rows.length}</p>
        </div>
        {rows.length === 0 ? <p className="py-8 text-center text-muted-foreground">لا توجد بيانات لهذا التقرير</p> : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead><tr>{Object.keys(rows[0]!).map((k) => <th key={k} className="border bg-muted p-2 text-right">{k}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j} className="border p-2">{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
