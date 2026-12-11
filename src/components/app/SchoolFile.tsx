import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X, Loader2, CloudCheck, Send, Award } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/sb";
import { BASIC_FIELDS, SCHOOL_TYPES, STAGES, TABS, computeStats, evaluationLabel, type SchoolData } from "@/lib/domain";
import { fmtDate, logActivity, schoolQuery } from "@/lib/queries";
import { Attachments } from "./Attachments";
import { SchoolAchievements } from "./SchoolAchievements";
import { ProgressBar } from "./StatCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

/** Extra staff details shown in school settings; not part of checklist completion. */
const STAFF_FIELDS = [
  { key: "principal_phone", label: "هاتف مدير المدرسة" },
  { key: "deputy_name", label: "اسم وكيل المدرسة" },
  { key: "deputy_phone", label: "هاتف وكيل المدرسة" },
];

type School = ReturnType<typeof useSuspenseQuery<any>>["data"];

export const SCHOOL_TABS = [{ key: "basic", title: "البيانات الأساسية" }, ...TABS.map((t) => ({ key: t.key, title: t.title })), { key: "achievements", title: "إنجازات المشاركة" }, { key: "settings", title: "إعدادات المدرسة" }, { key: "eval", title: "نسبة الإنجاز والتقييم" }];

export function SchoolFile({ schoolId, byName, mode, tab: forcedTab }: { schoolId: string; byName: string; mode: "admin" | "school"; tab?: string }) {
  const qc = useQueryClient();
  const { data: server } = useSuspenseQuery(schoolQuery(schoolId));
  const [school, setSchool] = useState<School>(server);
  const [ownTab, setTab] = useState("basic");
  const tab = forcedTab ?? ownTab;
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const dirty = useRef(false);
  const stats = useMemo(() => computeStats(school), [school]);

  useEffect(() => {
    if (!dirty.current) setSchool(server);
  }, [server]);

  useEffect(() => {
    if (!dirty.current) return undefined;
    setStatus("saving");
    const t = setTimeout(async () => {
      const patch: Record<string, unknown> = { data: school.data, academic_year: school.academic_year ?? "", progress: stats.completion, updated_by_name: byName };
      for (const f of BASIC_FIELDS) patch[f.key] = school[f.key] ?? "";
      for (const f of STAFF_FIELDS) patch[f.key] = school[f.key] ?? "";
      const { error } = await supabase.from("schools").update(patch as never).eq("id", schoolId);
      if (error) {
        setStatus("idle");
        toast.error("لم يتم الحفظ: " + error.message);
        return;
      }
      dirty.current = false;
      setStatus("saved");
      qc.invalidateQueries({ queryKey: ["schools"] });
      qc.setQueryData(schoolQuery(schoolId).queryKey, { ...school, progress: stats.completion, updated_at: new Date().toISOString(), updated_by_name: byName });
    }, 1200);
    return () => clearTimeout(t);
  }, [school]); // eslint-disable-line react-hooks/exhaustive-deps

  function setField(k: string, v: string) {
    dirty.current = true;
    setSchool((s: School) => ({ ...s, [k]: v }));
  }
  function setTabData(tabKey: string, patch: { item?: [string, "yes" | "no" | undefined]; notes?: string }) {
    dirty.current = true;
    setSchool((s: School) => {
      const data: SchoolData = { ...(s.data ?? {}) };
      const td = { ...(data[tabKey] ?? {}), items: { ...(data[tabKey]?.items ?? {}) } };
      if (patch.item) td.items[patch.item[0]] = patch.item[1];
      if (patch.notes !== undefined) td.notes = patch.notes;
      data[tabKey] = td;
      return { ...s, data };
    });
  }

  async function submit() {
    const { error } = await supabase.from("schools").update({ submitted_at: new Date().toISOString(), updated_by_name: byName }).eq("id", schoolId);
    if (error) { toast.error(error.message); return; }
    await logActivity(schoolId, `أرسلت المدرسة تحديثًا للإدارة (نسبة الاستكمال ${stats.completion}%)`, byName);
    toast.success("تم إرسال البيانات للإدارة");
    qc.invalidateQueries({ queryKey: schoolQuery(schoolId).queryKey });
  }

  const tabs = SCHOOL_TABS;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-soft">
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-bold">{school.name}</h2>
          <p className="text-xs text-muted-foreground">
            كود: <span dir="ltr">{school.code}</span> • آخر تحديث: {fmtDate(school.updated_at, true)} بواسطة {school.updated_by_name ?? "—"}
            {school.submitted_at && <> • آخر إرسال: {fmtDate(school.submitted_at, true)}</>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-44"><ProgressBar value={stats.completion} /></div>
          <span className="flex items-center gap-1 text-xs text-muted-foreground no-print">
            {status === "saving" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> جارٍ الحفظ</> : status === "saved" ? <><CloudCheck className="h-3.5 w-3.5 text-success" /> تم الحفظ تلقائيًا</> : null}
          </span>
          {mode === "school" && <Button onClick={submit} className="no-print"><Send className="h-4 w-4" /> إرسال للإدارة</Button>}
        </div>
      </div>

      <div className={forcedTab ? "" : "grid gap-4 lg:grid-cols-[240px_1fr]"}>
        {!forcedTab && <nav className="no-print flex gap-1 overflow-x-auto rounded-xl border bg-card p-2 lg:flex-col">
          {tabs.map((t, i) => {
            const st = stats.perTab[t.key];
            return (
              <Button
                variant="ghost"
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-right text-sm transition-colors ${tab === t.key ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${tab === t.key ? "bg-primary-foreground/20" : "bg-muted"}`}>{i + 1}</span>
                <span className="flex-1">{t.title}</span>
                {st && st.answered === st.total && <Check className="h-4 w-4 text-success" />}
              </Button>
            );
          })}
        </nav>}

        <section className="rounded-xl border bg-card p-4 md:p-6">
          {(tab === "basic" || tab === "settings") && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 font-bold">بيانات المدرسة</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {tab === "settings" && <Field f={{ key: "academic_year", label: "العام الدراسي" }} value={school.academic_year ?? ""} onChange={(v) => setField("academic_year", v)} />}
                  {BASIC_FIELDS.slice(0, 6).map((f) => <Field key={f.key} f={f} value={school[f.key] ?? ""} onChange={(v) => setField(f.key, v)} />)}
                </div>
              </div>
              {tab === "settings" && (
                <div>
                  <h3 className="mb-3 font-bold">بيانات المدير والوكيل</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {STAFF_FIELDS.map((f) => <Field key={f.key} f={f} value={school[f.key] ?? ""} onChange={(v) => setField(f.key, v)} />)}
                  </div>
                </div>
              )}
              <div>
                <h3 className="mb-3 font-bold">بيانات مسؤول المشاركة المجتمعية</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {BASIC_FIELDS.slice(6).map((f) => <Field key={f.key} f={f} value={school[f.key] ?? ""} onChange={(v) => setField(f.key, v)} />)}
                </div>
              </div>
            </div>
          )}

          {TABS.filter((t) => t.key === tab).map((t) => {
            const td = (school.data as SchoolData)?.[t.key] ?? {};
            return (
              <div key={t.key} className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">{t.title}</h3>
                  <span className="text-sm text-muted-foreground">{stats.perTab[t.key]?.yes ?? 0} موجود من {t.items.length}</span>
                </div>
                <ul className="divide-y rounded-lg border">
                  {t.items.map((item, i) => {
                    const v = td.items?.[String(i)];
                    return (
                      <li key={i} className="flex flex-wrap items-center justify-between gap-2 p-3">
                        <span className="text-sm">{item}</span>
                        <div className="flex gap-2">
                          <button onClick={() => setTabData(t.key, { item: [String(i), v === "yes" ? undefined : "yes"] })} className={`flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${v === "yes" ? "border-success bg-success text-success-foreground" : "hover:bg-success/10"}`}>
                            <Check className="h-3.5 w-3.5" /> موجود
                          </button>
                          <button onClick={() => setTabData(t.key, { item: [String(i), v === "no" ? undefined : "no"] })} className={`flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${v === "no" ? "border-destructive bg-destructive text-destructive-foreground" : "hover:bg-destructive/10"}`}>
                            <X className="h-3.5 w-3.5" /> غير موجود
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="space-y-1.5">
                  <Label>ملاحظات</Label>
                  <Textarea rows={3} value={td.notes ?? ""} onChange={(e) => setTabData(t.key, { notes: e.target.value })} placeholder="اكتب ملاحظاتك هنا..." />
                </div>
                <Attachments schoolId={schoolId} tabKey={t.key} />
              </div>
            );
          })}

          {tab === "achievements" && <SchoolAchievements schoolId={schoolId} schoolName={school.name} byName={byName} mode={mode} />}

          {tab === "eval" && (
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl bg-primary/10 p-5 text-center"><p className="text-sm text-muted-foreground">نسبة استكمال البيانات</p><p className="font-display text-4xl font-bold text-primary">{stats.completion}%</p></div>
                <div className="rounded-xl bg-accent p-5 text-center"><p className="text-sm text-muted-foreground">نسبة توافر العناصر</p><p className="font-display text-4xl font-bold text-accent-foreground">{stats.evaluation}%</p></div>
                <div className="rounded-xl bg-success/15 p-5 text-center"><p className="text-sm text-muted-foreground">التقييم العام</p><p className="mt-1 flex items-center justify-center gap-2 font-display text-2xl font-bold text-success"><Award className="h-6 w-6" />{evaluationLabel(stats.evaluation)}</p></div>
              </div>
              <div className="space-y-2">
                {TABS.map((t) => {
                  const st = stats.perTab[t.key];
                  return (
                    <div key={t.key} className="grid grid-cols-[1fr_160px] items-center gap-3 text-sm">
                      <span>{t.title}</span>
                      <ProgressBar value={st ? Math.round((st.yes / st.total) * 100) : 0} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Field({ f, value, onChange }: { f: { key: string; label: string }; value: string; onChange: (v: string) => void }) {
  const list = f.key === "stage" ? STAGES : f.key === "school_type" ? SCHOOL_TYPES : null;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={f.key}>{f.label}</Label>
      <Input id={f.key} value={value} list={list ? `${f.key}-list` : undefined} onChange={(e) => onChange(e.target.value)} dir={f.key.includes("phone") || f.key.includes("national") ? "ltr" : undefined} />
      {list && <datalist id={`${f.key}-list`}>{list.map((x) => <option key={x} value={x} />)}</datalist>}
    </div>
  );
}
