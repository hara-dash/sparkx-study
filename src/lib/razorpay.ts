import { toast } from "sonner";

export interface RazorpayPlan {
  id: string;
  name: string;
  tagline: string;
  badge?: string;
  amount: number; // in INR rupees
  amountPaise: number; // in paise (e.g. 19900)
  days: number;
  features: string[];
  popular?: boolean;
}

export const STUDY_SPARK_PLANS: RazorpayPlan[] = [
  {
    id: "monthly",
    name: "Monthly Prep Sprint",
    tagline: "Ideal for quick revision & target exam month",
    amount: 199,
    amountPaise: 19900,
    days: 30,
    features: [
      "Full NTA CBT Mock Simulator",
      "Chapter-Wise PYQs & Solutions",
      "All Blurred Notes & Formulas",
      "Single Streak Saver Shield",
    ],
  },
  {
    id: "annual",
    name: "Full Season Pass",
    tagline: "Complete preparation for the entire academic year",
    badge: "MOST POPULAR",
    popular: true,
    amount: 499,
    amountPaise: 49900,
    days: 365,
    features: [
      "Everything in Monthly Pass",
      "Unlimited NTA Mock Tests & PYQs",
      "Topper Formulas & Full Cheat Sheets",
      "Double Streak Saver Shields",
      "Exclusive Focus Arena Themes",
      "VIP Profile Crown & Badge",
    ],
  },
  {
    id: "lifetime",
    name: "Lifetime VIP Scholar",
    tagline: "Pay once, prepare forever across all competitive exams",
    badge: "BEST VALUE",
    amount: 999,
    amountPaise: 99900,
    days: 9999,
    features: [
      "Lifetime Unlimited Access (All Future Updates)",
      "JEE + NEET + Boards Combined Vaults",
      "All AI-Generated Study Summaries",
      "Triple Streak Shields & God Mode Preview",
      "Gold VIP Scholar Badge & Priority Support",
    ],
  },
];

/**
 * Dynamically loads the Razorpay checkout script if not already present.
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src*="checkout.razorpay.com"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Failed to load Razorpay Checkout SDK");
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export interface CheckoutInitiateOptions {
  plan: RazorpayPlan;
  user?: {
    id?: string;
    email?: string;
    name?: string;
  } | null;
  onSuccess?: (verifyData: { order_id: string; payment_id: string }) => void;
  onError?: (err: unknown) => void;
  onDismiss?: () => void;
}

/**
 * Initiates Razorpay Standard Checkout:
 * 1. Creates order via /api/create-order
 * 2. Launches official Razorpay modal
 * 3. Verifies signature via /api/verify-payment
 */
export async function initiateRazorpayCheckout({
  plan,
  user,
  onSuccess,
  onError,
  onDismiss,
}: CheckoutInitiateOptions): Promise<void> {
  const loaded = await loadRazorpayScript();
  if (!loaded) {
    toast.error("Unable to load Razorpay payment gateway. Please check your internet connection.");
    onError?.(new Error("Razorpay script load failed"));
    return;
  }

  const toastId = toast.loading(`Preparing secure checkout for ${plan.name}...`);

  try {
    // 1. Create order on backend
    const createRes = await fetch("/api/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: plan.amountPaise,
        currency: "INR",
        receipt: `spk_${Date.now().toString(36)}`,
        notes: {
          plan_id: plan.id,
          plan_name: plan.name,
          user_id: user?.id || "guest",
        },
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}));
      toast.dismiss(toastId);
      toast.error(err.error || "Failed to initialize payment order with Razorpay.");
      onError?.(err);
      return;
    }

    const orderData = await createRes.json();
    toast.dismiss(toastId);

    const keyId =
      orderData.key_id ||
      (typeof import.meta !== "undefined" && import.meta.env?.["VITE_RAZORPAY_KEY_ID"]) ||
      "rzp_test_Ty2fN0W1ZT5CvF";

    // 2. Open Razorpay Standard Modal
    const options = {
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      name: "Study Spark (SparkX)",
      description: `${plan.name} — Full VIP Access`,
      image: "/favicon.ico",
      order_id: orderData.order_id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
      },
      notes: {
        plan_id: plan.id,
        user_id: user?.id || "",
      },
      theme: {
        color: "#E85A3C", // Study Spark Brand Primary
      },
      modal: {
        backdropclose: false,
        escape: true,
        handleback: true,
        confirm_close: true,
        ondismiss: () => {
          toast.info("Payment window closed.");
          onDismiss?.();
        },
      },
      handler: async (response: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      }) => {
        const verifyToastId = toast.loading("Verifying authentic payment with bank...");
        try {
          // 3. Verify payment signature on backend
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              user_id: user?.id,
              plan_id: plan.id,
              days: plan.days,
            }),
          });

          const verifyData = await verifyRes.json();

          if (!verifyRes.ok || !verifyData.success) {
            toast.dismiss(verifyToastId);
            toast.error(verifyData.error || "Payment verification failed. Please contact support.");
            onError?.(verifyData);
            return;
          }

          toast.dismiss(verifyToastId);
          onSuccess?.({
            order_id: response.razorpay_order_id,
            payment_id: response.razorpay_payment_id,
          });
        } catch (vErr) {
          toast.dismiss(verifyToastId);
          toast.error("Network error during payment verification. Please reach out to support.");
          onError?.(vErr);
        }
      },
    };

    const rzp = new (window as any).Razorpay(options);

    rzp.on("payment.failed", (failedRes: any) => {
      console.error("Razorpay Payment Failed:", failedRes);
      toast.error(
        failedRes.error?.description || "Payment could not be completed. Please try again.",
      );
      onError?.(failedRes.error);
    });

    rzp.open();
  } catch (err: any) {
    toast.dismiss(toastId);
    toast.error(err?.message || "Failed to launch Razorpay checkout.");
    onError?.(err);
  }
}
