import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, School, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { clientFor } from "@/lib/sb";
import { normalizePassword, usernameToEmail } from "@/lib/domain";
import { ensureAdmin } from "@/lib/admin.functions";
import { fetchMe } from "@/hooks/use-me";
import { Footer } from "@/components/app/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import heroImg from "@/assets/community-school.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | منظومة المشاركة المجتمعية - أبو حماد" },
      { name: "description", content: "دخول الإدارة ومسؤولي المشاركة المجتمعية بمدارس إدارة أبو حماد التعليمية." },
      { property: "og:title", content: "منظومة المشاركة المجتمعية بالمدارس" },
      { property: "og:description", content: "قسم المشاركة المجتمعية – إدارة أبو حماد التعليمية – مديرية التربية والتعليم بالشرقية." },
    ],
  }),
  component: LoginPage,
});

function LoginCard({ kind }: { kind: "admin" | "school" }) {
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

  const Icon = isAdmin ? ShieldCheck : School;
  return (
    <form onSubmit={submit} className="rounded-2xl border bg-card p-6 shadow-soft">
      <div className="mb-5 flex items-center gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${isAdmin ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold">{isAdmin ? "دخول الإدارة" : "دخول عضو المشاركة بالمدرسة"}</h2>
          <p className="text-sm text-muted-foreground">{isAdmin ? "قسم المشاركة المجتمعية" : "بحساب المدرسة المسلَّم من الإدارة"}</p>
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

function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-hero">
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-10 lg:grid-cols-2">
        <section className="text-primary-foreground">
          <p className="text-sm font-semibold tracking-wide text-gold">مديرية التربية والتعليم بالشرقية • إدارة أبو حماد التعليمية</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight md:text-5xl">منظومة المشاركة المجتمعية بالمدارس</h1>
          <p className="mt-4 max-w-lg text-primary-foreground/80">
            منصة موحدة لمتابعة خطط المشاركة المجتمعية ومجالس الأمناء والمبادرات والزيارات الميدانية لجميع مدارس الإدارة.
          </p>
          <img src={heroImg} alt="مشاركة أولياء الأمور والمعلمين في أنشطة المدرسة" className="mt-8 hidden w-full max-w-lg rounded-2xl border border-primary-foreground/20 shadow-soft lg:block" />
        </section>
        <section className="grid gap-5">
          <LoginCard kind="admin" />
          <LoginCard kind="school" />
        </section>
      </main>
      <Footer variant="hero" />
    </div>
  );
}
