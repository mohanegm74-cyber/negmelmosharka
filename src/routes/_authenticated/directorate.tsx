import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { LayoutDashboard, Building2, FileBarChart, Megaphone, Settings, Trophy } from "lucide-react";
import { AppShell, type NavItem } from "@/components/app/AppShell";
import { fetchMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/directorate")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery({ queryKey: ["me", "directorate"], queryFn: () => fetchMe("directorate"), staleTime: 60_000 });
    if (me?.role !== "directorate") throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "لوحة المديرية | المشاركة المجتمعية" }, { name: "description", content: "لوحة المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:title", content: "لوحة المديرية | المشاركة المجتمعية" }, { property: "og:description", content: "لوحة المديرية في منظومة المشاركة المجتمعية بالمدارس." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DirectorateLayout,
});

const nav: NavItem[] = [
  { to: "/directorate", label: "لوحة التحكم", icon: LayoutDashboard, exact: true },
  { to: "/directorate/districts", label: "الإدارات والحسابات", icon: Building2 },
  { to: "/directorate/reports", label: "تقارير الإدارات", icon: FileBarChart },
  { to: "/directorate/achievements", label: "إنجازات المشاركة", icon: Trophy },
  { to: "/directorate/announcements", label: "الإعلانات والتعليمات", icon: Megaphone },
  { to: "/directorate/settings", label: "إعدادات المديرية", icon: Settings },
];

function DirectorateLayout() {
  return (
    <AppShell nav={nav} org="مديرية التربية والتعليم بالشرقية" title="لوحة تحكم المديرية" subtitle="المتابعة المركزية للمشاركة المجتمعية بالإدارات التعليمية">
      <Outlet />
    </AppShell>
  );
}
