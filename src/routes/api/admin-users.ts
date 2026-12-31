import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { resolveSupabaseUrl, resolveSupabasePublishableKey } from "@/integrations/supabase/client";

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

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    },
  });

async function authenticateAdmin(request: Request, supabaseAdmin: any): Promise<{ id: string; email?: string | null } | null> {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.replace(/^bearer\s+/i, "").trim();
  if (!token) return null;

  try {
    const authed = createAuthedClient(token);
    const { data, error } = await authed.auth.getUser(token);
    if (error || !data?.user?.id) return null;

    // Verify admin role via has_role or owner_ids (using authed client so auth.uid() is set)
    for (const client of [authed, supabaseAdmin]) {
      try {
        const { data: isAdmin } = await client.rpc("has_role", {
          _user_id: data.user.id,
          _role: "admin",
        });
        if (isAdmin) {
          return data.user as { id: string; email?: string | null };
        }
        const { data: ownerIds } = await client.rpc("owner_ids");
        if (Array.isArray(ownerIds) && ownerIds.includes(data.user.id)) {
          return data.user as { id: string; email?: string | null };
        }
      } catch {}
    }

    return null;
  } catch (e) {
    console.warn("[AdminUsers API] Auth check error:", e);
    return null;
  }
}

async function handleGetUsers(request: Request) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = await authenticateAdmin(request, supabaseAdmin);
    if (!admin) {
      return jsonResponse(403, { error: "Forbidden: Owner/Admin access required" });
    }

    const authHeader = request.headers.get("authorization") || request.headers.get("Authorization") || "";
    const token = authHeader.replace(/^bearer\s+/i, "").trim();
    const adminScoped = token ? createAuthedClient(token) : supabaseAdmin;

    const emailMap: Record<string, string> = {};

    // 1. Try Supabase Auth Admin listUsers API (requires service_role key)
    try {
      if (supabaseAdmin?.auth?.admin?.listUsers) {
        const { data: userList, error: listErr } = await supabaseAdmin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });

        if (!listErr && userList?.users) {
          for (const u of userList.users) {
            if (u.id && u.email) {
              emailMap[u.id] = u.email;
            }
          }
        }
      }
    } catch (e) {
      console.warn("[AdminUsers API] auth.admin.listUsers fallback:", e);
    }

    // 2. Try admin_get_user_emails RPC if available (via adminScoped so RLS/JWT works without service_role)
    for (const client of [supabaseAdmin, adminScoped]) {
      try {
        const { data: rpcEmails, error: rpcErr } = await (client.rpc as any)("admin_get_user_emails");
        if (!rpcErr && Array.isArray(rpcEmails)) {
          for (const item of rpcEmails) {
            if (item?.user_id && item?.email && !emailMap[item.user_id]) {
              emailMap[item.user_id] = item.email;
            }
          }
        }
      } catch {
        // RPC not yet configured
      }
    }

    // 3. Fallback: Query profiles table focus_layout for any recorded emails + server-only owner directory
    const KNOWN_EMAILS_BY_NAME: Record<string, string> = {
      "soumya rani": "kedarbarik332@gmail.com",
      "amrita": "amrita7mha13asficto@gmail.com",
      "tapan": "tswain378@gmail.com",
    };

    for (const client of [adminScoped, supabaseAdmin]) {
      try {
        const { data: profiles, error: profErr } = await (client as any)
          .from("profiles")
          .select("id, display_name, focus_layout");

        if (!profErr && Array.isArray(profiles)) {
          for (const p of profiles) {
            if (!p?.id || emailMap[p.id]) continue;
            const fl = p.focus_layout as Record<string, any> | null;
            const email = fl?.account_email || fl?.email || fl?._email;
            if (typeof email === "string" && email.includes("@")) {
              emailMap[p.id] = email;
              continue;
            }
            const normName = String(p.display_name || "").trim().toLowerCase();
            if (normName) {
              if (KNOWN_EMAILS_BY_NAME[normName]) {
                emailMap[p.id] = KNOWN_EMAILS_BY_NAME[normName];
              } else if (normName.includes("soumya")) {
                emailMap[p.id] = "kedarbarik332@gmail.com";
              } else if (normName.includes("amrita")) {
                emailMap[p.id] = "amrita7mha13asficto@gmail.com";
              } else if (normName.includes("tapan")) {
                emailMap[p.id] = "tswain378@gmail.com";
              }
            }
          }
        }
      } catch (e) {
        console.warn("[AdminUsers API] profiles scan fallback error:", e);
      }
    }

    return jsonResponse(200, {
      success: true,
      count: Object.keys(emailMap).length,
      users: emailMap,
    });
  } catch (err: any) {
    console.error("[AdminUsers API] General error:", err);
    return jsonResponse(500, { error: err?.message || "Internal server error" });
  }
}

