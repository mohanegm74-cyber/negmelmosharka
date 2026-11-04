export function Footer({ variant = "default" }: { variant?: "default" | "hero" }) {
  const muted = variant === "hero" ? "text-primary-foreground/75" : "text-muted-foreground";
  const strong = variant === "hero" ? "text-primary-foreground" : "text-foreground";
  return (
    <footer className={`no-print border-t border-border/40 px-4 py-5 text-center text-sm ${muted}`}>
      <p className={`font-display font-bold ${strong}`}>تصميم وبرمجة الأستاذ محمد نجم</p>
      <p className="mt-1">
        مدير إدارة المتابعة الدكتورة / أمل &nbsp;•&nbsp; مدير عام الإدارة <span className="font-semibold">الأستاذ</span> / محمد العباسي
      </p>
    </footer>
  );
}
