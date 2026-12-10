import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createMiddleware } from "@tanstack/react-start";
import type { Database } from "@/integrations/supabase/types";
import { supabase as baseClient } from "@/lib/sb";
import { brokeredPreviewStorage } from "@/integrations/supabase/previewAuthStorage";

/** Two independent sessions (admin / school) so both can be signed in from the same browser. */
export type Portal = "admin" | "school" | "directorate";
type C = SupabaseClient<Database>;
const clients: Partial<Record<Portal, C>> = {};

export function portalFor(path: string): Portal {
  if (path.startsWith("/school")) return "school";
  if (path.startsWith("/directorate")) return "directorate";
  return "admin";
}

export function clientFor(portal: Portal): C {
  if (typeof window === "undefined") return baseClient as unknown as C;
  if (!clients[portal]) {
    const url = import.meta.env["VITE_SUPABASE_URL"] as string;
    const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string;
    clients[portal] = createClient<Database>(url, key, {
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
      auth: { storage: brokeredPreviewStorage(), storageKey: `cp-auth-${portal}`, persistSession: true, autoRefreshToken: true },
    });
  }
  return clients[portal]!;
}

/** Client for the portal the user is currently viewing. */
export const supabase = new Proxy({} as C, {
  get(_, prop) {
    const c = clientFor(typeof window === "undefined" ? "admin" : portalFor(window.location.pathname));
    const v = Reflect.get(c, prop);
    return typeof v === "function" ? v.bind(c) : v;
  },
});

export const attachPortalAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
});
