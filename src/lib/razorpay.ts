import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export interface PlanBonusGifts {
  enabled: boolean;
  isLimitedTime?: boolean;
  limitedTimeBadge?: string;
  orbs?: number;
  streakSavers?: number;
  avatarId?: string;
  avatarName?: string;
  extraFeatures?: string[];
  note?: string;
}

export interface CommercialPlanConfig {
  id: "early_bird" | "annual" | "lifetime";
  name: string;
  tagline: string;
  badge?: string;
  anchorPrice: number;
  salePrice: number;
  amountPaise: number;
  days: number;
  features: string[];
  popular?: boolean;
  bonusGifts?: PlanBonusGifts;
}

export interface CommercialPricingConfig {
  enabled: boolean;
  earlyBirdPromoBanner: string;
  earlyBirdSpotsTotal: number;
  earlyBirdSpotsClaimed: number;
  earlyAccessPromise: string;
  plans: CommercialPlanConfig[];
  updatedAt?: string;
}

export const DEFAULT_COMMERCIAL_CONFIG: CommercialPricingConfig = {
  enabled: true,
  earlyBirdPromoBanner: "🔥 EARLY BIRD LAUNCH: ₹49 Special Offer Valid for First 49 Students Only!",
  earlyBirdSpotsTotal: 49,
  earlyBirdSpotsClaimed: 42,
  earlyAccessPromise: "⚡ SparkX PRO Exclusive: Early access to ALL upcoming advanced AI tools, mock exam engines, and smart study features completely FREE forever.",
  plans: [
    {
      id: "early_bird",
      name: "SparkX Early Bird Sprint",
      tagline: "Unbeatable launch price for focused exam preparation",
      badge: "⚡ 95% OFF • FIRST 49 ONLY",
      anchorPrice: 999,
      salePrice: 49,
      amountPaise: 4900,
      days: 30,
      bonusGifts: {
        enabled: true,
        orbs: 100,
        streakSavers: 1,
        extraFeatures: ["100 🔮 Bonus Spark Orbs", "1 🛡️ Streak Saver Shield"],
      },
      features: [
        "Full NTA CBT Mock Exam Simulator",
        "10-Year Chapterwise PYQs & Verified Solutions",
        "All Blurred Formula Sheets & Topper Notes",
        "Personalized AI Question Explanations",
        "Single Streak Saver Shield Protection",
        "Instant Serial Activation Key Delivered",
      ],
    },
    {
      id: "annual",
      name: "SparkX Pro Annual Pass",
      tagline: "Complete preparation for the entire academic year",
      badge: "👑 MOST POPULAR • VIP CHOICE",
      popular: true,
      anchorPrice: 2499,
      salePrice: 149,
      amountPaise: 14900,
      days: 365,
      bonusGifts: {
        enabled: true,
        isLimitedTime: true,
        limitedTimeBadge: "🔥 VIP BONUS BUNDLE",
        orbs: 300,
        streakSavers: 2,
        avatarId: "outfit_pro_golden_robe",
        avatarName: "Imperial Scholar Robe 👑",
        extraFeatures: ["Imperial Scholar Robe 👑", "300 🔮 Bonus Orbs Gift"],
      },
      features: [
        "Everything in Early Bird Pass",
        "Unlimited Mock Tests & Detailed Diagnostic Analytics",
        "All Chapterwise PYQ Question Banks Unlocked",
        "Double Streak Saver Shields (Never Lose Streak)",
        "Priority Access to 24/7 Spark AI Tutor",
        "VIP Scholar Profile Crown & Hall of Fame Badge",
        "🔥 FREE early access to ALL future advanced features",
      ],
    },
    {
      id: "lifetime",
      name: "SparkX Founder Lifetime VIP",
      tagline: "Pay once, prepare forever across all competitive exams",
      badge: "🌟 BEST VALUE • FOUNDER STATUS",
      anchorPrice: 4999,
      salePrice: 349,
      amountPaise: 34900,
      days: 9999,
      bonusGifts: {
        enabled: true,
        isLimitedTime: true,
        limitedTimeBadge: "👑 FOUNDER ULTIMATE DROP",
        orbs: 750,
        streakSavers: 3,
        avatarId: "pet_calico_cat",
        avatarName: "Sleeping Mochi Pet 🐱",
        extraFeatures: ["Sleeping Mochi Companion 🐱", "750 🔮 Founder Orbs", "Permanent VIP Founder Crest"],
      },
      features: [
        "Permanent Lifetime VIP Access (No Expiry)",
        "JEE Main + Advanced + NEET + Boards Combined Vaults",
        "Triple Streak Saver Shields Protection",
        "Unlimited AI Study Summaries & Instant Doubt Solver",
        "Gold Founder Crest on Profile & Study Circles",
        "Direct Priority Founder Support & Community Access",
        "🚀 Every future SparkX upgrade unlocked for life",
      ],
    },
  ],
};

