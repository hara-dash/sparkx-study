import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { resolveSupabaseUrl, resolveSupabasePublishableKey } from "@/integrations/supabase/client";

const HANDLE_RE = /^[a-z0-9_.]{3,20}$/;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

function createAuthedClient(token: string) {
  const url = resolveSupabaseUrl();
  const key = resolveSupabasePublishableKey();
  return createClient(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        h.set("apikey", key);
        h.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers: h });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

function extractToken(request: Request): string {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization") || "";
  return authHeader.replace(/^bearer\s+/i, "").trim();
}

export const Route = createFileRoute("/api/dm-handle")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = extractToken(request);
        if (!token) return json(401, { error: "Unauthorized" });

        const url = new URL(request.url);
        const handle = normalizeHandle(url.searchParams.get("handle") || "");
        if (!HANDLE_RE.test(handle)) {
          return json(400, { error: "Enter a valid @username (3-20 letters, numbers, _ or .)" });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const userClient = createAuthedClient(token);
        const { data: authData } = await userClient.auth.getUser(token);
        const callerId = authData?.user?.id;
        if (!callerId) return json(401, { error: "Unauthorized" });

        for (const client of [supabaseAdmin, userClient]) {
          try {
            const { data: rows, error } = await (client as any)
              .from("profiles")
              .select("id, display_name, focus_layout")
              .limit(1000);

            if (!error && Array.isArray(rows)) {
              const match = rows.find((r: any) => {
                const fl = r?.focus_layout as Record<string, any> | null;
                return typeof fl?.dm_handle === "string" && fl.dm_handle.toLowerCase() === handle;
              });
              if (match && match.id !== callerId) {
                return json(200, {
                  found: true,
                  user: {
                    id: match.id,
                    handle,
                    display_name: match.display_name || `@${handle}`,
                  },
                });
              }
              if (match && match.id === callerId) {
                return json(200, { found: false, self: true });
              }
            }
          } catch {}
        }

        return json(200, { found: false });
      },

      POST: async ({ request }) => {
        const token = extractToken(request);
        if (!token) return json(401, { error: "Unauthorized" });

        const userClient = createAuthedClient(token);
        const { data: authData } = await userClient.auth.getUser(token);
        const callerId = authData?.user?.id;
        if (!callerId) return json(401, { error: "Unauthorized" });

        let body: { handle?: string } = {};
        try {
          body = await request.json();
        } catch {
          return json(400, { error: "Invalid JSON" });
        }

        const handle = normalizeHandle(body.handle || "");
        if (!HANDLE_RE.test(handle)) {
          return json(400, {
            error: "Username must be 3-20 characters (lowercase letters, numbers, _ or .)",
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Check uniqueness
        for (const client of [supabaseAdmin, userClient]) {
          try {
            const { data: rows, error } = await (client as any)
              .from("profiles")
              .select("id, focus_layout")
              .limit(1000);
            if (!error && Array.isArray(rows)) {
              const takenByOther = rows.some((r: any) => {
                if (!r?.id || r.id === callerId) return false;
                const fl = r.focus_layout as Record<string, any> | null;
                return typeof fl?.dm_handle === "string" && fl.dm_handle.toLowerCase() === handle;
              });
              if (takenByOther) {
                return json(409, { error: `@${handle} is already taken. Try another.` });
              }
              break;
            }
          } catch {}
        }

        // Save into caller's profile focus_layout.dm_handle
        const { data: mine } = await (userClient as any)
          .from("profiles")
          .select("focus_layout")
          .eq("id", callerId)
          .maybeSingle();

        const fl =
          mine?.focus_layout && typeof mine.focus_layout === "object"
            ? { ...mine.focus_layout }
            : {};
        fl.dm_handle = handle;

        const { error: updateErr } = await (userClient as any)
          .from("profiles")
          .update({ focus_layout: fl })
          .eq("id", callerId);

        if (updateErr) {
          return json(500, { error: updateErr.message || "Could not save username" });
        }

        return json(200, { success: true, handle });
      },
    },
  },
});
