import type { ReactNode } from "react";
import { useConfig } from "@/lib/app-config";
import { useIsAdmin, useUser } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

/**
 * Resilient, multi-source Premium status detector.
 * Sources in priority:
 * 1. Fast local cache for user ID
 * 2. app_config system_activation_keys (used_by array)
 * 3. profiles focus_layout json (premium_tier field)
 * 4. profiles column (if migration exists)
 */
export function useIsPremium() {
  const { user } = useUser();

  return useQuery({
    queryKey: ["premium-status", user?.id],
    enabled: !!user,
    staleTime: 15_000,
    queryFn: async () => {
      if (!user) return false;

      // 1. Check local storage cache
      try {
        const local = localStorage.getItem(`study_spark_premium_${user.id}`);
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed.tier === "premium") {
            if (!parsed.expiresAt || new Date(parsed.expiresAt) > new Date()) {
              return true;
            }
          }
        }
      } catch {
        // ignore storage error
      }

      // 2. Check app_config system_activation_keys
      try {
        const { data: configData } = await supabase
          .from("app_config")
          .select("key,value")
          .eq("key", "system_activation_keys")
          .maybeSingle();

        if (configData?.value && Array.isArray(configData.value)) {
          const keys = configData.value as Array<{
            used_by?: string[];
            is_paused?: boolean;
            expires_days?: number;
            used_at?: string;
          }>;
          const userKey = keys.find(
            (k) => Array.isArray(k.used_by) && k.used_by.includes(user.id) && !k.is_paused,
          );
          if (userKey) {
            const usedAt = userKey.used_at ? new Date(userKey.used_at).getTime() : Date.now();
            const days = userKey.expires_days || 365;
            const expiryTime = usedAt + days * 86400000;
            if (days >= 9999 || expiryTime > Date.now()) {
              return true;
            }
          }
        }
      } catch {
        // ignore
      }

      // 3. Check profiles focus_layout JSON
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.focus_layout && typeof profile.focus_layout === "object") {
          const fl = profile.focus_layout as Record<string, unknown>;
          if (fl["premium_tier"] === "premium") {
            const exp = fl["premium_expires_at"];
            if (!exp || new Date(exp as string) > new Date()) {
              return true;
            }
          }
        }
      } catch {
        // ignore
      }

      // 4. Check profiles table direct column if it exists (safely caught)
      try {
        const { data: directProfile } = await (supabase
          .from("profiles") as any)
          .select("premium_tier, premium_expires_at")
          .eq("id", user.id)
          .maybeSingle();

        if (directProfile && directProfile.premium_tier === "premium") {
          const exp = directProfile.premium_expires_at;
          if (!exp || new Date(exp) > new Date()) {
            return true;
          }
        }
      } catch {
        // ignore
      }

      return false;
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
