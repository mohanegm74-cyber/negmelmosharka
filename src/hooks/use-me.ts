import { useQuery } from "@tanstack/react-query";
import { supabase as current, type Portal, clientFor } from "@/lib/sb";

export type Me = {
  userId: string;
  username: string;
  displayName: string;
  role: "admin" | "school" | null;
  schoolId: string | null;
};

export async function fetchMe(portal?: Portal): Promise<Me | null> {
  const supabase = portal ? clientFor(portal) : current;
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const role = roles?.some((r) => r.role === "admin") ? "admin" : roles?.some((r) => r.role === "school") ? "school" : null;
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
  };
}

export function useMe() {
  return useQuery({ queryKey: ["me", typeof window === "undefined" ? "" : (window.location.pathname.startsWith("/school") ? "school" : "admin")], queryFn: () => fetchMe(), staleTime: 60_000 });
}