export interface RazorpayPlan {
  id: string;
  name: string;
  tagline: string;
  badge?: string;
  amount: number; // in INR rupees
  amountPaise: number; // in paise (e.g. 4900)
  anchorPrice?: number;
  days: number;
  features: string[];
  popular?: boolean;
  bonusGifts?: {
    orbs?: number;
    streakSavers?: number;
    avatarId?: string;
    badge?: string;
  };
}

export const STUDY_SPARK_PLANS: RazorpayPlan[] = DEFAULT_COMMERCIAL_CONFIG.plans.map((p) => ({
  id: p.id,
  name: p.name,
  tagline: p.tagline,
  badge: p.badge,
  amount: p.salePrice,
  amountPaise: p.amountPaise,
  anchorPrice: p.anchorPrice,
  days: p.days,
  features: p.features,
  popular: p.popular,
}));

/**
 * Fetch dynamic commercial pricing from app_config, falling back to psychological defaults
 */
export async function getCommercialPricingConfig(): Promise<CommercialPricingConfig> {
  try {
    const { data } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "commercial_pricing_config")
      .maybeSingle();

    if (data?.value && typeof data.value === "object") {
      const val = data.value as Partial<CommercialPricingConfig>;
      return {
        enabled: val.enabled ?? DEFAULT_COMMERCIAL_CONFIG.enabled,
        earlyBirdPromoBanner: val.earlyBirdPromoBanner || DEFAULT_COMMERCIAL_CONFIG.earlyBirdPromoBanner,
        earlyBirdSpotsTotal: val.earlyBirdSpotsTotal ?? DEFAULT_COMMERCIAL_CONFIG.earlyBirdSpotsTotal,
        earlyBirdSpotsClaimed: val.earlyBirdSpotsClaimed ?? DEFAULT_COMMERCIAL_CONFIG.earlyBirdSpotsClaimed,
        earlyAccessPromise: val.earlyAccessPromise || DEFAULT_COMMERCIAL_CONFIG.earlyAccessPromise,
        plans: Array.isArray(val.plans) && val.plans.length > 0 ? val.plans : DEFAULT_COMMERCIAL_CONFIG.plans,
        updatedAt: val.updatedAt,
      };
    }
  } catch (err) {
    console.warn("Could not fetch commercial pricing config, using defaults:", err);
  }
  return DEFAULT_COMMERCIAL_CONFIG;
}

/**
 * React hook to subscribe to live commercial pricing everywhere in the app.
 * Refetches frequently so Owner Tool price changes reflect instantly everywhere.
 */
export function useCommercialPricing() {
  return useQuery({
    queryKey: ["app-config-commercial-pricing"],
    staleTime: 5_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      return await getCommercialPricingConfig();
    },
  });
}

/**
 * Returns the current live sale price for early_bird plan.
 */
export function getEarlyBirdPrice(config?: CommercialPricingConfig | null): number {
  const plan = config?.plans?.find((p) => p.id === "early_bird");
  return plan?.salePrice ?? DEFAULT_COMMERCIAL_CONFIG.plans[0]?.salePrice ?? 49;
}

/**
 * Returns the current live sale price for any given plan ID.
 */
export function getPlanPrice(config: CommercialPricingConfig | null | undefined, planId: string): number {
  const plan = config?.plans?.find((p) => p.id === planId);
  if (plan) return plan.salePrice;
  const def = DEFAULT_COMMERCIAL_CONFIG.plans.find((p) => p.id === planId);
  return def?.salePrice ?? 49;
}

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

export interface VerificationSuccessData {
  order_id: string;
  payment_id: string;
  activation_key?: string;
  plan_id?: string;
  plan_name?: string;
  expires_at?: string;
}

export interface CheckoutInitiateOptions {
  plan: RazorpayPlan | CommercialPlanConfig;
  user?: {
    id?: string;
    email?: string;
    name?: string;
  } | null;
  onSuccess?: (verifyData: VerificationSuccessData) => void;
  onError?: (err: unknown) => void;
  onDismiss?: () => void;
}

