import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sendWebPush, type StoredPushSub } from "@/lib/web-push-server";

const jsonRes = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const DEFAULT_SUPABASE_URL = "https://tbqeupaewcbfljivsugq.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_waC6qsbm_8FKJIKpyKxqxw_aoWMbVtP";

export const Route = createFileRoute("/api/web-push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
        const anon = process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY;

        const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
        if (!token || token.split(".").length !== 3) {
          return jsonRes(401, { error: "Unauthorized" });
        }

        const supabase = createClient<Database>(url, anon, {
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (h.get("Authorization") === `Bearer ${anon}`) h.delete("Authorization");
              h.set("apikey", anon);
              return fetch(input, { ...init, headers: h });
            },
          },
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });

        const { data: claims, error: claimsError } = await supabase.auth.getClaims(token);
        const userId = claims?.claims?.sub;
        if (claimsError || !userId) {
          return jsonRes(401, { error: "Invalid session" });
        }

        let isAdmin = false;
        try {
          const { data: roleData } = await supabase.rpc("has_role", {
            _user_id: userId,
            _role: "admin",
          });
          isAdmin = !!roleData;
        } catch {}

        if (!isAdmin) {
          return jsonRes(403, { error: "Admin role required to send push broadcasts." });
        }

        let payload: { title?: string; body?: string; url?: string; targetUserId?: string };
        try {
          payload = (await request.json()) as any;
        } catch {
          return jsonRes(400, { error: "Invalid JSON body" });
        }

        const title = String(payload.title || "Study SparkX 🐾").trim().slice(0, 80);
        const bodyText = String(payload.body || "New update on Study SparkX!").trim().slice(0, 240);
        const targetUrl = String(payload.url || "/focus").trim().slice(0, 200);

        let readerClient: any = supabase;
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (supabaseAdmin) readerClient = supabaseAdmin;
        } catch {}

        let query = readerClient.from("profiles").select("id, focus_layout");
        if (payload.targetUserId) {
          query = query.eq("id", payload.targetUserId);
        }

        const { data: rows, error: fetchErr } = await query;
        if (fetchErr) {
          return jsonRes(500, { error: fetchErr.message });
        }

        const targets: { userId: string; sub: StoredPushSub; fl: Record<string, unknown> }[] = [];
        for (const r of rows ?? []) {
          const fl = r?.focus_layout;
          if (fl && typeof fl === "object" && (fl as any).web_push_sub) {
            const sub = (fl as any).web_push_sub as StoredPushSub;
            if (sub?.endpoint && sub?.keys?.p256dh && sub?.keys?.auth) {
              targets.push({ userId: r.id, sub, fl: fl as Record<string, unknown> });
            }
          }
        }

        let sent = 0;
        let failed = 0;
        await Promise.all(
          targets.map(async (t) => {
            try {
              const res = await sendWebPush(t.sub, {
                title,
                body: bodyText,
                url: targetUrl,
                tag: `sparkx-broadcast-${Date.now()}`,
              });
              if (res.ok) {
                sent++;
              } else {
                failed++;
                if (res.expired) {
                  try {
                    const nextFl = { ...t.fl };
                    delete nextFl.web_push_sub;
                    await readerClient
                      .from("profiles")
                      .update({ focus_layout: nextFl })
                      .eq("id", t.userId);
                  } catch {}
                }
              }
            } catch {
              failed++;
            }
          }),
        );

        return jsonRes(200, { sent, failed, total: targets.length });
      },
    },
  },
});
