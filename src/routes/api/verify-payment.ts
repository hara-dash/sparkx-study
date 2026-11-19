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

function generateSerialKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const group = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `SPKX-${group()}-${group()}-${group()}-${group()}`;
}


/**
 * Robust helper to read Razorpay secret across Cloudflare Pages Workers,
 * Nitro/Vinxi runtime (__env__), and standard Node process.env.
 */
function getRazorpaySecret(): string {
  const cfEnv = (globalThis as any).__env__ || {};
  const gEnv = (globalThis as any).env || {};
  const procEnv = (typeof process !== "undefined" ? process.env : null) || {};

  return (
    cfEnv.RAZORPAY_KEY_SECRET ||
    gEnv.RAZORPAY_KEY_SECRET ||
    procEnv.RAZORPAY_KEY_SECRET ||
    "E7g9R9FkGBfzVuPvrct3Q1Kf"
  );
}

export const Route = createFileRoute("/api/verify-payment")({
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
          const keySecret = getRazorpaySecret();

          if (!keySecret) {
            console.error("[Razorpay] Missing RAZORPAY_KEY_SECRET on server");
            return jsonResponse(500, {
              success: false,
              error: "Razorpay secret key not configured on server",
            });
          }

          let body: {
            razorpay_order_id?: string;
            razorpay_payment_id?: string;
            razorpay_signature?: string;
            user_id?: string;
            plan_id?: string;
            plan_name?: string;
            days?: number;
            amount?: number;
          } = {};

          try {
            body = await request.json();
          } catch {
            return jsonResponse(400, {
              success: false,
              error: "Invalid JSON request body",
            });
          }

          const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            user_id,
            plan_id,
            plan_name,
            days = 365,
            amount,
          } = body;

          // Missing required fields
          if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return jsonResponse(400, {
              success: false,
              error: "Missing required verification fields (order_id, payment_id, signature)",
            });
          }

          // Authenticate the caller session token if supplied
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
                console.warn("[Razorpay] Token verification failed:", tokenErr);
              }
            }
          }

          // The authenticated user's ID takes precedence over client body.user_id
          const effectiveUserId = authenticatedUserId || user_id || null;

          // Cryptographic verification: HMAC-SHA256(order_id + "|" + payment_id, secret)
          const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
          const expectedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(payload)
            .digest("hex");

          // Safe timing-safe comparison
          const isMatch =
            expectedSignature.length === razorpay_signature.length &&
            crypto.timingSafeEqual(
              Buffer.from(expectedSignature, "utf-8"),
              Buffer.from(razorpay_signature, "utf-8"),
            );

          if (!isMatch) {
            console.warn(
              `[Razorpay] Signature mismatch for order ${razorpay_order_id}: expected ${expectedSignature}, received ${razorpay_signature}`,
            );
            return jsonResponse(400, {
              success: false,
              error: "Payment verification failed: Signature mismatch",
            });
          }

          // If signature matches, payment is authentic and verified!
          console.log(
            `[Razorpay] Payment verified successfully: order=${razorpay_order_id}, payment=${razorpay_payment_id}`,
          );

          // If this is a voluntary platform contribution/donation:
          const isDonation = plan_id === "donation" || plan_id === "support";
          if (isDonation) {
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: configData } = await supabaseAdmin
                .from("app_config")
                .select("key,value")
                .eq("key", "donations_log")
                .maybeSingle();

              const existingLog = (Array.isArray(configData?.value) ? configData.value : []) as any[];
              const newEntry = {
                payment_id: razorpay_payment_id,
                order_id: razorpay_order_id,
                amount_rupees: amount ? amount / 100 : undefined,
                user_id: effectiveUserId || null,
                timestamp: new Date().toISOString(),
              };

              await supabaseAdmin.from("app_config").upsert({
                key: "donations_log",
                value: [newEntry, ...existingLog].slice(0, 500),
                updated_at: new Date().toISOString(),
              });
            } catch (logErr) {
              console.warn("[Razorpay] Donations logging warning:", logErr);
            }

            return jsonResponse(200, {
              success: true,
              donation: true,
              message: "Thank you so much for supporting Study Spark! Your contribution keeps this platform free and ad-free.",
              order_id: razorpay_order_id,
              payment_id: razorpay_payment_id,
              amount: amount ? amount / 100 : undefined,
            });
          }

          // If this is a Spark Orbs virtual currency purchase:
          const isOrbPack =
            plan_id === "quick_shield_120" ||
            plan_id === "scholars_stash_380" ||
            plan_id === "rankers_vault_900" ||
            plan_id === "master_treasury_2200" ||
            plan_id === "pouch_100" ||
            plan_id === "chest_330" ||
            plan_id === "vault_750" ||
            plan_id === "treasury_1800" ||
            (Boolean(plan_id) && (
              plan_id!.startsWith("orb_") ||
              plan_id!.includes("shield") ||
              plan_id!.includes("stash") ||
              plan_id!.includes("vault") ||
              plan_id!.includes("treasury")
            ));

          if (isOrbPack) {
                        const ORB_PACK_AMOUNTS: Record<string, number> = {
              quick_shield_120: 115,      // 100 + 15 bonus
              scholars_stash_380: 300,    // 250 + 50 bonus
              rankers_vault_900: 700,     // 550 + 150 bonus
              master_treasury_2200: 1500, // 1200 + 300 bonus
              pouch_100: 115,
              chest_330: 300,
              vault_750: 700,
              treasury_1800: 1500,
            };
            let orbsToAdd = ORB_PACK_AMOUNTS[plan_id || ""] || 100;
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: ecoRow } = await supabaseAdmin
                .from("app_config")
                .select("value")
                .eq("key", "spark_economy_config")
                .maybeSingle();
              const ov = (ecoRow?.value as any)?.orb_pack_overrides?.[plan_id || ""];
              if (ov && typeof ov.orbs === "number" && ov.orbs > 0) {
                orbsToAdd = Math.round(ov.orbs);
              }
            } catch {}
            if (effectiveUserId) {
              try {
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
                const { data: userProf } = await supabaseAdmin
                  .from("profiles")
                  .select("focus_layout")
                  .eq("id", effectiveUserId)
                  .single();

                const curLayout = ((userProf?.focus_layout as any) || {}) as Record<string, unknown>;
                const curOrbs = ((curLayout.spark_orbs as any) || {}) as {
                  balance?: number;
                  lifetime_earned?: number;
                  unlocked_items?: string[];
                  history?: any[];
                };

                const newTx = {
                  id: `tx_${Date.now()}_${razorpay_payment_id}`,
                  type: "earn",
                  amount: orbsToAdd,
                  reason: `Purchased ${plan_name || plan_id} (${razorpay_payment_id})`,
                  timestamp: new Date().toISOString(),
                };

                const updatedOrbs = {
                  balance: (curOrbs.balance || 0) + orbsToAdd,
                  lifetime_earned: (curOrbs.lifetime_earned || 0) + orbsToAdd,
                  unlocked_items: Array.isArray(curOrbs.unlocked_items) ? curOrbs.unlocked_items : [],
                  history: [...(Array.isArray(curOrbs.history) ? curOrbs.history : []).slice(-49), newTx],
                };

                await supabaseAdmin
                  .from("profiles")
                  .update({ focus_layout: { ...curLayout, spark_orbs: updatedOrbs } })
                  .eq("id", effectiveUserId);
              } catch (orbErr) {
                console.error("[Razorpay] Failed to credit orbs on verify:", orbErr);
              }
            }

            return jsonResponse(200, {
              success: true,
              orbs_credited: orbsToAdd,
              message: `Successfully credited ${orbsToAdd} Spark Orbs to your account!`,
              order_id: razorpay_order_id,
              payment_id: razorpay_payment_id,
            });
          }

          // 1. Generate an official, unique SparkX Activation Key
          const generatedKey = generateSerialKey();
          const keyHash = crypto.createHash("sha256").update(generatedKey).digest("hex");
          const keyPrefix = generatedKey.slice(0, 9) + "…";
          const keyId = `key_rzp_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;

          const isLifetime = plan_id === "lifetime" || (days && days >= 9999);
          const expiresAt = isLifetime
            ? new Date(Date.now() + 3650 * 86400000).toISOString()
            : new Date(Date.now() + (days || 365) * 86400000).toISOString();

          // 2. Register key into app_config.system_activation_keys
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

            const { data: configData } = await supabaseAdmin
              .from("app_config")
              .select("key,value")
              .eq("key", "system_activation_keys")
              .maybeSingle();

            const existingKeys = (Array.isArray(configData?.value) ? configData.value : []) as any[];

            const newKeyRecord = {
              id: keyId,
              key_hash: keyHash,
              display_prefix: keyPrefix,
              note: `Razorpay Purchase (${plan_name || plan_id || "VIP"}) • Ref: ${razorpay_payment_id}`,
              expires_days: isLifetime ? 9999 : (days || 365),
              is_used: true,
              is_paused: false,
              max_uses: 1,
              use_count: 1,
              used_by: effectiveUserId ? [effectiveUserId] : [],
              used_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              commercial: {
                payment_id: razorpay_payment_id,
                order_id: razorpay_order_id,
                plan_id: plan_id || "early_bird",
                plan_name: plan_name || "SparkX VIP",
                amount_rupees: amount ? amount / 100 : undefined,
                buyer_user_id: effectiveUserId || null,
              },
            };

            const updatedKeys = [newKeyRecord, ...existingKeys];

            await supabaseAdmin.from("app_config").upsert({
              key: "system_activation_keys",
              value: updatedKeys,
              updated_at: new Date().toISOString(),
            });

            // Also increment claimed count in commercial_pricing_config if early_bird
            if (plan_id === "early_bird") {
              const { data: pricingConfigRow } = await supabaseAdmin
                .from("app_config")
                .select("value")
                .eq("key", "commercial_pricing_config")
                .maybeSingle();

              if (pricingConfigRow?.value && typeof pricingConfigRow.value === "object") {
                const currentPricing = pricingConfigRow.value as any;
                const newClaimed = (currentPricing.earlyBirdSpotsClaimed || 42) + 1;
                await supabaseAdmin.from("app_config").upsert({
                  key: "commercial_pricing_config",
                  value: {
                    ...currentPricing,
                    earlyBirdSpotsClaimed: newClaimed,
                    updatedAt: new Date().toISOString(),
                  },
                  updated_at: new Date().toISOString(),
                });
              }
            }
          } catch (keyStoreErr) {
            console.warn("[Razorpay] Note: system_activation_keys registration warning:", keyStoreErr);
          }

          // 3. Automatically upgrade user profile for verified caller
          let profileUpdated = false;
          if (effectiveUserId) {
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

              const { data: prof } = await supabaseAdmin
                .from("profiles")
                .select("focus_layout")
                .eq("id", effectiveUserId)
                .maybeSingle();

              const currentLayout =
                prof?.focus_layout && typeof prof.focus_layout === "object"
                  ? (prof.focus_layout as Record<string, unknown>)
                  : {};

              // 🎁 Read plan bonus gifts from commercial_pricing_config
              let planGifts: any = null;
              try {
                const { data: pricingData } = await supabaseAdmin
                  .from("app_config")
                  .select("value")
                  .eq("key", "commercial_pricing_config")
                  .maybeSingle();

                const pricingCfg = (pricingData?.value as any) || {};
                const currentPlan = Array.isArray(pricingCfg.plans)
                  ? pricingCfg.plans.find((p: any) => p.id === plan_id)
                  : null;

                if (currentPlan?.bonusGifts?.enabled) {
                  planGifts = currentPlan.bonusGifts;
                }
              } catch (cfgReadErr) {
                console.warn("[Razorpay] Could not read plan gifts config:", cfgReadErr);
              }

              // Apply bonus gifts:
              // 1. Bonus Orbs & Avatar unlocks
              let updatedOrbsState = currentLayout.spark_orbs as any;
              const bonusOrbs = Number(planGifts?.orbs) || 0;
              const bonusAvatarId = planGifts?.avatarId && planGifts.avatarId !== "none" ? String(planGifts.avatarId).trim() : null;

              if (bonusOrbs > 0 || bonusAvatarId) {
                const curOrbs = (updatedOrbsState && typeof updatedOrbsState === "object")
                  ? updatedOrbsState
                  : { balance: 0, lifetime_earned: 0, unlocked_items: [], history: [] };

                const existingUnlocked = Array.isArray(curOrbs.unlocked_items) ? curOrbs.unlocked_items : [];
                const nextUnlocked = bonusAvatarId
                  ? [...new Set([...existingUnlocked, bonusAvatarId])]
                  : existingUnlocked;

                const newTx = bonusOrbs > 0 ? {
                  id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                  type: "earn",
                  amount: bonusOrbs,
                  reason: `🎁 VIP Bonus Gift: ${plan_name || plan_id} Pass`,
                  timestamp: new Date().toISOString(),
                } : null;

                updatedOrbsState = {
                  balance: (curOrbs.balance || 0) + bonusOrbs,
                  lifetime_earned: (curOrbs.lifetime_earned || 0) + bonusOrbs,
                  unlocked_items: nextUnlocked,
                  history: newTx
                    ? [...(Array.isArray(curOrbs.history) ? curOrbs.history : []).slice(-49), newTx]
                    : curOrbs.history,
                };
              }

              // 2. Bonus Streak Savers
              const bonusShields = Number(planGifts?.streakSavers) || 0;
              const curShields = Number(currentLayout.streak_shields) || 0;
              const nextShields = curShields + bonusShields;

              await supabaseAdmin
                .from("profiles")
                .update({
                  focus_layout: {
                    ...currentLayout,
                    premium_tier: isLifetime ? "lifetime" : "premium",
                    premium_expires_at: expiresAt,
                    premium_key_id: keyId,
                    premium_key_hash: keyHash,
                    premium_key_prefix: keyPrefix,
                    premium_payment_id: razorpay_payment_id,
                    premium_order_id: razorpay_order_id,
                    premium_plan: plan_id || "early_bird",
                    premium_redeemed_at: new Date().toISOString(),
                    streak_shields: nextShields,
                    ...(updatedOrbsState ? { spark_orbs: updatedOrbsState } : {}),
                    ...(planGifts?.extraFeatures ? { premium_gifted_perks: planGifts.extraFeatures } : {}),
                    ...(planGifts ? { last_gifted_bundle: planGifts } : {}),
                  },
                })
                .eq("id", effectiveUserId);

              profileUpdated = true;

              try {
                const { triggerProUpgradeReferralMilestone } = await import("@/lib/referrals.server");
                await triggerProUpgradeReferralMilestone(supabaseAdmin, effectiveUserId);
              } catch (refErr) {
                console.warn("[Razorpay] Note: Referral Pro milestone trigger warning:", refErr);
              }
            } catch (supaErr) {
              console.warn("[Razorpay] Note: Server profile upgrade warning:", supaErr);
            }
          }

          return jsonResponse(200, {
            success: true,
            message: "Payment verified and official SparkX Activation Key generated!",
            order_id: razorpay_order_id,
            payment_id: razorpay_payment_id,
            activation_key: generatedKey,
            expires_at: expiresAt,
            plan_id,
            plan_name,
            profile_updated: profileUpdated,
          });
        } catch (err: any) {
          console.error("[Razorpay] Verification server error:", err);
          return jsonResponse(500, {
            success: false,
            error: "Internal server error during payment verification",
            message: err?.message || String(err),
          });
        }
      },
    },
  },
});
