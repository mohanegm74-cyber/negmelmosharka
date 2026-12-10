import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, MessageSquarePlus, Trash2, ClipboardPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { SchoolFile } from "@/components/app/SchoolFile";
import { feedbackQuery, fmtDate, logActivity, schoolQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/schools/$id")({
  head: () => ({ meta: [{ title: "ملف المدرسة لدى الإدارة | المشاركة المجتمعية" }, { name: "description", content: "ملف المدرسة لدى الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "ملف المدرسة لدى الإدارة | المشاركة المجتمعية" }, { property: "og:description", content: "ملف المدرسة لدى الإدارة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context, params }) => Promise.all([
    context.queryClient.ensureQueryData(schoolQuery(params.id)),
    context.queryClient.ensureQueryData(feedbackQuery(params.id)),
  ]),
  component: AdminSchool,
});

function AdminSchool() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: feedback } = useSuspenseQuery(feedbackQuery(id));
  const [text, setText] = useState("");

  async function add() {
    if (!text.trim()) return;
    const { error } = await supabase.from("feedback").insert({ school_id: id, body: text.trim(), created_by_name: "الإدارة" });
    if (error) { toast.error(error.message); return; }
    await logActivity(id, "أرسلت الإدارة ملاحظة/توصية جديدة", "الإدارة");
    setText("");
    toast.success("تم إرسال الملاحظة للمدرسة");
    qc.invalidateQueries({ queryKey: ["feedback", id] });
  }
  async function del(fid: string) {
    await supabase.from("feedback").delete().eq("id", fid);
    qc.invalidateQueries({ queryKey: ["feedback", id] });
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap gap-2">
        <Button asChild variant="ghost"><Link to="/admin/schools"><ArrowRight className="h-4 w-4" /> كل المدارس</Link></Button>
        <Button asChild variant="secondary"><Link to="/admin/visits/$visitId" params={{ visitId: "new" }} search={{ school: id }}><ClipboardPlus className="h-4 w-4" /> تسجيل زيارة</Link></Button>
      </div>
      <SchoolFile schoolId={id} byName="الإدارة" mode="admin" />
      <div className="rounded-xl border bg-card p-5">
        <h3 className="mb-3 font-bold">ملاحظات وتوصيات الإدارة للمدرسة</h3>
        <div className="flex gap-2 no-print">
          <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب ملاحظة أو توصية تظهر لمسؤول المدرسة..." />
          <Button onClick={add}><MessageSquarePlus className="h-4 w-4" /> إرسال</Button>
        </div>
        <ul className="mt-4 space-y-2">
          {feedback.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
              <div><p className="whitespace-pre-wrap">{f.body}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(f.created_at, true)}</p></div>
              <button onClick={() => del(f.id)} className="text-destructive no-print" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
          {feedback.length === 0 && <li className="text-sm text-muted-foreground">لا توجد ملاحظات بعد</li>}
        </ul>
      </div>
    </div>
  );
}
