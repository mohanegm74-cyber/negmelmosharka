import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/lib/sb";
import { myDistrictQuery } from "@/lib/hierarchy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type PlanRow = { id?: string; month: string; path: string; title?: string };

export const monthLabel = (m: string) => {
  const [y, mo] = m.split("-");
  const d = new Date(Number(y), Number(mo) - 1, 1);
  return isNaN(d.getTime()) ? m || "بدون شهر" : d.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
};

export function groupByMonth<T extends { month: string }>(rows: T[]) {
  const g = new Map<string, T[]>();
  [...rows].sort((a, b) => b.month.localeCompare(a.month)).forEach((r) => g.set(r.month, [...(g.get(r.month) ?? []), r]));
  return [...g.entries()];
}

export function PlanThumb({ path, alt }: { path: string; alt: string }) {
  const { data: url } = useQuery({
    queryKey: ["plan_url", path], enabled: !!path, staleTime: 30 * 60_000,
    queryFn: async () => (await supabase.storage.from("district-plans").createSignedUrl(path, 3600)).data?.signedUrl ?? "",
  });
  return url ? <a href={url} target="_blank" rel="noreferrer" className="block aspect-[4/3] overflow-hidden rounded-lg border bg-muted"><img src={url} alt={alt} loading="lazy" className="h-full w-full object-contain" /></a>
    : <div className="aspect-[4/3] animate-pulse rounded-lg border bg-muted" />;
}

export const districtPlansQuery = { queryKey: ["district_plans"], queryFn: async () => {
  const { data, error } = await supabase.from("district_plans").select("*").order("month", { ascending: false });
  if (error) throw error;
  return data ?? [];
} };

export function DistrictPlans() {
  const qc = useQueryClient();
  const { data: d } = useQuery(myDistrictQuery);
  const { data: plans = [] } = useQuery(districtPlansQuery);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["district_plans"] });

  async function upload(files: FileList | null) {
    if (!d || !files?.length) return;
    if (!month) { toast.error("اختر الشهر أولًا"); return; }
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        const path = `${d.id}/plan-${month}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${f.name.split(".").pop() || "jpg"}`;
        const { error } = await supabase.storage.from("district-plans").upload(path, f, { contentType: f.type });
        if (error) throw error;
        const { error: e2 } = await supabase.from("district_plans").insert({ district_id: d.id, month, path, title: f.name });
        if (e2) throw e2;
      }
      toast.success("تم رفع صور الخطة، وستُرسل مع التقرير القادم للمديرية");
      refresh();
    } catch (e) { toast.error("تعذر الرفع: " + (e as Error).message); }
    setBusy(false);
  }
  async function remove(id: string, path: string) {
    if (!confirm("حذف هذه الصورة؟")) return;
    const { error } = await supabase.from("district_plans").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await supabase.storage.from("district-plans").remove([path]);
    refresh();
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <h3 className="flex items-center gap-2 font-bold"><ImagePlus className="h-5 w-5 text-primary" /> خطط القسم (صور شهرية)</h3>
      <div className="no-print flex flex-wrap items-end gap-3">
        <div className="space-y-1"><Label htmlFor="plan-month">الشهر</Label><Input id="plan-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-48" /></div>
        <div className="space-y-1"><Label htmlFor="plan-files">صور الخطة (يمكن اختيار أكثر من صورة)</Label>
          <Input id="plan-files" type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} /></div>
        {busy && <Loader2 className="h-5 w-5 animate-spin" />}
      </div>
      {plans.length === 0 && <p className="text-sm text-muted-foreground">لم تُرفع صور للخطط بعد.</p>}
      {groupByMonth(plans).map(([m, rows]) => (
        <div key={m} className="space-y-2">
          <p className="font-semibold">{monthLabel(m)} <span className="text-xs text-muted-foreground">({rows.length} صورة)</span></p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {rows.map((p) => (
              <div key={p.id} className="relative">
                <PlanThumb path={p.path} alt={`خطة ${monthLabel(m)}`} />
                <Button size="icon" variant="secondary" className="no-print absolute left-1 top-1 h-7 w-7 text-destructive" aria-label="حذف الصورة" onClick={() => remove(p.id, p.path)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
