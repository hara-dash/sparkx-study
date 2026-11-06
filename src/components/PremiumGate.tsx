import type { ReactNode } from "react";
import { useConfig } from "@/lib/app-config";
import { useUser } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";

/**
 * PremiumGate — wraps content that should be gated behind premium.
 *
 * Rules:
 * 1. If the app-level "freemium_enabled" flag is OFF  → always render children (everyone sees everything)
 * 2. If freemium is ON and user has premium_tier='premium' → render children
 * 3. If freemium is ON and user does NOT have premium → render blur overlay + CTA
 *
 * This means turning off freemium in the owner dashboard instantly
 * removes all gates for all users, with zero code change needed.
 */

function useIsPremium() {
  const { user } = useUser();
  return useQuery({
    queryKey: ["premium-status", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("premium_tier, premium_expires_at")
        .eq("id", user!.id)
        .maybeSingle();
      if (!data) return false;
      if (data.premium_tier !== "premium") return false;
      // check expiry
      if (data.premium_expires_at) {
        return new Date(data.premium_expires_at) > new Date();
      }
      return true;
    },
  });
}

interface PremiumGateProps {
  children: ReactNode;
  /** Short name shown in the CTA, e.g. "Mock Tests", "Materials" */
  featureName?: string;
}

export function PremiumGate({ children, featureName = "this feature" }: PremiumGateProps) {
  const config = useConfig();
  const isPremiumQuery = useIsPremium();

  // While config is loading, render children to avoid flash of gate
  if (!config.ready) return <>{children}</>;

  // Master switch: if freemium is not enabled, everyone sees content freely
  const freemiumOn = !!(config as unknown as Record<string, unknown>)["freemium_enabled"];
  if (!freemiumOn) return <>{children}</>;

  // freemium is ON — check user tier
  if (isPremiumQuery.isLoading) return <>{children}</>;
  if (isPremiumQuery.data) return <>{children}</>;

  // User is NOT premium — show blur gate
  return (
    <div className="relative overflow-hidden rounded-3xl">
      {/* Blurred preview */}
      <div className="pointer-events-none select-none blur-sm opacity-60">
        {children}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl bg-cream/80 backdrop-blur-md px-6 text-center">
        <div className="text-3xl">⭐</div>
        <div>
          <p className="font-display text-lg font-black text-ink">Premium Feature</p>
          <p className="mt-1 text-sm text-ink/60">
            Unlock <span className="font-bold">{featureName}</span> with Study Spark Premium.
          </p>
        </div>
        <div className="flex flex-col gap-2 w-full max-w-xs">
          <Link
            to="/premium"
            className="rounded-2xl bg-brand px-6 py-3 font-display font-black text-white text-sm shadow-md transition-transform active:scale-95 text-center"
          >
            🔑 Activate Key
          </Link>
          <Link
            to="/premium"
            className="text-xs text-ink/40 underline underline-offset-2"
          >
            Learn more about Premium
          </Link>
        </div>
      </div>
    </div>
  );
}
