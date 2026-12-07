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

          // Normalize formatted key (SPKX-XXXX-XXXX-XXXX-XXXX)
          const cleanKeyChars = rawKey.replace(/[^A-Z0-9]/g, "");
          let keyRest = cleanKeyChars.startsWith("SPKX") ? cleanKeyChars.slice(4) : cleanKeyChars;
          keyRest = keyRest.slice(0, 16);
          const canonicalFormattedKey =
            keyRest.length === 16
              ? `SPKX-${keyRest.slice(0, 4)}-${keyRest.slice(4, 8)}-${keyRest.slice(8, 12)}-${keyRest.slice(12, 16)}`
              : rawKey;

          // Compute key hashes across canonical and raw formats
          const hashCanonical = crypto.createHash("sha256").update(canonicalFormattedKey).digest("hex");
          const hashRaw = crypto.createHash("sha256").update(rawKey).digest("hex");
          const hashClean = crypto.createHash("sha256").update(cleanKeyChars).digest("hex");
          const keyHash = hashCanonical;
          const acceptedHashes = new Set([
            hashCanonical.toLowerCase(),
            hashRaw.toLowerCase(),
            hashClean.toLowerCase(),
          ]);
          const keyPrefix = canonicalFormattedKey.slice(0, 9) + "…";

          // Authenticate user via session Bearer token if present
          const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
          let authenticatedUserId: string | null = null;

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
            const token = authHeader.replace(/^bearer\s+/i, "").trim();
            if (token) {
              try {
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
          let matchedIndex = keysList.findIndex(
            (k) =>
              (k.key_hash && acceptedHashes.has(k.key_hash.toLowerCase())) ||
              (k.raw_key && (k.raw_key.trim().toUpperCase() === canonicalFormattedKey || k.raw_key.trim().toUpperCase() === rawKey)) ||
              (k.key && (k.key.trim().toUpperCase() === canonicalFormattedKey || k.key.trim().toUpperCase() === rawKey))
          );

          // If not in app_config list, check activation_keys table fallback
          if (matchedIndex === -1) {
            try {
              const { data: dbKey } = await (supabaseAdmin as any)
                .from("activation_keys")
                .select("*")
                .eq("key_hash", keyHash)
                .maybeSingle();

              if (dbKey) {
                if (dbKey.is_used) {
                  return jsonResponse(410, {
                    success: false,
                    error: "This activation key has already been used.",
                  });
                }

                const expiresDays = dbKey.expires_days || 365;
                const isLifetime = expiresDays >= 9999;
                const expiresAt = isLifetime
                  ? new Date(Date.now() + 3650 * 86400000).toISOString()
                  : new Date(Date.now() + expiresDays * 86400000).toISOString();

                await (supabaseAdmin as any)
                  .from("activation_keys")
                  .update({
                    is_used: true,
                    used_by_user_id: effectiveUserId,
                    used_at: new Date().toISOString(),
                  })
                  .eq("id", dbKey.id);

                const { data: userProf } = await supabaseAdmin
                  .from("profiles")
                  .select("focus_layout")
                  .eq("id", effectiveUserId)
                  .maybeSingle();

                const curLayout = ((userProf?.focus_layout as any) || {}) as Record<string, unknown>;
                const updatedLayout = {
                  ...curLayout,
                  premium_tier: isLifetime ? "lifetime" : "premium",
                  premium_expires_at: expiresAt,
                  premium_key_id: dbKey.id,
                  premium_key_hash: keyHash,
                  vip_activated_at: new Date().toISOString(),
                  vip_key_ref: keyPrefix,
                };

                // Update profile focus_layout (safely without touching non-existent SQL columns)
                try {
                  await supabaseAdmin
                    .from("profiles")
                    .update({ focus_layout: updatedLayout } as any)
                    .eq("id", effectiveUserId);
                } catch (profErr) {
                  console.warn("[RedeemKey] profile focus_layout update warning:", profErr);
                }

                // Also record in app_config.vip_grants as the global authoritative ledger
                try {
                  const { data: cfgRow } = await supabaseAdmin
                    .from("app_config")
                    .select("key, value")
                    .eq("key", "vip_grants")
                    .maybeSingle();

                  const grants = (cfgRow?.value && typeof cfgRow.value === "object" ? { ...cfgRow.value } : {}) as Record<string, any>;
                  grants[effectiveUserId] = {
                    tier: isLifetime ? "lifetime" : "premium",
                    expiresAt,
                    grantedAt: new Date().toISOString(),
                    source: "activation_key",
                    keyPrefix,
                  };

                  await supabaseAdmin.from("app_config").upsert(
                    {
                      key: "vip_grants",
                      value: grants,
                      updated_at: new Date().toISOString(),
                    },
                    { onConflict: "key" }
                  );
                } catch (cfgErr) {
                  console.warn("[RedeemKey] app_config vip_grants upsert error:", cfgErr);
                }

                return jsonResponse(200, {
                  success: true,
                  message: "Activation key redeemed successfully! Welcome to Study Spark Pro.",
                  tier: isLifetime ? "lifetime" : "premium",
                  expiresAt,
                  keyId: dbKey.id,
                  keyHash: dbKey.key_hash || hashCanonical,
                  keyPrefix,
                  formattedKey: canonicalFormattedKey,
                });
              }
            } catch (dbErr) {
              console.warn("[RedeemKey] activation_keys table check warning:", dbErr);
            }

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

          // Upgrade user profile focus_layout AND direct columns
          const { data: userProf } = await supabaseAdmin
            .from("profiles")
            .select("focus_layout")
            .eq("id", effectiveUserId)
            .maybeSingle();

          const curLayout = ((userProf?.focus_layout as any) || {}) as Record<string, unknown>;
          const updatedLayout = {
            ...curLayout,
            premium_tier: isLifetime ? "lifetime" : "premium",
            premium_expires_at: expiresAt,
            premium_key_id: keyRecord.id,
            premium_key_hash: keyHash,
            vip_activated_at: new Date().toISOString(),
            vip_key_ref: keyPrefix,
          };

          // Update profile focus_layout (safely without touching non-existent SQL columns)
          try {
            await supabaseAdmin
              .from("profiles")
              .update({ focus_layout: updatedLayout } as any)
              .eq("id", effectiveUserId);
          } catch (profErr) {
            console.warn("[RedeemKey] profile focus_layout update warning:", profErr);
          }

          // Also record in app_config.vip_grants as the global authoritative ledger
          try {
            const { data: cfgRow } = await supabaseAdmin
              .from("app_config")
              .select("key, value")
              .eq("key", "vip_grants")
              .maybeSingle();

            const grants = (cfgRow?.value && typeof cfgRow.value === "object" ? { ...cfgRow.value } : {}) as Record<string, any>;
            grants[effectiveUserId] = {
              tier: isLifetime ? "lifetime" : "premium",
              expiresAt,
              grantedAt: new Date().toISOString(),
              source: "activation_key",
              keyPrefix,
            };

            await supabaseAdmin.from("app_config").upsert(
              {
                key: "vip_grants",
                value: grants,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "key" }
            );
          } catch (cfgErr) {
            console.warn("[RedeemKey] app_config vip_grants upsert error:", cfgErr);
          }

          return jsonResponse(200, {
            success: true,
            message: "Activation key redeemed successfully! Welcome to Study Spark Pro.",
            tier: isLifetime ? "lifetime" : "premium",
            expiresAt,
            keyId: keyRecord.id,
            keyHash: keyRecord.key_hash || hashCanonical,
            keyPrefix,
            formattedKey: canonicalFormattedKey,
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
