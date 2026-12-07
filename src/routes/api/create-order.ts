import { createFileRoute } from "@tanstack/react-router";
import crypto from "crypto";
import { resolveSupabaseUrl, resolveSupabasePublishableKey } from "@/integrations/supabase/client";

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
 * Robust helper to read Razorpay credentials across Cloudflare Pages Workers,
 * Nitro/Vinxi runtime (__env__), and standard Node process.env.
 */
function getRazorpayKeys() {
  const cfEnv = ((globalThis as any).__env__ || {}) as Record<string, string | undefined>;
  const gEnv = ((globalThis as any).env || {}) as Record<string, string | undefined>;
  const procEnv = (typeof process !== "undefined" ? process.env : null) || {};

  const keyId =
    cfEnv["RAZORPAY_KEY_ID"] ||
    cfEnv["VITE_RAZORPAY_KEY_ID"] ||
    gEnv["RAZORPAY_KEY_ID"] ||
    gEnv["VITE_RAZORPAY_KEY_ID"] ||
    procEnv["RAZORPAY_KEY_ID"] ||
    procEnv["VITE_RAZORPAY_KEY_ID"] ||
    "rzp_live_Ty3TxZf4pqnBzP";

  const keySecret =
    cfEnv["RAZORPAY_KEY_SECRET"] ||
    gEnv["RAZORPAY_KEY_SECRET"] ||
    procEnv["RAZORPAY_KEY_SECRET"] ||
    "E7g9R9FkGBfzVuPvrct3Q1Kf";

  return { keyId, keySecret };
}

/**
 * Baseline catalog fallback (amounts in paise).
 */
const PLAN_PRICES_PAISE: Record<string, number> = {
  early_bird: 3900,  // ₹39 (live owner default)
  annual: 9900,      // ₹99 (live owner default)
  lifetime: 34900,   // ₹349 (founder lifetime)
  monthly: 9900,     // ₹99
  // Spark Orbs Microtransaction Packs
  quick_shield_120: 2000,
  scholars_stash_380: 5900,
  rankers_vault_900: 11900,
  master_treasury_2200: 24900,
  pouch_100: 2000,      // ₹20 (1 Streak Saver value)
  chest_330: 5900,      // ₹59
  vault_750: 11900,     // ₹119
  treasury_1800: 24900, // ₹249
};

/**
 * Resolves the live price for a plan directly from database app_config,
 * ensuring owner price updates in Owner Studio instantly reflect on Razorpay.
 */
async function resolveLivePlanPricePaise(rawPlanId: string, requestedAmount?: number): Promise<number> {
  const cleanId = rawPlanId.toLowerCase().trim();

  // 1. Voluntary student support / donations
  if (cleanId === "donation" || cleanId === "support") {
    return Math.max(100, Math.round(Number(requestedAmount) || 9900));
  }

  // 2. Fetch live commercial pricing config from Supabase
  try {
    const supabaseUrl = resolveSupabaseUrl();
    const supabaseKey = resolveSupabasePublishableKey();
    const fetchUrl = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/app_config?key=in.(commercial_pricing_config,spark_economy_config)&select=key,value`;

    const res = await fetch(fetchUrl, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    if (res.ok) {
      const rows = (await res.json()) as Array<{ key: string; value: any }>;
      const cfgMap = Object.fromEntries(rows.map((r) => [r.key, r.value]));

      // A. Match VIP subscription plans from commercial_pricing_config
      const plans = cfgMap["commercial_pricing_config"]?.plans;
      if (Array.isArray(plans)) {
        const matched = plans.find(
          (p: any) =>
            p.id?.toLowerCase() === cleanId ||
            p.name?.toLowerCase().includes(cleanId) ||
            cleanId.includes(p.id?.toLowerCase())
        );
        if (matched) {
          const sale = Number(matched.salePrice ?? matched.amount);
          if (!isNaN(sale) && sale >= 1) {
            console.log(`[Razorpay Order] Live price for "${cleanId}" resolved from app_config: ₹${sale} (${Math.round(sale * 100)} paise)`);
            return Math.round(sale * 100);
          }
        }
      }

      // B. Match Spark Orbs microtransaction pack overrides
      const orbOv = cfgMap["spark_economy_config"]?.orb_pack_overrides?.[cleanId];
      if (orbOv && typeof orbOv.priceInRs === "number" && orbOv.priceInRs >= 1) {
        console.log(`[Razorpay Order] Live orb price for "${cleanId}" resolved from app_config: ₹${orbOv.priceInRs}`);
        return Math.round(orbOv.priceInRs * 100);
      }
    }
  } catch (err) {
    console.warn("[Razorpay Order] Could not read live app_config, checking client requested amount:", err);
  }

  // 3. If client sent a valid amount matching checkout button state
  if (typeof requestedAmount === "number" && requestedAmount >= 100 && requestedAmount <= 1000000) {
    console.log(`[Razorpay Order] Using verified requested amount: ${requestedAmount} paise (₹${requestedAmount / 100})`);
    return Math.round(requestedAmount);
  }

  // 4. Default baseline fallback
  return PLAN_PRICES_PAISE[cleanId] || PLAN_PRICES_PAISE["early_bird"] || 3900;
}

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
          const rawPlanId = String(body.plan_id || body.notes?.["plan_id"] || "early_bird").trim();
          const reqAmount = typeof body.amount === "number" ? body.amount : Number(body.notes?.["amount_paise"]) || undefined;

          // 2. Resolve the exact live price in paise synchronized with Owner Studio
          const amount = await resolveLivePlanPricePaise(rawPlanId, reqAmount);

          const currency = (body.currency || "INR").toUpperCase();
          const receipt =
            body.receipt ||
            `spkx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
          const notes = {
            ...(body.notes || {}),
            plan_id: rawPlanId,
            amount_paise: String(amount),
            amount_rupees: String(amount / 100),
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
