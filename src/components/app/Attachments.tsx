import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function Attachments({ schoolId, tabKey, canEdit = true }: { schoolId: string; tabKey: string; canEdit?: boolean }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const prefix = `${schoolId}/${tabKey}`;
  const key = ["files", prefix];
  const { data: files = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("attachments").list(prefix, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
      if (error) throw error;
      const list = (data ?? []).filter((f) => f.name !== ".emptyFolderPlaceholder");
      if (!list.length) return [];
      const { data: signed } = await supabase.storage.from("attachments").createSignedUrls(list.map((f) => `${prefix}/${f.name}`), 3600);
      return list.map((f, i) => ({ name: f.name, url: signed?.[i]?.signedUrl ?? "", isImage: /\.(png|jpe?g|webp|gif)$/i.test(f.name) }));
    },
  });

  async function upload(fl: FileList | null) {
    if (!fl?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(fl)) {
        const ext = f.name.includes(".") ? f.name.split(".").pop() : "bin";
        const path = `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error } = await supabase.storage.from("attachments").upload(path, f, { contentType: f.type });
        if (error) throw error;
      }
      toast.success("تم رفع الملفات");
      qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error("تعذر الرفع: " + (e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(name: string) {
    if (!confirm("حذف هذا الملف؟")) return;
    const { error } = await supabase.storage.from("attachments").remove([`${prefix}/${name}`]);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: key });
  }

  return (
    <div className="rounded-xl border border-dashed p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">الصور والمستندات ({files.length})</p>
        {canEdit && (
          <>
            <input ref={input} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={(e) => upload(e.target.files)} />
            <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} رفع ملفات
            </Button>
          </>
        )}
      </div>
      {files.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {files.map((f) => (
            <div key={f.name} className="group relative overflow-hidden rounded-lg border bg-muted">
              <a href={f.url} target="_blank" rel="noreferrer" className="block aspect-square">
                {f.isImage ? <img src={f.url} alt="مرفق" className="h-full w-full object-cover" loading="lazy" /> : (
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-muted-foreground"><FileText className="h-8 w-8" /><span className="text-xs">{f.name.split(".").pop()?.toUpperCase()}</span></div>
                )}
              </a>
              {canEdit && (
                <button onClick={() => remove(f.name)} className="absolute left-1 top-1 rounded-md bg-card/90 p-1 text-destructive opacity-0 transition group-hover:opacity-100" aria-label="حذف">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
