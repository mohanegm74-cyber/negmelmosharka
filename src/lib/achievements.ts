import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/sb";
import type { Tables } from "@/integrations/supabase/types";

export const DEFAULT_GOAL = "النهوض بالعملية التعليمية";

export type AchFieldType = "text" | "date" | "number";
export const ACH_FIELDS: { key: string; label: string; type: AchFieldType; group?: string }[] = [
  { key: "supporter_name", label: "اسم جهة الدعم (جمعية – مؤسسة – مشروع)", type: "text" },
  { key: "notice_number", label: "رقم الإشعار للجمعية أو الرقم القومي للمشروع", type: "text" },
  { key: "notice_date", label: "تاريخ الإشعار", type: "date" },
  { key: "activity_name", label: "اسم النشاط أو المبادرة", type: "text" },
  { key: "goal", label: "الهدف من النشاط أو المبادرة", type: "text" },
  { key: "ben_schools", label: "مدارس", type: "number", group: "المستفيدون" },
  { key: "ben_teachers", label: "معلمون", type: "number", group: "المستفيدون" },
  { key: "ben_students", label: "طلاب", type: "number", group: "المستفيدون" },
  { key: "ben_parents", label: "أولياء أمور", type: "number", group: "المستفيدون" },
  { key: "funding_amount", label: "حجم التمويل (إجمالي التكلفة) بالجنيهات", type: "number" },
  { key: "funder", label: "جهة التمويل", type: "text" },
  { key: "place", label: "مكان التنفيذ", type: "text" },
  { key: "duration", label: "مدة النشاط", type: "text" },
  { key: "start_date", label: "بداية النشاط", type: "date" },
  { key: "end_date", label: "نهاية النشاط", type: "date" },
];

export type Achievement = Tables<"school_achievements">;

export const emptyAchievement = (): Record<string, string | number> => ({
  supporter_name: "", notice_number: "", notice_date: "", activity_name: "", goal: DEFAULT_GOAL,
  ben_schools: 0, ben_teachers: 0, ben_students: 0, ben_parents: 0, funding_amount: 0,
  funder: "", place: "", duration: "", start_date: "", end_date: "",
});

export const schoolAchievementsQuery = (schoolId: string) =>
  queryOptions({
    queryKey: ["achievements", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("school_achievements").select("*").eq("school_id", schoolId).order("start_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data;
    },
  });

export const allAchievementsQuery = queryOptions({
  queryKey: ["achievements", "all"],
  queryFn: async () => {
    const { data, error } = await supabase.from("school_achievements").select("*, schools(name, code, stage, school_type)").order("start_date", { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data;
  },
  refetchInterval: 30_000,
});

/** Turn form values into a DB row (empty dates -> null, numbers coerced). */
export function toRow(v: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of ACH_FIELDS) {
    const raw = v[f.key];
    if (f.type === "number") out[f.key] = Math.max(0, Number(raw) || 0);
    else if (f.type === "date") out[f.key] = raw ? String(raw) : null;
    else out[f.key] = String(raw ?? "").trim().slice(0, 500);
  }
  return out;
}

export function achievementToExport(a: Achievement, schoolName?: string) {
  const row: Record<string, string | number> = {};
  if (schoolName !== undefined) row["المدرسة"] = schoolName;
  for (const f of ACH_FIELDS) row[f.group ? `${f.group} - ${f.label}` : f.label] = (a as Record<string, string | number | null>)[f.key] ?? "";
  row["حالة الإرسال"] = a.submitted_at ? "مُرسل" : "غير مُرسل";
  return row;
}
