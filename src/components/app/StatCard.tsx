import type { LucideIcon } from "lucide-react";

const tones = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  warning: "bg-warning/20 text-warning-foreground",
  destructive: "bg-destructive/10 text-destructive",
  gold: "bg-accent text-accent-foreground",
};

export function StatCard({ icon: Icon, label, value, tone = "primary" }: { icon: LucideIcon; label: string; value: string | number; tone?: keyof typeof tones }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-soft">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="font-display text-3xl font-bold">{value}</p>
        </div>
      </div>
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const tone = value >= 80 ? "bg-success" : value >= 50 ? "bg-gold" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-full min-w-16 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="w-10 text-xs font-semibold tabular-nums">{value}%</span>
    </div>
  );
}
