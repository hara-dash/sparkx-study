import { createFileRoute } from "@tanstack/react-router";
import { resolveSupabaseUrl, resolveSupabasePublishableKey } from "@/integrations/supabase/client";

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
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user?.id) return null;

    // Verify admin role
    const { data: isAdmin, error: roleErr } = await supabaseAdmin.rpc("has_role", {
      _user_id: data.user.id,
      _role: "admin",
    });

    if (roleErr || !isAdmin) return null;
    return data.user as { id: string; email?: string | null };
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

    // 2. Try admin_get_user_emails RPC if available
    try {
      const { data: rpcEmails, error: rpcErr } = await (supabaseAdmin.rpc as any)("admin_get_user_emails");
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

    // 3. Fallback: Query profiles table focus_layout for any recorded emails
    try {
      const { data: profiles, error: profErr } = await (supabaseAdmin as any)
        .from("profiles")
        .select("id, focus_layout");

      if (!profErr && Array.isArray(profiles)) {
        for (const p of profiles) {
          if (!p?.id || emailMap[p.id]) continue;
          const fl = p.focus_layout as Record<string, any> | null;
          const email = fl?.account_email || fl?.email || fl?._email;
          if (typeof email === "string" && email.includes("@")) {
            emailMap[p.id] = email;
          }
        }
      }
    } catch (e) {
      console.warn("[AdminUsers API] profiles scan fallback error:", e);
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
    const admin = await authenticateAdmin(request, supabaseAdmin);
    if (!admin) {
      return jsonResponse(403, { error: "Forbidden: Owner/Admin access required" });
    }

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      // If no JSON body, default to get users
      return handleGetUsers(request);
    }

    const action = body.action || "get_users";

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

      // Fetch target user's current profile using admin client (bypasses RLS)
      const { data: prof, error: fetchErr } = await supabaseAdmin
        .from("profiles")
        .select("id, focus_layout, premium_tier")
        .eq("id", targetUserId)
        .maybeSingle();

      if (fetchErr) {
        return jsonResponse(500, { error: `Failed to fetch profile: ${fetchErr.message}` });
      }

      const fl = (prof?.focus_layout && typeof prof.focus_layout === "object" ? prof.focus_layout : {}) as Record<string, any>;
      const nextFl = {
        ...fl,
        premium_tier: tier,
        premium_expires_at: expiresAt,
        vip_updated_at: new Date().toISOString(),
        vip_updated_by: admin.id,
      };

      // Try updating both columns and focus_layout
      const updatePayload: Record<string, any> = {
        focus_layout: nextFl,
        premium_tier: tier,
        premium_expires_at: expiresAt,
      };

      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update(updatePayload as any)
        .eq("id", targetUserId);

      if (updateErr) {
        // Fallback to updating focus_layout alone if columns are not present
        const { error: fallbackErr } = await supabaseAdmin
          .from("profiles")
          .update({ focus_layout: nextFl } as any)
          .eq("id", targetUserId);

        if (fallbackErr) {
          return jsonResponse(500, { error: `Failed to update VIP: ${fallbackErr.message}` });
        }
      }

      return jsonResponse(200, {
        success: true,
        message: tier === "free" ? "VIP revoked successfully" : `VIP granted (${tier})`,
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
