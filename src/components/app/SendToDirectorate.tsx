import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { fmtDate, schoolsQuery, visitsQuery } from "@/lib/queries";
import { allAchievementsQuery } from "@/lib/achievements";
import { buildDistrictReport, districtReportsQuery, membersQuery, myDistrictQuery } from "@/lib/hierarchy";
import { useMe } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Lets a district admin send a summary report of its schools up to the directorate. */
export function SendToDirectorate() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: visits } = useSuspenseQuery(visitsQuery);
  const { data: district } = useQuery(myDistrictQuery);
  const { data: reports = [] } = useQuery(districtReportsQuery);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!district) { toast.error("حساب الإدارة غير مرتبط بإدارة تعليمية"); return; }
    setBusy(true);
    let payload;
    try {
      const fresh = await qc.fetchQuery({ ...allAchievementsQuery, staleTime: 0 });
      const members = await qc.fetchQuery({ ...membersQuery, staleTime: 0 });
      const { data: plans, error: pe } = await supabase.from("district_plans").select("month, path");
      if (pe) throw pe;
      payload = buildDistrictReport(district.name, schools, fresh, visits, { members, plan_path: district.plan_image_path, plans: plans ?? [] });
    } catch {
      setBusy(false); toast.error("تعذر تحميل الإنجازات، لم يُرسل التقرير. حاول مرة أخرى."); return;
    }
    const { error } = await supabase.from("district_reports").insert({
      district_id: district.id, title: title || `تقرير ${fmtDate(new Date().toISOString())}`, notes, payload: payload as never, sent_by_name: me?.displayName ?? "الإدارة",
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("تم إرسال التقرير والإحصائيات وكشف الإنجازات إلى المديرية");
    setTitle(""); setNotes("");
    qc.invalidateQueries({ queryKey: ["district_reports"] });
  }

  const last = reports[0];
  return (
    <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <p className="font-bold">إرسال تقرير المدارس للمديرية</p>
      <Input className="h-9 w-56" placeholder="عنوان التقرير (مثال: تقرير شهر ديسمبر)" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Input className="h-9 min-w-56 flex-1" placeholder="ملاحظات الإدارة (اختياري)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button onClick={send} disabled={busy}><Send className="h-4 w-4" /> إرسال للمديرية</Button>
      <p className="w-full text-xs text-muted-foreground">يتضمن ملخص كل مدرسة (نسب الاستكمال والتقييم والأنشطة والزيارات) وبيانات أعضاء القسم وصورة الخطة. {last ? `آخر إرسال: ${fmtDate(last.created_at, true)}` : "لم يُرسل أي تقرير بعد."}</p>
    </div>
  );
}
