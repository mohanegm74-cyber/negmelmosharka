import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { LayoutDashboard, School, ClipboardCheck, Megaphone, FileBarChart, Settings, Trophy } from "lucide-react";
import { AppShell, type NavItem } from "@/components/app/AppShell";
import { fetchMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery({ queryKey: ["me", "admin"], queryFn: () => fetchMe("admin"), staleTime: 60_000 });
    if (me?.role !== "admin") throw redirect({ to: me?.role === "school" ? "/school" : "/" });
  },
  head: () => ({ meta: [{ title: "لوحة الإدارة | المشاركة المجتمعية" }] }),
  component: AdminLayout,
});

const nav: NavItem[] = [
  { to: "/admin", label: "لوحة التحكم", icon: LayoutDashboard, exact: true },
  { to: "/admin/schools", label: "المدارس والحسابات", icon: School },
  { to: "/admin/visits", label: "الزيارات والمتابعة", icon: ClipboardCheck },
  { to: "/admin/announcements", label: "الإعلانات والتنبيهات", icon: Megaphone },
  { to: "/admin/achievements", label: "إنجازات المشاركة", icon: Trophy },
  { to: "/admin/reports", label: "التقارير والتصدير", icon: FileBarChart },
  { to: "/admin/settings", label: "إعدادات الإدارة", icon: Settings },
];

function AdminLayout() {
  return (
    <AppShell nav={nav} title="لوحة تحكم الإدارة" subtitle="قسم المشاركة المجتمعية – إدارة أبو حماد التعليمية">
      <Outlet />
    </AppShell>
  );
}
