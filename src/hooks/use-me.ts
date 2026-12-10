import { useQuery } from "@tanstack/react-query";
import { supabase as current, type Portal, clientFor, portalFor } from "@/lib/sb";

export type Me = {
  userId: string;
  username: string;
  displayName: string;
  role: "admin" | "school" | "directorate" | null;
  schoolId: string | null;
  districtId: string | null;
};

export async function fetchMe(portal?: Portal): Promise<Me | null> {
  const supabase = portal ? clientFor(portal) : current;
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const role = roles?.some((r) => r.role === "directorate") ? "directorate" : roles?.some((r) => r.role === "admin") ? "admin" : roles?.some((r) => r.role === "school") ? "school" : null;
  let districtId: string | null = null;
  if (role === "admin") {
    const { data: d } = await supabase.from("districts").select("id").eq("user_id", user.id).maybeSingle();
    districtId = d?.id ?? null;
  }
  let schoolId: string | null = null;
  if (role === "school") {
    const { data: s } = await supabase.from("schools").select("id").eq("user_id", user.id).maybeSingle();
    schoolId = s?.id ?? null;
  }
  const meta = user.user_metadata ?? {};
  return {
    userId: user.id,
    username: meta["username"] ?? user.email?.split("@")[0] ?? "",
    displayName: meta["display_name"] ?? meta["username"] ?? "",
    role,
    schoolId,
    districtId,
  };
}

export function useMe() {
  return useQuery({ queryKey: ["me", typeof window === "undefined" ? "" : portalFor(window.location.pathname)], queryFn: () => fetchMe(), staleTime: 60_000 });
}
