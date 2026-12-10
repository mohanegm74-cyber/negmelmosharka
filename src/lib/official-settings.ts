export const OFFICIAL_FIELDS = [
  ["directorate_name", "اسم المديرية"],
  ["undersecretary_name", "وكيل أول وزارة التربية والتعليم"],
  ["deputy_name", "وكيل المديرية"],
  ["general_education_name", "مدير التعليم العام"],
  ["section_manager_name", "مدير عام القسم"],
  ["academic_year", "العام الدراسي"],
  ["address", "العنوان"],
  ["phone", "الهاتف"],
] as const;

type OfficialInfo = Partial<Record<(typeof OFFICIAL_FIELDS)[number][0] | "manager_name" | "name", string>>;
export type FooterSettings = { level?: string; directorate?: OfficialInfo; district?: OfficialInfo };

export function footerEntries(settings: FooterSettings): [string, string][] {
  const district = settings.level === "admin" || settings.level === "school" ? settings.district : undefined;
  const entries: [string, string][] = OFFICIAL_FIELDS.flatMap(([key, label]) => {
    const value = district?.[key]?.trim() || settings.directorate?.[key]?.trim();
    return value ? [[label, value]] : [];
  });
  if (district?.name) entries.unshift(["الإدارة التعليمية", district.name]);
  if (district?.manager_name) entries.push(["مدير عام الإدارة", district.manager_name]);
  return entries;
}