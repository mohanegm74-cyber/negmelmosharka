import { describe, expect, it } from "vitest";
import { footerEntries } from "@/lib/official-settings";

describe("official footer scope", () => {
  const directorate = { directorate_name: "مديرية التربية والتعليم بالشرقية", academic_year: "2026 / 2027" };
  const district = { name: "إدارة أبو حماد التعليمية", manager_name: "مدير الإدارة", phone: "0551234567" };
  it("shows the district general manager to the district", () => {
    expect(footerEntries({ level: "admin", directorate, district })).toContainEqual(["مدير عام الإدارة", "مدير الإدارة"]);
  });
  it("shows the district general manager to its schools", () => {
    expect(footerEntries({ level: "school", directorate, district })).toContainEqual(["مدير عام الإدارة", "مدير الإدارة"]);
  });
  it("does not show a district general manager in the directorate", () => {
    expect(footerEntries({ level: "directorate", directorate, district })).not.toContainEqual(["مدير عام الإدارة", "مدير الإدارة"]);
  });
  it("shares the academic year across all three levels", () => {
    for (const level of ["school", "admin", "directorate"]) {
      expect(footerEntries({ level, directorate, district })).toContainEqual(["العام الدراسي", "2026 / 2027"]);
    }
  });
  it("uses the district's updated information in place of shared defaults", () => {
    expect(footerEntries({ level: "school", directorate: { phone: "111" }, district })).toContainEqual(["الهاتف", "0551234567"]);
  });
});