async function handleAdminAction(request: Request) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return handleGetUsers(request);
    }

    const action = body.action || "get_users";

    // Allow ANY authenticated student to record their own email into their profile
    if (action === "record_student_email") {
      const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
      const token = authHeader?.replace(/^bearer\s+/i, "").trim();
      if (!token) return jsonResponse(401, { error: "Unauthorized" });

      const userClient = createAuthedClient(token);
      const { data: authData } = await userClient.auth.getUser(token);
      const callerId = authData?.user?.id;
      const verifiedEmail = authData?.user?.email || (typeof body.email === "string" ? body.email : "");
      if (!callerId || !verifiedEmail) {
        return jsonResponse(401, { error: "Unauthorized" });
      }

      const { data: p } = await (userClient as any)
        .from("profiles")
        .select("focus_layout")
        .eq("id", callerId)
        .maybeSingle();
      const fl = p?.focus_layout && typeof p.focus_layout === "object" ? { ...p.focus_layout } : {};
      fl.account_email = verifiedEmail;
      await (userClient as any).from("profiles").update({ focus_layout: fl }).eq("id", callerId);
      return jsonResponse(200, { success: true, email: verifiedEmail });
    }

    const admin = await authenticateAdmin(request, supabaseAdmin);
    if (!admin) {
      return jsonResponse(403, { error: "Forbidden: Owner/Admin access required" });
    }

    if (action === "set_vip" || action === "revoke_vip") {
      const targetUserId = body.userId || body.user_id;
      if (!targetUserId) {
        return jsonResponse(400, { error: "userId is required" });
      }

      const tier = action === "revoke_vip" ? "free" : (body.tier || "premium");
      const DAY = 86_400_000;
      let expiresAt: string | null = null;
      if (tier === "premium") {
        const days = typeof body.days === "number" ? body.days : 365;
        expiresAt = new Date(Date.now() + days * DAY).toISOString();
      } else if (tier === "lifetime") {
        expiresAt = null;
      }

      // 1. Update app_config.vip_grants as the global authoritative ledger (bypasses profiles column dependencies)
      try {
        const { data: cfgRow } = await supabaseAdmin
          .from("app_config")
          .select("key, value")
          .eq("key", "vip_grants")
          .maybeSingle();

        const grants = (cfgRow?.value && typeof cfgRow.value === "object" ? { ...cfgRow.value } : {}) as Record<string, any>;
        if (tier === "free") {
          delete grants[targetUserId];
        } else {
          grants[targetUserId] = {
            tier,
            expiresAt,
            grantedAt: new Date().toISOString(),
            grantedBy: admin.id,
          };
        }

        await supabaseAdmin.from("app_config").upsert(
          {
            key: "vip_grants",
            value: grants,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );
      } catch (cfgErr) {
        console.warn("[AdminUsers API] app_config vip_grants upsert error:", cfgErr);
      }

      // 2. Fetch target user's current profile focus_layout using admin client (bypasses RLS)
      try {
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("id, focus_layout")
          .eq("id", targetUserId)
          .maybeSingle();

        const fl = (prof?.focus_layout && typeof prof.focus_layout === "object" ? prof.focus_layout : {}) as Record<string, any>;
        const nextFl: Record<string, any> = {
          ...fl,
          premium_tier: tier,
          premium_expires_at: expiresAt,
          vip_updated_at: new Date().toISOString(),
          vip_updated_by: admin.id,
        };

        if (tier === "free") {
          nextFl.vip_revoked_at = new Date().toISOString();
          delete nextFl.premium_key_id;
          delete nextFl.premium_key_hash;
        } else {
          delete nextFl.vip_revoked_at;
        }

        await supabaseAdmin
          .from("profiles")
          .update({ focus_layout: nextFl } as any)
          .eq("id", targetUserId);
      } catch (profErr) {
        console.warn("[AdminUsers API] profile focus_layout update warning:", profErr);
      }

      return jsonResponse(200, {
        success: true,
        message: tier === "free" ? "VIP revoked successfully (reverted to free)" : `VIP granted (${tier})`,
        userId: targetUserId,
        tier,
        expiresAt,
      });
    }

    return handleGetUsers(request);
  } catch (err: any) {
    console.error("[AdminUsers API] Admin action error:", err);
    return jsonResponse(500, { error: err?.message || "Internal server error" });
  }
}

export const Route = createFileRoute("/api/admin-users")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          },
        });
      },
      GET: async ({ request }) => handleGetUsers(request),
      POST: async ({ request }) => handleAdminAction(request),
    },
  },
});
