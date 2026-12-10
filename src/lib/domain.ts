// Pure domain helpers shared by client and server.

export const EMAIL_DOMAIN = "cp-abuhammad.app";

/** Converts Arabic-Indic / Persian digits to Latin digits (Arabic keyboards). */
export function latinDigits(v: string): string {
  return v.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizePassword(p: string): string {
  return latinDigits(p).trim();
}

export function normalizeUsername(u: string): string {
  return latinDigits(u).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
}

export function usernameToEmail(u: string): string {
  return `${normalizeUsername(u)}@${EMAIL_DOMAIN}`;
}

const PW_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export function generatePassword(): string {
  const arr = new Uint32Array(8);
  crypto.getRandomValues(arr);
  const l = Array.from(arr.slice(0, 2), (n) => LETTERS[n % LETTERS.length]).join("");
  const d = Array.from(arr.slice(2), (n) => String(n % 10)).join("");
  return l + d;
}
export function _oldGeneratePassword(len = 8): string {
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => PW_CHARS[n % PW_CHARS.length]).join("");
}

export type Answer = "yes" | "no" | undefined;
export type TabData = { items?: Record<string, Answer>; notes?: string };
export type SchoolData = Record<string, TabData>;

export type TabDef = { key: string; title: string; items: string[] };

export const BASIC_FIELDS: { key: string; label: string }[] = [
  { key: "name", label: "اسم المدرسة" },
  { key: "stage", label: "المرحلة التعليمية" },
  { key: "school_type", label: "نوع المدرسة" },
  { key: "address", label: "عنوان المدرسة" },
  { key: "principal_name", label: "اسم مدير المدرسة" },
  { key: "phone", label: "رقم هاتف المدرسة" },
  { key: "officer_name", label: "اسم مسؤول المشاركة المجتمعية" },
  { key: "officer_title", label: "الصفة الوظيفية" },
  { key: "officer_phone", label: "رقم الهاتف الشخصي" },
  { key: "officer_address", label: "عنوان المسؤول" },
  { key: "officer_national_id", label: "الرقم القومي" },
];

export const STAGES = ["رياض أطفال", "ابتدائي", "إعدادي", "تعليم أساسي", "ثانوي عام", "ثانوي فني", "تعليم مجتمعي", "تربية خاصة"];
export const SCHOOL_TYPES = ["حكومي عربي", "حكومي لغات", "رسمي لغات", "خاص", "تجريبي", "متميز"];

export const TABS: TabDef[] = [
  { key: "plan", title: "خطة المشاركة المجتمعية", items: ["خطة سنوية معتمدة", "أهداف واضحة ومحددة", "جدول زمني للتنفيذ", "توزيع المسؤوليات", "مؤشرات أداء للخطة", "اعتماد الخطة من مدير المدرسة"] },
  { key: "needs", title: "حصر احتياجات المدرسة", items: ["حصر الاحتياجات الإنشائية", "حصر احتياجات الأثاث", "حصر احتياجات الوسائل التعليمية", "حصر احتياجات الصيانة", "ترتيب الاحتياجات حسب الأولوية", "عرض الاحتياجات على مجلس الأمناء"] },
  { key: "board", title: "مجلس الأمناء والآباء والمعلمين", items: ["تشكيل المجلس", "قرار تشكيل معتمد", "سجل محاضر الاجتماعات", "انتظام الاجتماعات الشهرية", "متابعة تنفيذ قرارات المجلس", "لجان فرعية مفعّلة"] },
  { key: "initiatives", title: "المبادرات والأنشطة المجتمعية", items: ["مبادرات بيئية", "مبادرات صحية", "أنشطة توعوية", "حملات نظافة وتجميل", "مشاركة الطلاب في الأنشطة", "سجل توثيق المبادرات"] },
  { key: "parents", title: "التواصل مع أولياء الأمور", items: ["سجل التواصل مع أولياء الأمور", "اجتماعات دورية لأولياء الأمور", "وسائل تواصل إلكترونية (مجموعات)", "استطلاع آراء أولياء الأمور", "متابعة حالات الغياب مع الأسر"] },
  { key: "civil", title: "التعاون مع مؤسسات المجتمع المدني", items: ["حصر مؤسسات المجتمع المحيطة", "بروتوكولات تعاون موقعة", "تنفيذ أنشطة مشتركة", "التواصل مع الجمعيات الأهلية", "التعاون مع الوحدة الصحية / المحلية"] },
  { key: "contributions", title: "المساهمات والمشاركات المجتمعية", items: ["سجل المساهمات العينية", "سجل المساهمات المادية", "توثيق إيصالات التبرعات", "شكر وتكريم المساهمين", "إعلان المساهمات بلوحة المدرسة"] },
  { key: "docs", title: "توثيق المشاركات بالصور والمستندات", items: ["ملف توثيق ورقي", "صور الأنشطة والمبادرات", "مستندات ومحاضر رسمية", "أرشيف إلكتروني"] },
  { key: "followup", title: "متابعة تنفيذ الخطة", items: ["متابعة شهرية للخطة", "تقارير إنجاز دورية", "تحديد المعوقات والحلول", "تعديل الخطة عند الحاجة", "رفع التقارير للإدارة"] },
  { key: "notes", title: "الملاحظات والتوصيات", items: ["تنفيذ توصيات الزيارات السابقة", "سجل الملاحظات والتوصيات", "خطة علاجية لأوجه القصور"] },
];