/**
 * Initiates Razorpay Standard Checkout:
 * 1. Creates order via /api/create-order
 * 2. Launches official Razorpay modal
 * 3. Verifies signature via /api/verify-payment
 * 4. Returns newly issued activation code to the student!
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
  const amountPaise = (plan as any).amountPaise || (plan as any).salePrice * 100 || (plan as any).amount * 100;

  try {
    // 1. Create order on backend
    const createRes = await fetch("/api/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `spkx_${Date.now().toString(36)}`,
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
      (typeof import.meta !== "undefined" && import.meta.env?.VITE_RAZORPAY_KEY_ID) ||
      "rzp_live_Ty3TxZf4pqnBzP";

    // 2. Open Razorpay Standard Modal
    const options = {
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      name: "SparkX (Study Spark)",
      description: `${plan.name} — Instant Activation Key`,
      image: "/favicon.ico",
      order_id: orderData.order_id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
      },
      notes: {
        plan_id: plan.id,
        plan_name: plan.name,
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
        const verifyToastId = toast.loading("Verifying authentic payment & generating your Activation Key...");
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData.session?.access_token;

          const verifyHeaders: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (accessToken) {
            verifyHeaders["Authorization"] = `Bearer ${accessToken}`;
          }

          // 3. Verify payment signature and generate serial key on backend
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: verifyHeaders,
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              user_id: user?.id,
              plan_id: plan.id,
              plan_name: plan.name,
              days: plan.days,
              amount: amountPaise,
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
            activation_key: verifyData.activation_key,
            plan_id: plan.id,
            plan_name: plan.name,
            expires_at: verifyData.expires_at,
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

export interface DonationInitiateOptions {
  amountRupees: number;
  user?: {
    id?: string;
    email?: string;
    name?: string;
  } | null;
  onSuccess?: (details: { order_id: string; payment_id: string; amount: number }) => void;
  onError?: (err: unknown) => void;
  onDismiss?: () => void;
}

/**
 * Initiates Razorpay checkout specifically for student platform support & donations.
 * Works seamlessly across mobile and desktop with UPI, Cards, NetBanking, and Wallets.
 */
export async function initiateRazorpayDonation({
  amountRupees,
  user,
  onSuccess,
  onError,
  onDismiss,
}: DonationInitiateOptions): Promise<void> {
  const loaded = await loadRazorpayScript();
  if (!loaded) {
    toast.error("Unable to load Razorpay payment gateway. Please check your internet connection.");
    onError?.(new Error("Razorpay script load failed"));
    return;
  }

  const amtPaise = Math.max(100, Math.round(amountRupees * 100));
  const toastId = toast.loading(`Preparing secure payment for ₹${amountRupees}...`);

  try {
    const createRes = await fetch("/api/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        plan_id: "donation",
        amount: amtPaise,
        currency: "INR",
        receipt: `spkx_don_${Date.now().toString(36)}`,
        notes: {
          type: "donation",
          amount_rupees: String(amountRupees),
          user_id: user?.id || "guest",
        },
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}));
      toast.dismiss(toastId);
      toast.error(err.error || "Failed to initialize payment with Razorpay.");
      onError?.(err);
      return;
    }

    const orderData = await createRes.json();
    toast.dismiss(toastId);

    const keyId =
      orderData.key_id ||
      (typeof import.meta !== "undefined" && import.meta.env?.VITE_RAZORPAY_KEY_ID) ||
      "rzp_live_Ty3TxZf4pqnBzP";

    const options = {
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      name: "Study Spark (SparkX)",
      description: `Support & Contribution (₹${amountRupees})`,
      image: "/favicon.ico",
      order_id: orderData.order_id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
      },
      notes: {
        type: "donation",
        amount_rupees: String(amountRupees),
        user_id: user?.id || "",
      },
      theme: {
        color: "#E85A3C",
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
        const verifyToastId = toast.loading("Confirming your contribution with Razorpay...");
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData.session?.access_token;
          const verifyHeaders: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (accessToken) {
            verifyHeaders["Authorization"] = `Bearer ${accessToken}`;
          }

          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: verifyHeaders,
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              user_id: user?.id,
              plan_id: "donation",
              amount: amtPaise,
            }),
          });

          const verifyData = await verifyRes.json();
          toast.dismiss(verifyToastId);

          if (!verifyRes.ok || !verifyData.success) {
            toast.error(verifyData.error || "Contribution verification failed. Please contact support.");
            onError?.(verifyData);
            return;
          }

          toast.success(`🎉 Contribution of ₹${amountRupees} confirmed! Thank you for supporting Study Spark!`);
          onSuccess?.({
            order_id: response.razorpay_order_id,
            payment_id: response.razorpay_payment_id,
            amount: amountRupees,
          });
        } catch (vErr) {
          toast.dismiss(verifyToastId);
          toast.error("Network error during payment verification.");
          onError?.(vErr);
        }
      },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.on("payment.failed", (failedRes: any) => {
      console.error("Razorpay Donation Failed:", failedRes);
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
