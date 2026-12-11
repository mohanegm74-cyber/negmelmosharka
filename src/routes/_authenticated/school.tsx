import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LayoutDashboard, Megaphone, AlertTriangle, MessageSquareText, FileText } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { SCHOOL_TABS, SchoolFile } from "@/components/app/SchoolFile";
import { fetchMe } from "@/hooks/use-me";
import { announcementsQuery, feedbackQuery, fmtDate, schoolQuery } from "@/lib/queries";
import { ANNOUNCEMENT_KINDS } from "@/lib/domain";

export const Route = createFileRoute("/_authenticated/school")({
  validateSearch: (s: Record<string, unknown>): { tab?: string } => (typeof s["tab"] === "string" && s["tab"] ? { tab: s["tab"] } : {}),
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery({ queryKey: ["me", "school"], queryFn: () => fetchMe("school"), staleTime: 60_000 });
    if (me?.role === "admin") throw redirect({ to: "/admin" });
    if (me?.role !== "school" || !me.schoolId) throw redirect({ to: "/" });
    return { schoolId: me.schoolId, displayName: me.displayName };
  },
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(schoolQuery(context.schoolId)),
    context.queryClient.ensureQueryData(announcementsQuery),
    context.queryClient.ensureQueryData(feedbackQuery(context.schoolId)),
  ]),
  head: () => ({ meta: [{ title: "ملف عضو المشاركة بالمدرسة | المشاركة المجتمعية" }, { name: "description", content: "ملف عضو المشاركة بالمدرسة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "ملف عضو المشاركة بالمدرسة | المشاركة المجتمعية" }, { property: "og:description", content: "ملف عضو المشاركة بالمدرسة في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SchoolPage,
});

function SchoolPage() {
  const { schoolId } = Route.useRouteContext();
  const { data: school } = useSuspenseQuery(schoolQuery(schoolId));
  const { data: ann } = useSuspenseQuery(announcementsQuery);
  const { data: feedback } = useSuspenseQuery(feedbackQuery(schoolId));
  const byName = school.officer_name ? `${school.officer_name} (المدرسة)` : "مسؤول المدرسة";
  const { tab } = Route.useSearch();
  const current = SCHOOL_TABS.some((t) => t.key === tab) ? tab : undefined;
  const nav = [
    { to: "/school", label: "لوحة التحكم", icon: LayoutDashboard, search: {}, active: !current },
    ...SCHOOL_TABS.map((t) => ({ to: "/school", label: t.title, icon: FileText, search: { tab: t.key }, active: current === t.key })),
  ];

  return (
    <AppShell nav={nav} title={school.name} subtitle="حساب عضو المشاركة المجتمعية">
      <div className="space-y-5">
        {current ? <SchoolFile schoolId={schoolId} byName={byName} mode="school" tab={current} /> : <>
        {school.progress < 100 && (
          <div className="flex items-center gap-3 rounded-xl border border-warning bg-warning/15 p-4 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning-foreground" />
            <p>بيانات المدرسة غير مكتملة ({school.progress}%). برجاء استكمال جميع التبويبات ثم الضغط على "إرسال للإدارة".</p>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-2 flex items-center gap-2 font-bold"><Megaphone className="h-5 w-5 text-primary" /> إعلانات الإدارة</h3>
            <ul className="max-h-52 space-y-2 overflow-y-auto">
              {ann.length === 0 && <li className="text-sm text-muted-foreground">لا توجد إعلانات</li>}
              {ann.map((a) => (
                <li key={a.id} className={`rounded-lg p-3 text-sm ${a.kind === "alert" ? "bg-destructive/10" : "bg-muted"}`}>
                  <p className="font-semibold">[{ANNOUNCEMENT_KINDS[a.kind] ?? a.kind}] {a.title}</p>
                  <p className="whitespace-pre-wrap">{a.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{fmtDate(a.created_at, true)}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-2 flex items-center gap-2 font-bold"><MessageSquareText className="h-5 w-5 text-gold" /> ملاحظات وتوصيات الإدارة</h3>
            <ul className="max-h-52 space-y-2 overflow-y-auto">
              {feedback.length === 0 && <li className="text-sm text-muted-foreground">لا توجد ملاحظات</li>}
              {feedback.map((f) => (
                <li key={f.id} className="rounded-lg bg-accent/60 p-3 text-sm"><p className="whitespace-pre-wrap">{f.body}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(f.created_at, true)}</p></li>
              ))}
            </ul>
          </div>
        </div>
        </>}
      </div>
    </AppShell>
  );
}
