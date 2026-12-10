import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Download } from "lucide-react";
import { fmtDate, visitsQuery } from "@/lib/queries";
import { VISIT_ITEMS } from "@/lib/domain";
import { exportExcel } from "@/lib/excel";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/visits/")({
  head: () => ({ meta: [{ title: "الزيارات والمتابعة | المشاركة المجتمعية" }, { name: "description", content: "الزيارات والمتابعة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "الزيارات والمتابعة | المشاركة المجتمعية" }, { property: "og:description", content: "الزيارات والمتابعة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(visitsQuery),
  component: VisitsPage,
});

function VisitsPage() {
  const { data: visits } = useSuspenseQuery(visitsQuery);
  const rows = () => visits.map((v) => {
    const items = (v.items ?? {}) as Record<string, string>;
    return { "التاريخ": v.visit_date, "المدرسة": v.schools?.name ?? "", "مدير المدرسة": v.principal_name, "مسؤول المشاركة": v.officer_name, "العناصر الموجودة": `${VISIT_ITEMS.filter((_, i) => items[i] === "yes").length}/${VISIT_ITEMS.length}`, "الملاحظات": v.notes, "التوصيات": v.recommendations, "الإجراءات المطلوبة": v.actions, "المتابعة القادمة": v.next_followup ?? "" };
  });
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button asChild><Link to="/admin/visits/$visitId" params={{ visitId: "new" }} search={{ school: undefined }}><Plus className="h-4 w-4" /> زيارة جديدة</Link></Button>
        <Button variant="outline" onClick={() => visits.length && exportExcel(rows(), "تقرير-الزيارات")}><Download className="h-4 w-4" /> تصدير Excel</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50 text-right"><th className="p-3">التاريخ</th><th className="p-3">المدرسة</th><th className="p-3">مسؤول المشاركة</th><th className="p-3">المتابعة القادمة</th><th className="p-3"></th></tr></thead>
          <tbody>
            {visits.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">لم تُسجّل زيارات بعد</td></tr>}
            {visits.map((v) => (
              <tr key={v.id} className="border-b">
                <td className="p-3">{fmtDate(v.visit_date)}</td>
                <td className="p-3 font-semibold">{v.schools?.name}</td>
                <td className="p-3">{v.officer_name || "—"}</td>
                <td className="p-3">{fmtDate(v.next_followup)}</td>
                <td className="p-3"><Link to="/admin/visits/$visitId" params={{ visitId: v.id }} search={{ school: undefined }} className="text-primary hover:underline">فتح / تعديل</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
