import { latestByDistrict, type ReportPayload, type ReportAchievement } from "@/lib/hierarchy";

export type SentAchievement = ReportAchievement & { district_id: string };
export function sentAchievements(reports: { district_id: string; created_at: string; payload: ReportPayload }[]): SentAchievement[] {
  return Object.values(latestByDistrict(reports)).flatMap((r) =>
    (r.payload.achievement_rows ?? []).map((a) => ({ ...a, district_id: r.district_id })));
}
export function filterSentAchievements(rows: SentAchievement[], search: string, districtId: string, from: string, to: string) {
  const q = search.trim().toLocaleLowerCase();
  return rows.filter((a) => (!districtId || a.district_id === districtId)
    && (!from || !!a.start_date && a.start_date >= from)
    && (!to || !!a.start_date && a.start_date <= to)
    && (!q || [a.district_name, a.schools.name, a.activity_name, a.supporter_name, a.notice_number, a.goal, a.funder, a.place].join(" ").toLocaleLowerCase().includes(q)));
}
export function districtAchievementTotals(rows: SentAchievement[]) {
  const groups = new Map<string, { district_id: string; name: string; count: number; schools: number; teachers: number; students: number; parents: number; funding: number }>();
  for (const a of rows) {
    const g = groups.get(a.district_id) ?? { district_id: a.district_id, name: a.district_name, count: 0, schools: 0, teachers: 0, students: 0, parents: 0, funding: 0 };
    g.count++; g.schools += Number(a.ben_schools); g.teachers += Number(a.ben_teachers); g.students += Number(a.ben_students); g.parents += Number(a.ben_parents); g.funding += Number(a.funding_amount);
    groups.set(a.district_id, g);
  }
  return [...groups.values()];
}