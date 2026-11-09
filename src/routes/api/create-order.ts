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

export const Route = createFileRoute("/api/create-order")({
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
      GET: async () => {
        const configured = Boolean(
          (process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"]) &&
            process.env["RAZORPAY_KEY_SECRET"],
        );
        return jsonResponse(200, { configured });
      },
      POST: async ({ request }) => {
        try {
          const keyId = process.env["RAZORPAY_KEY_ID"] || process.env["VITE_RAZORPAY_KEY_ID"];
          const keySecret = process.env["RAZORPAY_KEY_SECRET"];

          if (!keyId || !keySecret) {
            console.warn("[Razorpay] Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET");
            return jsonResponse(503, {
              error: "Payments aren't set up yet. Please try again later.",
            });
          }

          let body: {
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

          const rawAmount = Number(body.amount);
          if (isNaN(rawAmount) || rawAmount < 100) {
            return jsonResponse(400, {
              error: "Invalid amount. Minimum amount is 100 paise (₹1.00).",
            });
          }

          const amount = Math.round(rawAmount);
          const currency = (body.currency || "INR").toUpperCase();
          const receipt =
            body.receipt ||
            `rcpt_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
          const notes = body.notes || {};

          // Attempt using Razorpay SDK
          try {
            const { default: Razorpay } = await import("razorpay");
            const rzp = new Razorpay({
              key_id: keyId,
              key_secret: keySecret,
            });

            const order = await rzp.orders.create({
              amount,
              currency,
              receipt: receipt.slice(0, 40), // Razorpay limits receipt to 40 chars
              notes,
            });

            return jsonResponse(200, {
              order_id: order.id,
              amount: order.amount,
              currency: order.currency,
              key_id: keyId,
              receipt: order.receipt,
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
