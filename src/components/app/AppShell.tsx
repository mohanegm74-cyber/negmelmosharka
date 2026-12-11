import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { LogOut, Menu, X } from "lucide-react";
import { supabase } from "@/lib/sb";
import { Footer } from "./Footer";
import { Button } from "@/components/ui/button";
import logo from "@/assets/mohammed-negm-logo.png.asset.json";

export type NavItem = { to: string; label: string; icon: LucideIcon; exact?: boolean; search?: Record<string, string>; active?: boolean };

export function AppShell({ nav, title, subtitle, org = "إدارة أبو حماد التعليمية", children }: { nav: NavItem[]; title: string; subtitle?: string; org?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut({ scope: "local" });
    navigate({ to: "/", replace: true });
  }
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
        <img src={logo.url} alt="الشعار" width={48} height={48} className="designer-logo-pulse h-12 w-12 shrink-0 rounded-lg object-contain" />
        <div className="min-w-0">
        <p className="text-xs text-sidebar-foreground/70">{org}</p>
        <p className="font-display text-lg font-bold text-sidebar-primary">المشاركة المجتمعية</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map((n) => (
          <Link
            key={n.to + (n.search ? JSON.stringify(n.search) : "")}
            to={n.to}
            search={n.search as never}
            onClick={() => setOpen(false)}
            activeOptions={{ exact: !!n.exact }}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${n.active === undefined ? "data-[status=active]:bg-sidebar-primary data-[status=active]:font-semibold data-[status=active]:text-sidebar-primary-foreground" : n.active ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground" : ""}`}
          >
            <n.icon className="h-4 w-4" />
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent">
          <LogOut className="h-4 w-4" /> تسجيل الخروج
        </button>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 bg-sidebar lg:block">{sidebar}</aside>
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 right-0 w-72 bg-sidebar">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b bg-card/90 px-4 py-3 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(!open)} aria-label="القائمة">
            {open ? <X /> : <Menu />}
          </Button>
          <img src={logo.url} alt="الشعار" width={40} height={40} className="designer-logo-wave h-10 w-10 shrink-0 rounded-lg object-contain" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold">{title}</h1>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </header>
        <main className="print-area flex-1 p-4 md:p-6">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
