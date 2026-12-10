import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const school = { id: "school-1", name: "مدرسة النور", code: "1", data: {}, academic_year: "", updated_at: "2026-12-10" };
  return { school, update: vi.fn(), eq: vi.fn().mockResolvedValue({ error: null }), invalidate: vi.fn(), setQueryData: vi.fn() };
});
vi.mock("@tanstack/react-query", () => ({
  useSuspenseQuery: () => ({ data: mocks.school }),
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate, setQueryData: mocks.setQueryData }),
  queryOptions: (options: unknown) => options,
}));
vi.mock("@/lib/sb", () => ({ supabase: { from: () => ({ update: mocks.update }) } }));
vi.mock("@/components/app/Attachments", () => ({ Attachments: () => null }));
vi.mock("@/components/app/SchoolAchievements", () => ({ SchoolAchievements: () => null }));
import { SchoolFile } from "@/components/app/SchoolFile";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });
describe("school settings", () => {
  it("saves the school's academic year and changed school information on its own row", async () => {
    vi.useFakeTimers(); mocks.update.mockReturnValue({ eq: mocks.eq });
    render(<SchoolFile schoolId="school-1" byName="مسؤول المدرسة" mode="school" />);
    fireEvent.click(screen.getByRole("button", { name: /إعدادات المدرسة/ }));
    fireEvent.change(screen.getByLabelText("العام الدراسي"), { target: { value: "2026 / 2027" } });
    fireEvent.change(screen.getByLabelText("اسم المدرسة"), { target: { value: "مدرسة النور الجديدة" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(1300); });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ academic_year: "2026 / 2027", name: "مدرسة النور الجديدة" }));
    expect(mocks.eq).toHaveBeenCalledWith("id", "school-1");
    expect(mocks.setQueryData).toHaveBeenCalledWith(["school", "school-1"], expect.objectContaining({ academic_year: "2026 / 2027" }));
  });
});