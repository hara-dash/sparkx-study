import { createFileRoute } from "@tanstack/react-router";
import crypto from "crypto";

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });

export const Route = createFileRoute("/api/redeem-key")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
          },
        });
      },
      POST: async ({ request }) => {
        try {
          let body: { key?: string; userId?: string; user_id?: string } = {};
          try {
            body = await request.json();
          } catch {
            return jsonResponse(400, {
              success: false,
              error: "Invalid JSON request body",
            });
          }

          const rawKey = (body.key || "").trim().toUpperCase();
          if (!rawKey) {
            return jsonResponse(400, {
              success: false,
              error: "Please enter a valid serial activation key",
            });
          }

          // Authenticate user via session Bearer token if present
          const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
          let authenticatedUserId: string | null = null;

          if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
            const token = authHeader.replace(/^bearer\s+/i, "").trim();
            if (token) {
              try {
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
                const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
                if (!authErr && authData?.user?.id) {
                  authenticatedUserId = authData.user.id;
                }
              } catch (tokenErr) {
                console.warn("[RedeemKey] Token check notice:", tokenErr);
              }
            }
          }

          const effectiveUserId = authenticatedUserId || body.userId || body.user_id || null;
          if (!effectiveUserId) {
            return jsonResponse(401, {
              success: false,
              error: "User must be signed in to redeem an activation key",
            });
          }

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          // Compute key hash
          const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
          const keyPrefix = rawKey.slice(0, 9) + "…";

          // Query activation keys securely from app_config via admin client
          const { data: configRow, error: configErr } = await supabaseAdmin
            .from("app_config")
            .select("key, value")
            .eq("key", "system_activation_keys")
            .maybeSingle();

          if (configErr) {
            console.error("[RedeemKey] Failed to query activation keys:", configErr);
            return jsonResponse(500, {
              success: false,
              error: "Failed to query system activation keys",
            });
          }

          const keysList = (Array.isArray(configRow?.value) ? configRow.value : []) as any[];

          // Find matching key (by hash or raw key string match)
          const matchedIndex = keysList.findIndex(
            (k) =>
              (k.key_hash && k.key_hash.toLowerCase() === keyHash.toLowerCase()) ||
              (k.raw_key && k.raw_key.trim().toUpperCase() === rawKey) ||
              (k.key && k.key.trim().toUpperCase() === rawKey)
          );

          if (matchedIndex === -1) {
            return jsonResponse(404, {
              success: false,
              error: "Invalid activation key. Please check the characters and try again.",
            });
          }

          const keyRecord = keysList[matchedIndex];

          // Check if paused
          if (keyRecord.is_paused) {
            return jsonResponse(403, {
              success: false,
              error: "This activation key is currently paused by the system administrator.",
            });
          }

          const maxUses = typeof keyRecord.max_uses === "number" ? keyRecord.max_uses : 1;
          const curUses = typeof keyRecord.use_count === "number" ? keyRecord.use_count : (keyRecord.is_used ? 1 : 0);
          const usedByList = Array.isArray(keyRecord.used_by) ? keyRecord.used_by : [];

          // Check if user already used this specific key
          if (usedByList.includes(effectiveUserId)) {
            return jsonResponse(400, {
              success: false,
              error: "You have already redeemed this activation key on your account.",
            });
          }

          // Check if quota exceeded
          if (curUses >= maxUses) {
            return jsonResponse(410, {
              success: false,
              error: "This activation key has already reached its maximum redemption limit.",
            });
          }

          // Key is valid! Update key record
          const updatedKey = {
            ...keyRecord,
            use_count: curUses + 1,
            is_used: curUses + 1 >= maxUses,
            used_by: [...usedByList, effectiveUserId],
            used_at: new Date().toISOString(),
          };

          keysList[matchedIndex] = updatedKey;

          // Save keys back to app_config
          await supabaseAdmin.from("app_config").upsert({
            key: "system_activation_keys",
            value: keysList,
            updated_at: new Date().toISOString(),
          });

          // Calculate expiry
          const expiresDays = typeof keyRecord.expires_days === "number" ? keyRecord.expires_days : 365;
          const isLifetime = expiresDays >= 9999;
          const expiresAt = isLifetime
            ? new Date(Date.now() + 3650 * 86400000).toISOString()
            : new Date(Date.now() + expiresDays * 86400000).toISOString();

          // Upgrade user profile focus_layout
          const { data: userProf } = await supabaseAdmin
            .from("profiles")
            .select("focus_layout")
            .eq("id", effectiveUserId)
            .maybeSingle();

          const curLayout = ((userProf?.focus_layout as any) || {}) as Record<string, unknown>;
          const updatedLayout = {
            ...curLayout,
            premium_tier: "premium",
            premium_expires_at: expiresAt,
            vip_activated_at: new Date().toISOString(),
            vip_key_ref: keyPrefix,
          };

          await supabaseAdmin
            .from("profiles")
            .update({ focus_layout: updatedLayout })
            .eq("id", effectiveUserId);

          return jsonResponse(200, {
            success: true,
            message: "Activation key redeemed successfully! Welcome to Study Spark Pro.",
            tier: "premium",
            expiresAt,
            keyPrefix,
          });
        } catch (err) {
          console.error("[RedeemKey] Unexpected error:", err);
          return jsonResponse(500, {
            success: false,
            error: err instanceof Error ? err.message : "Internal server error",
          });
        }
      },
    },
  },
});