export const TOTAL_ITEMS = TABS.reduce((s, t) => s + t.items.length, 0);

export type SchoolLike = Record<string, unknown> & { data?: unknown };

/** Completion = filled basic fields + answered checklist items (yes or no). */
export function computeStats(school: SchoolLike) {
  const data = (school.data ?? {}) as SchoolData;
  const filledBasic = BASIC_FIELDS.filter((f) => String(school[f.key] ?? "").trim() !== "").length;
  let answered = 0;
  let yes = 0;
  const perTab: Record<string, { answered: number; yes: number; total: number }> = {};
  for (const t of TABS) {
    const items = data[t.key]?.items ?? {};
    let a = 0;
    let y = 0;
    t.items.forEach((_, i) => {
      const v = items[String(i)];
      if (v === "yes" || v === "no") a++;
      if (v === "yes") y++;
    });
    perTab[t.key] = { answered: a, yes: y, total: t.items.length };
    answered += a;
    yes += y;
  }
  const total = BASIC_FIELDS.length + TOTAL_ITEMS;
  const completion = Math.round(((filledBasic + answered) / total) * 100);
  const evaluation = TOTAL_ITEMS ? Math.round((yes / TOTAL_ITEMS) * 100) : 0;
  return { completion, evaluation, filledBasic, answered, yes, perTab };
}

export function evaluationLabel(p: number): string {
  if (p >= 90) return "ممتاز";
  if (p >= 75) return "جيد جدًا";
  if (p >= 60) return "جيد";
  if (p >= 50) return "مقبول";
  return "يحتاج إلى تحسين";
}

export const VISIT_ITEMS = [
  "وجود خطة المشاركة المجتمعية",
  "تفعيل مجلس الأمناء والآباء والمعلمين",
  "سجل محاضر اجتماعات المجلس",
  "حصر احتياجات المدرسة",
  "سجل المساهمات المجتمعية",
  "توثيق المبادرات بالصور",
  "سجل التواصل مع أولياء الأمور",
  "بروتوكولات التعاون مع المجتمع المدني",
  "لوحة إعلانات المشاركة المجتمعية",
  "تنفيذ توصيات الزيارة السابقة",
];

export function needsFollowUp(completion: number, updatedAt: string | null, now = new Date()): boolean {
  if (completion < 50) return true;
  if (!updatedAt) return true;
  const days = (now.getTime() - new Date(updatedAt).getTime()) / 86400000;
  return days > 30;
}

export const ANNOUNCEMENT_KINDS: Record<string, string> = { announcement: "إعلان", instruction: "تعليمات وتوجيهات", alert: "تنبيه" };

/** Maps auth error messages to Arabic. */
export function authErrorAr(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("already")) return "اسم المستخدم مستخدم بالفعل";
  if (m.includes("pwned") || m.includes("leaked") || m.includes("weak") || m.includes("known")) return "كلمة المرور ضعيفة أو مسرّبة، اختر كلمة أقوى (حروف وأرقام)";
  if (m.includes("same") || m.includes("different")) return "كلمة المرور الجديدة يجب أن تختلف عن الحالية";
  if (m.includes("at least") || m.includes("short")) return "كلمة المرور 6 أحرف على الأقل";
  return msg;
}
