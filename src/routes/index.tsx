import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, School, Landmark, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { clientFor } from "@/lib/sb";
import { normalizePassword, usernameToEmail } from "@/lib/domain";
import { ensureAdmin } from "@/lib/admin.functions";
import { ensureDirectorate } from "@/lib/directorate.functions";
import { fetchMe } from "@/hooks/use-me";
import logo from "@/assets/mohammed-negm-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | منظومة المشاركة المجتمعية - أبو حماد" },
      { name: "description", content: "دخول الإدارة ومسؤولي المشاركة المجتمعية بمدارس إدارة أبو حماد التعليمية." },
      { property: "og:title", content: "منظومة المشاركة المجتمعية بالمدارس" },
      { property: "og:description", content: "قسم المشاركة المجتمعية – إدارة أبو حماد التعليمية – مديرية التربية والتعليم بالشرقية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginCard({ kind }: { kind: "admin" | "school" | "directorate" }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const isAdmin = kind === "admin";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = clientFor(kind);
    try {
      if (isAdmin) await ensureAdmin().catch(() => null);
      if (kind === "directorate") await ensureDirectorate().catch(() => null);
      const { error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password: normalizePassword(password) });
      if (error) {
        toast.error(error.message.includes("banned") ? "هذا الحساب موقوف، تواصل مع الإدارة" : "اسم المستخدم أو كلمة المرور غير صحيحة");
        return;
      }
      const me = await fetchMe(kind);
      if (isAdmin && me?.role !== "admin") {
        await supabase.auth.signOut();
        toast.error("هذا الحساب ليس حساب إدارة");
        return;
      }
      if (kind === "directorate") {
        if (me?.role !== "directorate") {
          await supabase.auth.signOut();
          toast.error("هذا الحساب ليس حساب المديرية");
          return;
        }
        navigate({ to: "/directorate" });
        return;
      }
      if (!isAdmin && me?.role !== "school") {
        await supabase.auth.signOut();
        toast.error("هذا الحساب ليس حساب مدرسة");
        return;
      }
      navigate({ to: isAdmin ? "/admin" : "/school" });
    } finally {
      setLoading(false);
    }
  }

  const Icon = kind === "directorate" ? Landmark : isAdmin ? ShieldCheck : School;
  const heading = kind === "directorate" ? "دخول المديرية" : isAdmin ? "دخول الإدارة التعليمية" : "دخول عضو المشاركة بالمدرسة";
  const sub = kind === "directorate" ? "لوحة التحكم المركزية للمديرية" : isAdmin ? "قسم المشاركة المجتمعية بالإدارة" : "بحساب المدرسة المسلَّم من الإدارة";
  return (
    <form onSubmit={submit}>
      <div className="mb-5 flex items-center gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${kind === "directorate" ? "bg-sidebar text-sidebar-primary" : isAdmin ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold">{heading}</h2>
          <p className="text-sm text-muted-foreground">{sub}</p>
        </div>
      </div>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-u`}>اسم المستخدم</Label>
          <Input id={`${kind}-u`} dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-p`}>كلمة المرور</Label>
          <Input id={`${kind}-p`} dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        <Button type="submit" className="w-full" variant={isAdmin ? "default" : "secondary"} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          دخول
        </Button>
      </div>
    </form>
  );
}

const KINDS = [["directorate", "المديرية"], ["admin", "الإدارة"], ["school", "المدرسة"]] as const;

function LoginPage() {
  const [kind, setKind] = useState<"admin" | "school" | "directorate">("directorate");
  return (
    <div className="flex min-h-screen flex-col bg-hero text-primary-foreground">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-4 py-10">
        <img src={logo.url} alt="شعار محمد نجم" width={112} height={112} className="designer-logo-pulse h-28 w-28 rounded-2xl object-contain shadow-soft" />
        <p className="mt-4 text-center text-sm font-semibold text-gold">مديرية التربية والتعليم بالشرقية • إدارة أبو حماد التعليمية</p>
        <h1 className="mt-2 text-center text-3xl font-extrabold leading-tight md:text-4xl">منظومة المشاركة المجتمعية بالمدارس</h1>
        <div className="mt-8 w-full rounded-2xl border bg-card p-5 text-card-foreground shadow-soft">
          <div role="tablist" className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            {KINDS.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
                className={`rounded-lg px-2 py-2 text-sm font-semibold transition-colors ${kind === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
            ))}
          </div>
          <LoginCard key={kind} kind={kind} />
        </div>
      </main>
      <footer className="border-t border-primary-foreground/15 px-4 py-6 text-center text-sm text-primary-foreground/80">
        <p className="designer-credit font-display text-base font-bold text-primary-foreground">تصميم وبرمجة الأستاذ محمد نجم</p>
        <p className="mt-1">مصمم التطبيق الأستاذ / محمد نجم — إدارة أبوحماد التعليمية</p>
        <div className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1">
          <p>مدير عام القسم: <span className="font-semibold text-gold">الدكتورة / أمل القيشاوي</span></p>
          <p>وكيل المديرية: <span className="font-semibold text-gold">الأستاذ / محمد الزهيري</span></p>
        </div>
        <p className="mt-3 border-t border-primary-foreground/10 pt-3 text-xs">جميع الحقوق محفوظة © {new Date().getFullYear()} — وكيل أول وزارة التربية والتعليم الأستاذ / محمد رمضان</p>
      </footer>
    </div>
  );
}
