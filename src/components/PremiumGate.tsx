import type { ReactNode } from "react";
import { useConfig } from "@/lib/app-config";
import { useIsAdmin, useUser } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

function useIsPremium() {
  const { user } = useUser();
  return useQuery({
    queryKey: ["premium-status", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("premium_tier, premium_expires_at")
        .eq("id", user!.id)
        .maybeSingle();
      if (!data) return false;
      if (data.premium_tier !== "premium") return false;
      if (data.premium_expires_at) {
        return new Date(data.premium_expires_at) > new Date();
      }
      return true;
    },
  });
}

interface PremiumGateProps {
  children: ReactNode;
  featureName?: string;
}

export function PremiumGate({ children, featureName = "this feature" }: PremiumGateProps) {
  const { freemiumEnabled, ready } = useConfig();
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const isPremiumQuery = useIsPremium();

  // 1. While config is initializing, render children to avoid flash
  if (!ready) return <>{children}</>;

  // 2. Master toggle: If freemium is OFF, everything is 100% free!
  if (!freemiumEnabled) return <>{children}</>;

  // 3. App owner/admin has full access unless testing preview mode
  const isPreviewingFree =
    typeof window !== "undefined" &&
    localStorage.getItem("study-spark-owner-preview-free") === "true";
  if (isAdmin && !isPreviewingFree) return <>{children}</>;

  // 4. Premium subscribers have access
  if (user && isPremiumQuery.data) return <>{children}</>;

  // 5. Gated view (Freemium is ON and user does not have active key)
  return (
    <div className="relative overflow-hidden rounded-3xl min-h-[420px]">
      {/* Blurred preview */}
      <div className="pointer-events-none select-none blur-md opacity-35 scale-[0.99] transition-all">
        {children}
      </div>

      {/* Overlay with CTA */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 rounded-3xl bg-cream/85 backdrop-blur-md p-6 text-center ring-1 ring-border/50">
        <div className="size-16 rounded-3xl bg-brand/10 text-brand grid place-items-center text-3xl shadow-sm animate-pulse">
          ⭐
        </div>
        <div className="max-w-md space-y-1.5">
          <p className="font-display text-2xl font-black text-ink">Study Spark Premium</p>
          <p className="text-sm font-semibold text-ink/65 leading-relaxed">
            Unlock <span className="font-black text-brand">{featureName}</span> with Study Spark Premium or enter your activation key.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
          <Button asChild className="flex-1 rounded-2xl py-6 font-display font-black text-sm shadow-md active:scale-95 transition-transform">
            <Link to="/premium">
              🔑 Activate Key
            </Link>
          </Button>
        </div>
        <Link
          to="/premium"
          className="text-xs font-bold text-ink/45 hover:text-ink underline underline-offset-4"
        >
          See what's included in Premium →
        </Link>
      </div>
    </div>
  );
}
