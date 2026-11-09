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

export const Route = createFileRoute("/api/verify-payment")({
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
          const keySecret = process.env["RAZORPAY_KEY_SECRET"];

          if (!keySecret) {
            console.warn("[Razorpay] Missing RAZORPAY_KEY_SECRET on server");
            return jsonResponse(503, {
              success: false,
              error: "Payments aren't set up yet. Please try again later.",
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
            days = 365,
          } = body;

          // Missing required fields
          if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return jsonResponse(400, {
              success: false,
              error: "Missing required verification fields (order_id, payment_id, signature)",
            });
          }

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

          // If user_id is provided, optionally provision VIP access in Supabase profiles
          let profileUpdated = false;
          if (user_id) {
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const isLifetime = plan_id === "lifetime" || (days && days >= 9999);
              const expiresAt = isLifetime
                ? new Date(Date.now() + 3650 * 86400000).toISOString()
                : new Date(Date.now() + (days || 365) * 86400000).toISOString();

              const { data: prof } = await supabaseAdmin
                .from("profiles")
                .select("focus_layout")
                .eq("id", user_id)
                .maybeSingle();

              const currentLayout =
                prof?.focus_layout && typeof prof.focus_layout === "object"
                  ? (prof.focus_layout as Record<string, unknown>)
                  : {};

              await supabaseAdmin
                .from("profiles")
                .update({
                  focus_layout: {
                    ...currentLayout,
                    premium_tier: isLifetime ? "lifetime" : "premium",
                    premium_expires_at: expiresAt,
                    premium_payment_id: razorpay_payment_id,
                    premium_order_id: razorpay_order_id,
                    premium_plan: plan_id || "vip-pass",
                    premium_redeemed_at: new Date().toISOString(),
                  },
                })
                .eq("id", user_id);

              profileUpdated = true;
            } catch (supaErr) {
              console.warn("[Razorpay] Note: Server profile upgrade warning:", supaErr);
            }
          }

          return jsonResponse(200, {
            success: true,
            message: "Payment verified successfully",
            order_id: razorpay_order_id,
            payment_id: razorpay_payment_id,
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
