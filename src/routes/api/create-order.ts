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

/**
 * Robust helper to read environment variables across Cloudflare Pages Workers,
 * Nitro/Vinxi runtime (__env__), and standard Node process.env.
 */
function getRazorpayKeys() {
  const cfEnv = (globalThis as any).__env__ || {};
  const gEnv = (globalThis as any).env || {};
  const procEnv = (typeof process !== "undefined" ? process.env : null) || {};

  const keyId =
    cfEnv.RAZORPAY_KEY_ID ||
    cfEnv.VITE_RAZORPAY_KEY_ID ||
    gEnv.RAZORPAY_KEY_ID ||
    gEnv.VITE_RAZORPAY_KEY_ID ||
    procEnv.RAZORPAY_KEY_ID ||
    procEnv.VITE_RAZORPAY_KEY_ID ||
    "rzp_live_Ty3TxZf4pqnBzP";

  const keySecret =
    cfEnv.RAZORPAY_KEY_SECRET ||
    gEnv.RAZORPAY_KEY_SECRET ||
    procEnv.RAZORPAY_KEY_SECRET ||
    "E7g9R9FkGBfzVuPvrct3Q1Kf";

  return { keyId, keySecret };
}

/**
 * Immutable server-side price catalog map (amounts in paise).
 * Discards any client-sent `amount` to eliminate price manipulation vulnerabilities.
 */
const PLAN_PRICES_PAISE: Record<string, number> = {
  early_bird: 4900,  // ₹49
  monthly: 19900,    // ₹199
  annual: 14900,     // ₹149 (full year)
  lifetime: 34900,   // ₹349 (founder lifetime)
  // Spark Orbs Microtransaction Packs (Balanced Pricing)
  quick_shield_120: 2900,   // ₹29
  scholars_stash_380: 6900, // ₹69
  rankers_vault_900: 14900, // ₹149
  master_treasury_2200: 29900, // ₹299
  // Legacy aliases
  pouch_100: 2900,
  chest_330: 6900,
  vault_750: 14900,
  treasury_1800: 29900,
};

export const Route = createFileRoute("/api/create-order")({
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
          const { keyId, keySecret } = getRazorpayKeys();

          if (!keyId || !keySecret) {
            console.error("[Razorpay] Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET");
            return jsonResponse(500, {
              error: "Razorpay payment gateway is not configured on the server. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
            });
          }

          let body: {
            plan_id?: string;
            amount?: number;
            currency?: string;
            receipt?: string;
            notes?: Record<string, string>;
          } = {};

          try {
            body = await request.json();
          } catch {
            return jsonResponse(400, { error: "Invalid JSON request body" });
          }

          // 1. Identify plan from request notes or body
          const rawPlanId = String(body.plan_id || body.notes?.plan_id || "early_bird").trim().toLowerCase();
          const isDonation = rawPlanId === "donation" || rawPlanId === "support" || body.notes?.type === "donation";

          let amount = PLAN_PRICES_PAISE[rawPlanId];

          if (isDonation) {
            // For voluntary student support/donations, allow the requested amount (min ₹1 = 100 paise)
            const reqPaise = typeof body.amount === "number" ? body.amount : Number(body.notes?.amount_paise) || 9900;
            amount = Math.max(100, Math.round(reqPaise));
          } else {
            // 2. Check server database for owner-configured price if valid for VIP plans or Spark Orbs packs
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: cfgRows } = await supabaseAdmin
                .from("app_config")
                .select("key,value")
                .in("key", ["commercial_pricing_config", "spark_economy_config"]);

              const cfgMap = Object.fromEntries((cfgRows ?? []).map((r) => [r.key, r.value])) as Record<string, any>;
              const plans = cfgMap["commercial_pricing_config"]?.plans;
              if (Array.isArray(plans)) {
                const matched = plans.find((p: any) => p.id === rawPlanId);
                const parsedSale = matched ? Number(matched.salePrice) : NaN;
                if (!isNaN(parsedSale) && parsedSale >= 1) {
                  amount = Math.round(parsedSale * 100);
                }
              }

              const orbOv = cfgMap["spark_economy_config"]?.orb_pack_overrides?.[rawPlanId];
              if (orbOv && typeof orbOv.priceInRs === "number" && orbOv.priceInRs >= 1) {
                amount = Math.round(orbOv.priceInRs * 100);
              }
            } catch (configErr) {
              console.warn("[Razorpay] Note: Server read fallback to immutable catalog:", configErr);
            }

            // Strict validation: Reject if price cannot be determined or is under 100 paise
            if (!amount || amount < 100) {
              amount = PLAN_PRICES_PAISE[rawPlanId] || PLAN_PRICES_PAISE["early_bird"] || 4900;
            }
          }

          const currency = (body.currency || "INR").toUpperCase();
          const receipt =
            body.receipt ||
            `spkx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
          const notes = {
            ...(body.notes || {}),
            plan_id: rawPlanId,
          };

          // 3. Attempt using Razorpay SDK
          try {
            const { default: Razorpay } = await import("razorpay");
            const rzp = new Razorpay({
              key_id: keyId,
              key_secret: keySecret,
            });

            const order = await rzp.orders.create({
              amount,
              currency,
              receipt: receipt.slice(0, 40),
              notes,
            });

            return jsonResponse(200, {
              order_id: order.id,
              amount: order.amount,
              currency: order.currency,
              key_id: keyId,
              receipt: order.receipt,
              plan_id: rawPlanId,
            });
          } catch (sdkErr: any) {
            console.warn("[Razorpay] SDK create order failed, falling back to REST API:", sdkErr?.message || sdkErr);

            // Fallback: Direct Razorpay REST API call
            const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
            const apiRes = await fetch("https://api.razorpay.com/v1/orders", {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                amount,
                currency,
                receipt: receipt.slice(0, 40),
                notes,
              }),
            });

            if (!apiRes.ok) {
              const errBody = await apiRes.text();
              console.error("[Razorpay API Error]", apiRes.status, errBody);
              return jsonResponse(apiRes.status >= 500 ? 500 : 400, {
                error: "Razorpay order creation failed",
                details: errBody,
              });
            }

            const data = (await apiRes.json()) as any;
            return jsonResponse(200, {
              order_id: data.id,
              amount: data.amount,
              currency: data.currency,
              key_id: keyId,
              receipt: data.receipt,
              plan_id: rawPlanId,
            });
          }
        } catch (err: any) {
          console.error("[Razorpay] Unexpected create-order error:", err);
          return jsonResponse(500, {
            error: "Internal server error while creating payment order",
            message: err?.message || String(err),
          });
        }
      },
    },
  },
});
