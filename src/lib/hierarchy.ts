import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/sb";
import { computeStats, evaluationLabel, needsFollowUp } from "@/lib/domain";
import type { Achievement } from "@/lib/achievements";

export type ReportSchool = {
  name: string; code: string; stage: string; type: string; principal: string; officer: string;
  completion: number; evaluation: number; label: string; submitted: boolean; updated_at: string;
  achievements: number; funding: number; beneficiaries: number; visits: number;
};
export type ReportTotals = {
  schools: number; complete: number; incomplete: number; followUp: number; avgCompletion: number; avgEvaluation: number;
  visits: number; achievements: number; funding: number; beneficiaries: number; submitted: number;
};
export type ReportAchievement = Achievement & { schools: { name: string }; district_name: string };
export type ReportMember = { name: string; code: string; specialty: string; hire_date: string | null; phone: string; address: string };
export type ReportPayload = { totals: ReportTotals; schools: ReportSchool[]; district_name: string; generated_at: string; achievement_rows?: ReportAchievement[]; members?: ReportMember[]; plan_path?: string; plans?: { month: string; path: string }[] };

export const MEMBER_FIELDS: [keyof ReportMember, string][] = [
  ["name", "الاسم"], ["code", "الكود"], ["specialty", "التخصص"], ["hire_date", "تاريخ التعيين"], ["phone", "التليفون"], ["address", "العنوان"],
];

export const membersQuery = queryOptions({
  queryKey: ["department_members"],
  queryFn: async () => {
    const { data, error } = await supabase.from("department_members").select("*").order("created_at");
    if (error) throw error;
    return data;
  },
});

type SchoolRow = Record<string, unknown> & { id: string; name: string; code: string; stage: string; school_type: string; principal_name: string; officer_name: string; submitted_at: string | null; updated_at: string };
type AchRow = Achievement;

/** Builds the summary a district sends up to the directorate (school-level summaries only, no raw school files). */
export function buildDistrictReport(districtName: string, schools: SchoolRow[], achievements: AchRow[], visits: { school_id: string }[], extra: { members?: ReportMember[]; plan_path?: string; plans?: { month: string; path: string }[] } = {}): ReportPayload {
  const rows: ReportSchool[] = schools.map((s) => {
    const st = computeStats(s);
    const ach = achievements.filter((a) => a.school_id === s.id);
    return {
      name: s.name, code: s.code, stage: s.stage, type: s.school_type, principal: s.principal_name, officer: s.officer_name,
      completion: st.completion, evaluation: st.evaluation, label: evaluationLabel(st.evaluation), submitted: !!s.submitted_at, updated_at: s.updated_at,
      achievements: ach.length,
      funding: ach.reduce((t, a) => t + Number(a.funding_amount || 0), 0),
      beneficiaries: ach.reduce((t, a) => t + a.ben_schools + a.ben_teachers + a.ben_students + a.ben_parents, 0),
      visits: visits.filter((v) => v.school_id === s.id).length,
    };
  });
  const n = rows.length || 1;
  const totals: ReportTotals = {
    schools: rows.length,
    complete: rows.filter((r) => r.completion === 100).length,
    incomplete: rows.filter((r) => r.completion < 100).length,
    followUp: rows.filter((r) => needsFollowUp(r.completion, r.updated_at)).length,
    avgCompletion: Math.round(rows.reduce((t, r) => t + r.completion, 0) / n),
    avgEvaluation: Math.round(rows.reduce((t, r) => t + r.evaluation, 0) / n),
    visits: visits.length,
    achievements: achievements.length,
    funding: rows.reduce((t, r) => t + r.funding, 0),
    beneficiaries: rows.reduce((t, r) => t + r.beneficiaries, 0),
    submitted: rows.filter((r) => r.submitted).length,
  };
  const achievement_rows = achievements.flatMap((a) => {
    const school = schools.find((s) => s.id === a.school_id);
    if (!school) return [];
    // Copy the achievement fields only: never attach the school file or account information.
    return [{ id: a.id, school_id: a.school_id, supporter_name: a.supporter_name, notice_number: a.notice_number,
      notice_date: a.notice_date, activity_name: a.activity_name, goal: a.goal,
      ben_schools: a.ben_schools, ben_teachers: a.ben_teachers, ben_students: a.ben_students, ben_parents: a.ben_parents,
      funding_amount: a.funding_amount, funder: a.funder, place: a.place, duration: a.duration,
      start_date: a.start_date, end_date: a.end_date, submitted_at: a.submitted_at,
      created_at: a.created_at, updated_at: a.updated_at, created_by_name: a.created_by_name,
      schools: { name: school.name }, district_name: districtName }];
  });
  return { totals, schools: rows, district_name: districtName, generated_at: new Date().toISOString(), achievement_rows,
    members: (extra.members ?? []).map((m) => ({ name: m.name, code: m.code, specialty: m.specialty, hire_date: m.hire_date, phone: m.phone, address: m.address })),
    plan_path: extra.plan_path ?? "",
    plans: (extra.plans ?? []).map((p) => ({ month: p.month, path: p.path })) };
}

