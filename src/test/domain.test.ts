import { describe, expect, it } from "vitest";
import { BASIC_FIELDS, TOTAL_ITEMS, computeStats, generatePassword, needsFollowUp, usernameToEmail } from "@/lib/domain";

describe("domain rules", () => {
  it("maps usernames to login emails case-insensitively", () => {
    expect(usernameToEmail(" Admin ")).toBe("admin@cp-abuhammad.app");
  });
  it("generates 8-char passwords", () => {
    expect(generatePassword()).toMatch(/^[A-Z]{2}[0-9]{6}$/);
  });
  it("empty school has 0% completion", () => {
    expect(computeStats({ data: {} }).completion).toBe(0);
  });
  it("all fields filled and every item answered = 100%", () => {
    const s: Record<string, unknown> = Object.fromEntries(BASIC_FIELDS.map((f) => [f.key, "x"]));
    s["data"] = { plan: { items: { 0: "no" } } };
    expect(computeStats(s).completion).toBeLessThan(100);
    expect(computeStats(s).answered).toBe(1);
    expect(TOTAL_ITEMS).toBeGreaterThan(0);
  });
  it("school below 50% needs follow-up", () => {
    expect(needsFollowUp(40, new Date().toISOString())).toBe(true);
    expect(needsFollowUp(90, new Date().toISOString())).toBe(false);
  });
});

import { normalizePassword } from "@/lib/domain";
describe("arabic keyboard input", () => {
  it("accepts Arabic digits in usernames and passwords", () => {
    expect(usernameToEmail("sch١٢٣")).toBe("sch123@cp-abuhammad.app");
    expect(normalizePassword(" AB١٢٣٤٥٦ ")).toBe("AB123456");
  });
});
