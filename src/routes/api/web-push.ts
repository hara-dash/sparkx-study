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

interface DeviceRecord {
  userId: string;
  displayName: string;
  deviceLabel: string;
  updatedAt?: string;
  sub: StoredPushSub;
  fl: Record<string, unknown>;
}

async function authenticateAdmin(request: Request) {
  const url = process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
  const anon = process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY;

  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!token || token.split(".").length !== 3) {
    return { errorRes: jsonRes(401, { error: "Unauthorized" }) };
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
    return { errorRes: jsonRes(401, { error: "Invalid session" }) };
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
    return { errorRes: jsonRes(403, { error: "Admin role required." }) };
  }

  // Prefer service-role client ONLY if a real service key is configured; otherwise use admin's JWT client
  let readerClient: any = supabase;
  const cfEnv = ((globalThis as any).__env__ || {}) as Record<string, string | undefined>;
  const hasServiceKey = Boolean(
    cfEnv["SUPABASE_SERVICE_ROLE_KEY"] || process.env["SUPABASE_SERVICE_ROLE_KEY"],
  );
  if (hasServiceKey) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      if (supabaseAdmin) readerClient = supabaseAdmin;
    } catch {}
  }

  return { supabase, readerClient, userId };
}

async function collectDevices(readerClient: any, targetUserId?: string): Promise<DeviceRecord[]> {
  let query = readerClient.from("profiles").select("id, display_name, focus_layout");
  if (targetUserId) {
    query = query.eq("id", targetUserId);
  }
  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);

  const devices: DeviceRecord[] = [];
  for (const r of rows ?? []) {
    const fl = r?.focus_layout;
    if (!fl || typeof fl !== "object") continue;
    const flObj = fl as Record<string, unknown>;
    const seenEndpoints = new Set<string>();

    const candidates: any[] = [];
    if (Array.isArray(flObj.web_push_subs)) {
      candidates.push(...flObj.web_push_subs);
    }
    if (flObj.web_push_sub && typeof flObj.web_push_sub === "object") {
      candidates.push(flObj.web_push_sub);
    }

    for (const c of candidates) {
      if (
        c?.endpoint &&
        c?.keys?.p256dh &&
        c?.keys?.auth &&
        !seenEndpoints.has(c.endpoint)
      ) {
        seenEndpoints.add(c.endpoint);
        devices.push({
          userId: r.id,
          displayName: r.display_name || "Student",
          deviceLabel: c.deviceLabel || "Browser",
          updatedAt: c.updated_at,
          sub: {
            endpoint: c.endpoint,
            keys: { p256dh: c.keys.p256dh, auth: c.keys.auth },
          },
          fl: flObj,
        });
      }
    }
  }
  return devices;
}

export const Route = createFileRoute("/api/web-push")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authenticateAdmin(request);
        if (auth.errorRes) return auth.errorRes;
        try {
          const devices = await collectDevices(auth.readerClient);
          const accountIds = new Set(devices.map((d) => d.userId));
          return jsonRes(200, {
            totalDevices: devices.length,
            totalAccounts: accountIds.size,
            devices: devices.map((d) => ({
              userId: d.userId,
              displayName: d.displayName,
              deviceLabel: d.deviceLabel,
              updatedAt: d.updatedAt,
            })),
          });
        } catch (e: any) {
          return jsonRes(500, { error: e?.message || "Failed to list push devices" });
        }
      },
      POST: async ({ request }) => {
        let payload: { action?: string; title?: string; body?: string; url?: string; targetUserId?: string };
        try {
          payload = (await request.json()) as any;
        } catch {
          return jsonRes(400, { error: "Invalid JSON body" });
        }

        // Allow any authenticated user to trigger a background Web Push for a 1-on-1 DM
        if (payload.action === "send_dm_push" && payload.targetUserId) {
          const url = process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
          const anon = process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY;
          const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
          if (!token || token.split(".").length !== 3) {
            return jsonRes(401, { error: "Unauthorized" });
          }

          const userClient = createClient<Database>(url, anon, {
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

          const { data: claims, error: claimsError } = await userClient.auth.getClaims(token);
          const senderId = claims?.claims?.sub;
          if (claimsError || !senderId) {
            return jsonRes(401, { error: "Invalid session" });
          }

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const reader = process.env["SUPABASE_SERVICE_ROLE_KEY"] ? supabaseAdmin : userClient;
          const allDevices = await collectDevices(reader);
          const targetDevices = allDevices.filter((d) => d.userId === payload.targetUserId);

          let sent = 0;
          for (const d of targetDevices) {
            try {
              const ok = await sendWebPush(d.sub, {
                title: (payload.title || "New Message").slice(0, 60),
                body: (payload.body || "Sent you a message").slice(0, 140),
                url: payload.url || "/feed?tab=dm",
                tag: `sparkx-dm-${senderId}`,
              });
              if (ok) sent++;
            } catch {}
          }
          return jsonRes(200, { ok: true, sent, total: targetDevices.length });
        }

        const auth = await authenticateAdmin(request);
        if (auth.errorRes) return auth.errorRes;

        const title = String(payload.title || "Study SparkX 🐾").trim().slice(0, 80);
        const bodyText = String(payload.body || "New update on Study SparkX!").trim().slice(0, 240);
        const targetUrl = String(payload.url || "/focus").trim().slice(0, 200);

        let devices: DeviceRecord[] = [];
        try {
          devices = await collectDevices(auth.readerClient, payload.targetUserId);
        } catch (e: any) {
          return jsonRes(500, { error: e?.message || "Failed to fetch devices" });
        }

        let sent = 0;
        let failed = 0;
        await Promise.all(
          devices.map(async (d) => {
            try {
              const res = await sendWebPush(d.sub, {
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
                    const nextFl = { ...d.fl };
                    if (Array.isArray(nextFl.web_push_subs)) {
                      nextFl.web_push_subs = (nextFl.web_push_subs as any[]).filter(
                        (s) => s?.endpoint !== d.sub.endpoint,
                      );
                    }
                    if ((nextFl.web_push_sub as any)?.endpoint === d.sub.endpoint) {
                      delete nextFl.web_push_sub;
                    }
                    await auth.readerClient
                      .from("profiles")
                      .update({ focus_layout: nextFl })
                      .eq("id", d.userId);
                  } catch {}
                }
              }
            } catch {
              failed++;
            }
          }),
        );

        return jsonRes(200, { sent, failed, total: devices.length });
      },
    },
  },
});