export const TOTAL_LABELS: [keyof ReportTotals, string][] = [
  ["schools", "عدد المدارس"], ["complete", "استكملت البيانات"], ["incomplete", "لم تستكمل"], ["followUp", "تحتاج متابعة"],
  ["avgCompletion", "متوسط الاستكمال %"], ["avgEvaluation", "متوسط التوافر %"], ["submitted", "أرسلت للإدارة"],
  ["visits", "الزيارات"], ["achievements", "الأنشطة والمبادرات"], ["funding", "إجمالي التمويل (جنيه)"], ["beneficiaries", "إجمالي المستفيدين"],
];

export function schoolRowsForExport(p: ReportPayload) {
  return p.schools.map((s) => ({
    "المدرسة": s.name, "الكود": s.code, "المرحلة": s.stage, "النوع": s.type, "مدير المدرسة": s.principal, "مسؤول المشاركة": s.officer,
    "نسبة الاستكمال": `${s.completion}%`, "نسبة التوافر": `${s.evaluation}%`, "التقييم": s.label, "أرسلت البيانات": s.submitted ? "نعم" : "لا",
    "الأنشطة": s.achievements, "التمويل": s.funding, "المستفيدون": s.beneficiaries, "الزيارات": s.visits,
  }));
}

export const districtsQuery = queryOptions({
  queryKey: ["districts"],
  queryFn: async () => {
    const { data, error } = await supabase.from("districts").select("*").order("created_at");
    if (error) throw error;
    return data;
  },
});

export const districtCredsQuery = queryOptions({
  queryKey: ["district_credentials"],
  queryFn: async () => {
    const { data, error } = await supabase.from("district_credentials").select("district_id, password");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.district_id, r.password])) as Record<string, string>;
  },
});

export const districtReportsQuery = queryOptions({
  queryKey: ["district_reports"],
  queryFn: async () => {
    const { data, error } = await supabase.from("district_reports").select("*, districts(name)").order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((r) => ({ ...r, payload: r.payload as unknown as ReportPayload }));
  },
  refetchInterval: 30_000,
});

export const myDistrictQuery = queryOptions({
  queryKey: ["my_district"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data, error } = await supabase.from("districts").select("*").eq("user_id", u.user.id).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const dirAnnouncementsQuery = queryOptions({
  queryKey: ["directorate_announcements"],
  queryFn: async () => {
    const { data, error } = await supabase.from("directorate_announcements").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const dirSettingsQuery = queryOptions({
  queryKey: ["directorate_settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("directorate_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

/** Latest report per district. */
export function latestByDistrict<T extends { district_id: string; created_at: string }>(reports: T[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const r of reports) {
    const cur = out[r.district_id];
    if (!cur || cur.created_at < r.created_at) out[r.district_id] = r;
  }
  return out;
}
