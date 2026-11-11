import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/sb";

export const schoolsQuery = queryOptions({
  queryKey: ["schools"],
  queryFn: async () => {
    const { data, error } = await supabase.from("schools").select("*").order("name");
    if (error) throw error;
    return data;
  },
  refetchInterval: 30_000,
});

export const schoolQuery = (id: string) =>
  queryOptions({
    queryKey: ["school", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

export const visitsQuery = queryOptions({
  queryKey: ["visits"],
  queryFn: async () => {
    const { data, error } = await supabase.from("visits").select("*, schools(name)").order("visit_date", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const announcementsQuery = queryOptions({
  queryKey: ["announcements"],
  queryFn: async () => {
    const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const feedbackQuery = (schoolId: string) =>
  queryOptions({
    queryKey: ["feedback", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("feedback").select("*").eq("school_id", schoolId).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: async () => {
    const { data, error } = await supabase.from("activity_log").select("*, schools(name)").order("created_at", { ascending: false }).limit(15);
    if (error) throw error;
    return data;
  },
  refetchInterval: 30_000,
});

export async function logActivity(schoolId: string | null, action: string, byName: string) {
  await supabase.from("activity_log").insert({ school_id: schoolId, action, by_name: byName });
}

export function fmtDate(d: string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = new Date(d);
  return withTime
    ? date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })
    : date.toLocaleDateString("ar-EG", { dateStyle: "medium" });
}

export const credentialsQuery = queryOptions({
  queryKey: ["school_credentials"],
  queryFn: async () => {
    const { data, error } = await supabase.from("school_credentials").select("school_id, password");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.school_id, r.password])) as Record<string, string>;
  },
});
