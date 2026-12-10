import { describe, expect, it } from "vitest";
import { buildDistrictReport } from "@/lib/hierarchy";
import { sentAchievements, filterSentAchievements, districtAchievementTotals } from "@/lib/directorate-achievements";
import type { Achievement } from "@/lib/achievements";

const school = { id: "school-1", name: "مدرسة النور", code: "1", stage: "ابتدائي", school_type: "حكومي عربي", principal_name: "المدير", officer_name: "المسؤول", submitted_at: null, updated_at: "2026-12-10", data: {}, username: "private-school-login" };
const achievement: Achievement = { id: "achievement-1", school_id: school.id, activity_name: "مبادرة القراءة", supporter_name: "جمعية العلم", notice_number: "42", notice_date: "2026-12-01", goal: "التعليم", ben_schools: 1, ben_teachers: 3, ben_students: 20, ben_parents: 5, funding_amount: 500, funder: "جمعية العلم", place: "المكتبة", duration: "يوم", start_date: "2026-12-02", end_date: "2026-12-02", submitted_at: null, created_at: "2026-12-01", updated_at: "2026-12-01", created_by_name: null };
const payload = buildDistrictReport("إدارة أبو حماد", [school], [achievement], []);
const report = { district_id: "district-1", created_at: "2026-12-10", payload };

describe("directorate achievement reports", () => {
  it("sends the full official achievement fields through a district snapshot", () => {
    expect(payload.achievement_rows?.[0]).toMatchObject({ activity_name: "مبادرة القراءة", notice_number: "42", funding_amount: 500, ben_students: 20, schools: { name: "مدرسة النور" } });
    expect(JSON.stringify(payload)).not.toContain("private-school-login");
  });
  it("does not double count repeated reports from one district", () => {
    const rows = sentAchievements([report, { ...report, created_at: "2026-12-09" }]);
    expect(rows).toHaveLength(1);
    expect(districtAchievementTotals(rows)[0]).toMatchObject({ count: 1, students: 20, funding: 500 });
  });
  it("totals all districts independently", () => {
    const rows = sentAchievements([report, { ...report, district_id: "district-2" }]);
    expect(districtAchievementTotals(rows)).toHaveLength(2);
    expect(rows.reduce((sum, r) => sum + r.funding_amount, 0)).toBe(1000);
  });
  it("finds sent achievements by school, activity and district", () => {
    const rows = sentAchievements([report]);
    for (const q of ["النور", "القراءة", "أبو حماد"]) expect(filterSentAchievements(rows, q, "", "", "")).toHaveLength(1);
    expect(filterSentAchievements(rows, "غير موجود", "", "", "")).toHaveLength(0);
    expect(filterSentAchievements(rows, "", "district-2", "", "")).toHaveLength(0);
  });
  it("filters by activity start date", () => {
    expect(filterSentAchievements(sentAchievements([report]), "", "", "2026-12-03", "")).toHaveLength(0);
  });
  it("preserves older reports without inventing achievement detail", () => {
    const { achievement_rows: _detail, ...older } = payload;
    expect(sentAchievements([{ ...report, payload: older }])).toEqual([]);
    expect(older.totals.achievements).toBe(1);
  });
});