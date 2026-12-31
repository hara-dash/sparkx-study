import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  initiateRazorpayCheckout,
  STUDY_SPARK_PLANS,
  useCommercialPricing,
  type RazorpayPlan,
  type CommercialPlanConfig,
  type VerificationSuccessData,
} from "@/lib/razorpay";
import { Zap, Loader2 } from "lucide-react";

interface RazorpayCheckoutButtonProps {
  planId?: "early_bird" | "annual" | "lifetime" | "monthly";
  plan?: CommercialPlanConfig | RazorpayPlan;
  className?: string;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "secondary";
  children?: React.ReactNode;
  onSuccess?: (details: VerificationSuccessData) => void;
}

export function RazorpayCheckoutButton({
  planId,
  plan,
  className,
  size = "default",
  variant = "default",
  children,
  onSuccess,
}: RazorpayCheckoutButtonProps) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const { data: pricingConfig } = useCommercialPricing();

  const targetPlanId = plan?.id || planId || "early_bird";
  const dynamicPlan = pricingConfig?.plans?.find((p) => p.id === targetPlanId);

  const selectedPlan: RazorpayPlan | CommercialPlanConfig =
    dynamicPlan ||
    plan ||
    (planId ? (STUDY_SPARK_PLANS.find((p) => p.id === planId) || STUDY_SPARK_PLANS[0]!) : STUDY_SPARK_PLANS[0]!);

  const salePrice = (selectedPlan as any).salePrice ?? (selectedPlan as any).amount ?? 49;

  const handleCheckout = async () => {
    if (!user) {
      toast.info("Please sign in or create an account first to link your VIP subscription.");
      if (typeof window !== "undefined") {
        window.location.href = `/auth?redirect=/premium`;
      }
      return;
    }

    setLoading(true);

    await initiateRazorpayCheckout({
      plan: selectedPlan,
      user: {
        id: user.id,
        email: user.email ?? undefined,
        name: user.user_metadata?.name || user.email?.split("@")[0] || "Student",
      },
      onSuccess: async (res) => {
        setLoading(false);
        const expiresAt =
          selectedPlan.days >= 9999
            ? new Date(Date.now() + 3650 * 86400000).toISOString()
            : new Date(Date.now() + selectedPlan.days * 86400000).toISOString();

        // 1. Save locally for instant client responsiveness
        const tier = selectedPlan.id === "lifetime" ? "lifetime" : "premium";
        try {
          localStorage.setItem(
            `study_spark_premium_${user.id}`,
            JSON.stringify({
              tier,
              expiresAt,
              paymentId: res.payment_id,
              orderId: res.order_id,
              plan: selectedPlan.id,
              activationKey: res.activation_key,
              activatedAt: new Date().toISOString(),
            }),
          );
          localStorage.removeItem("study-spark-force-lock");
          localStorage.removeItem("study-spark-owner-preview-free");
        } catch {}

        // 2. Persist directly to the authenticated user's Supabase profile (guarantees persistence across reloads & devices)
        try {
          const { data: prof } = await supabase
            .from("profiles")
            .select("focus_layout")
            .eq("id", user.id)
            .maybeSingle();
          const curLayout =
            prof?.focus_layout && typeof prof.focus_layout === "object"
              ? (prof.focus_layout as Record<string, unknown>)
              : {};
          await supabase
            .from("profiles")
            .update({
              focus_layout: {
                ...curLayout,
                premium_tier: tier,
                premium_expires_at: expiresAt,
                premium_payment_id: res.payment_id,
                premium_order_id: res.order_id,
                premium_plan: selectedPlan.id,
                premium_redeemed_at: new Date().toISOString(),
                vip_revoked_at: null,
              },
            })
            .eq("id", user.id);
        } catch (profErr) {
          console.warn("[RazorpayCheckoutButton] Client profile sync warning:", profErr);
        }

        toast.success(
          `🎉 Payment Confirmed! ${selectedPlan.name} is now active on your account.`,
        );

        // 3. Immediately update & refresh TanStack query cache
        qc.setQueryData(["premium-status", user.id, false], true);
        qc.setQueryData(["premium-status", user.id, true], true);
        void qc.invalidateQueries({ queryKey: ["premium-status"] });
        void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
        void qc.invalidateQueries({ queryKey: ["profile"] });
        void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });

        onSuccess?.(res);
      },
      onError: () => {
        setLoading(false);
      },
      onDismiss: () => {
        setLoading(false);
      },
    });
  };

  return (
    <Button
      type="button"
      onClick={handleCheckout}
      disabled={loading}
      size={size}
      variant={variant}
      className={className}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin mr-2" /> Connecting Secure Gateway...
        </>
      ) : children ? (
        children
      ) : (
        <>
          <Zap className="size-4 mr-1.5 fill-current" /> Pay ₹{salePrice} Securely
        </>
      )}
    </Button>
  );
}
