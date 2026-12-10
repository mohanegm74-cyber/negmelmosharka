import type { ReactNode } from "react";
import { fmtDate } from "@/lib/queries";
import type { Achievement } from "@/lib/achievements";

const d = (v: string | null) => (v ? fmtDate(v) : "");
const n = (v: unknown) => Number(v ?? 0).toLocaleString("ar-EG");

/** Printable table that mirrors the official "بيان إنجازات المشاركة المجتمعية" form. */
export function AchievementsTable({ rows, title, showSchool, showDistrict, actions, period }: { rows: (Achievement & { schools?: { name: string } | null; district_name?: string })[]; title: string; showSchool?: boolean; showDistrict?: boolean; actions?: (a: Achievement) => ReactNode; period?: string | undefined }) {
  const th = "border border-foreground/60 p-1.5 font-bold align-middle";
  const td = "border border-foreground/40 p-1.5 align-top";
  const sum = (k: "ben_schools" | "ben_teachers" | "ben_students" | "ben_parents" | "funding_amount") => rows.reduce((s, r) => s + Number(r[k] ?? 0), 0);
  return (
    <div className="print-area overflow-x-auto">
      <h4 className="mb-2 text-center font-bold underline">{title}{period && <span className="font-normal"> — في الفترة {period}</span>}</h4>
      <table className="w-full border-collapse text-center text-xs">
        <thead className="bg-muted/60">
          <tr>
            <th className={th} rowSpan={2}>م</th>
            {showDistrict && <th className={th} rowSpan={2}>الإدارة التعليمية</th>}
            {showSchool && <th className={th} rowSpan={2}>المدرسة</th>}
            <th className={th} rowSpan={2}>اسم جهة الدعم (جمعية – مؤسسة – مشروع)</th>
            <th className={th} rowSpan={2}>رقم الإشعار للجمعية أو الرقم القومي للمشروع</th>
            <th className={th} rowSpan={2}>تاريخ الإشعار</th>
            <th className={th} rowSpan={2}>اسم النشاط أو المبادرة</th>
            <th className={th} rowSpan={2}>الهدف من النشاط أو المبادرة</th>
            <th className={th} colSpan={4}>أعداد ونوعية المستفيدين</th>
            <th className={th} rowSpan={2}>حجم التمويل (إجمالي التكلفة) بالجنيهات</th>
            <th className={th} rowSpan={2}>جهة التمويل</th>
            <th className={th} rowSpan={2}>مكان التنفيذ</th>
            <th className={th} rowSpan={2}>مدة النشاط</th>
            <th className={th} rowSpan={2}>بداية النشاط</th>
            <th className={th} rowSpan={2}>نهاية النشاط</th>
            {actions && <th className={`${th} no-print`} rowSpan={2}></th>}
          </tr>
          <tr>
            <th className={th}>مدارس</th><th className={th}>معلمون</th><th className={th}>طلاب</th><th className={th}>أولياء أمور</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td className={td} colSpan={20}>لا توجد أنشطة مسجلة</td></tr>}
          {rows.map((a, i) => (
            <tr key={a.id}>
              <td className={td}>{i + 1}</td>
              {showDistrict && <td className={`${td} font-semibold`}>{a.district_name}</td>}
              {showSchool && <td className={`${td} font-semibold`}>{a.schools?.name ?? ""}</td>}
              <td className={td}>{a.supporter_name}</td>
              <td className={td} dir="ltr">{a.notice_number}</td>
              <td className={td}>{d(a.notice_date)}</td>
              <td className={td}>{a.activity_name}</td>
              <td className={td}>{a.goal}</td>
              <td className={td}>{n(a.ben_schools)}</td><td className={td}>{n(a.ben_teachers)}</td><td className={td}>{n(a.ben_students)}</td><td className={td}>{n(a.ben_parents)}</td>
              <td className={td}>{n(a.funding_amount)}</td>
              <td className={td}>{a.funder}</td>
              <td className={td}>{a.place}</td>
              <td className={td}>{a.duration}</td>
              <td className={td}>{d(a.start_date)}</td>
              <td className={td}>{d(a.end_date)}</td>
              {actions && <td className={`${td} no-print`}>{actions(a)}</td>}
            </tr>
          ))}
          {rows.length > 0 && (
            <tr className="bg-muted/60 font-bold">
              <td className={td} colSpan={6 + (showSchool ? 1 : 0) + (showDistrict ? 1 : 0)}>الإجمالي ({rows.length} نشاط)</td>
              <td className={td}>{n(sum("ben_schools"))}</td><td className={td}>{n(sum("ben_teachers"))}</td><td className={td}>{n(sum("ben_students"))}</td><td className={td}>{n(sum("ben_parents"))}</td>
              <td className={td}>{n(sum("funding_amount"))}</td>
              <td className={td} colSpan={actions ? 6 : 5}></td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
