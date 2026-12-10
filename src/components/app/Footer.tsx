import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { supabase, portalFor } from "@/lib/sb";
import { footerEntries, type FooterSettings } from "@/lib/official-settings";
import logo from "@/assets/mohammed-negm-logo.png.asset.json";

export function Footer({ variant = "default" }: { variant?: "default" | "hero" }) {
  const { pathname } = useLocation();
  const { data } = useQuery({
    queryKey: ["footer_settings", portalFor(pathname)],
    enabled: pathname !== "/",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("footer_settings");
      if (error) throw error;
      return data as FooterSettings;
    },
    refetchInterval: 30_000,
  });
  const entries = footerEntries(data ?? {});
  const muted = variant === "hero" ? "text-primary-foreground/75" : "text-muted-foreground";
  const strong = variant === "hero" ? "text-primary-foreground" : "text-foreground";
  return (
    <footer className={`app-footer border-t border-border/40 px-4 py-5 text-center text-sm ${muted}`}>
      {entries.length > 0 && <dl className="mx-auto mb-4 flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-2">
        {entries.map(([label, value]) => <div key={label} className="flex max-w-full flex-wrap justify-center gap-x-1 break-words"><dt>{label}:</dt><dd className={`font-semibold ${strong}`}>{value}</dd></div>)}
      </dl>}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="designer-logo-pulse"><img src={logo.url} alt="شعار محمد نجم" width={72} height={72} className="designer-logo-wave h-18 w-18 rounded-lg object-contain" /></div>
        <div>
          <p className={`designer-credit font-display font-bold ${strong}`}>تصميم وبرمجة الأستاذ محمد نجم</p>
          <p className="mt-1">مصمم البرنامج الأستاذ / محمد نجم — إدارة أبوحماد التعليمية</p>
        </div>
      </div>
    </footer>
  );
}
