import { useState, useEffect, type ReactNode } from "react";
import { useConfig } from "@/lib/app-config";
import { useIsAdmin, useUser } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Crown, Key, Sparkles, CheckCircle2, Eye, ShieldAlert, ArrowLeft, ArrowRight, Lock, RotateCcw, Zap } from "lucide-react";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import { useCommercialPricing, getEarlyBirdPrice } from "@/lib/razorpay";

/**
 * Resilient, multi-source Premium status detector.
 * Enforces key pausing: if the redeemed key or global keys are paused, returns false immediately.
 */
export function useIsPremium() {
  const { user } = useUser();
  const isAdmin = useIsAdmin();

  return useQuery({
    queryKey: ["premium-status", user?.id, isAdmin],
    enabled: !!user,
    staleTime: 0,
    refetchInterval: (query) => {
      // Poll every 12s if not yet premium, so VIP grants are picked up without a page reload
      if (!query.state.data) return 12_000;
      return false;
    },
    queryFn: async () => {
      if (!user) return false;

      // 0. OWNER FREE TIER TESTING MODE OVERRIDE (ONLY for Admins)
      if (typeof window !== "undefined") {
        if (isAdmin) {
          const isFreePreview =
            localStorage.getItem("study-spark-owner-preview-free") === "true" ||
            localStorage.getItem("study-spark-force-lock") === "true";
          if (isFreePreview) {
            return false;
          }
        } else {
          try {
            localStorage.removeItem("study-spark-owner-preview-free");
            localStorage.removeItem("study-spark-force-lock");
          } catch {}
        }
      }

      // Admins and owners get VIP access automatically unless explicitly testing free preview
      if (isAdmin) {
        return true;
      }

      // 1. Fetch app_config for keys_global_paused, system_activation_keys, and vip_grants
      let globalPaused = false;
      let systemKeys: Array<{
        id?: string;
        key_hash?: string;
        display_prefix?: string;
        is_paused?: boolean;
        expires_days?: number;
        used_by?: string[];
        used_at?: string;
      }> = [];
      let vipGrants: Record<string, { tier: string; expiresAt?: string | null; grantedAt?: string }> = {};

      try {
        const { data: configData } = await supabase
          .from("app_config")
          .select("key,value")
          .in("key", ["system_activation_keys", "keys_global_paused", "vip_grants"]);

        const configMap = Object.fromEntries((configData ?? []).map((r) => [r.key, r.value]));
        globalPaused = configMap["keys_global_paused"] === true;
        if (Array.isArray(configMap["system_activation_keys"])) {
          systemKeys = configMap["system_activation_keys"] as unknown as typeof systemKeys;
        }
        if (configMap["vip_grants"] && typeof configMap["vip_grants"] === "object") {
          vipGrants = configMap["vip_grants"] as typeof vipGrants;
        }
      } catch (err) {
        console.warn("useIsPremium app_config fetch:", err);
      }

      // 1. Authoritative: Check if this student has an active VIP grant in app_config.vip_grants (Owner Panel Grants)
      // Owner grants take absolute precedence and are NEVER blocked by serial key freezes.
      const userGrant = vipGrants[user.id];
      if (userGrant) {
        if (userGrant.tier === "lifetime") {
          return true;
        }
        if (userGrant.tier === "premium") {
          if (!userGrant.expiresAt || new Date(userGrant.expiresAt).getTime() > Date.now()) {
            return true;
          }
        }
      }

      // 2. Query user's profile: focus_layout JSON (avoiding non-existent SQL table columns)
      let profileTier: string | null = null;
      let profileExpiresAt: string | null = null;
      let profileKeyId: string | null = null;
      let profileKeyHash: string | null = null;

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.focus_layout && typeof profile.focus_layout === "object") {
          const fl = profile.focus_layout as Record<string, unknown>;
          profileTier = (fl["premium_tier"] as string) || null;
          profileExpiresAt = (fl["premium_expires_at"] as string) || null;
          profileKeyId = (fl["premium_key_id"] as string) || null;
          profileKeyHash = (fl["premium_key_hash"] as string) || null;
          const vipRevokedAt = (fl["vip_revoked_at"] as string) || null;
          if (vipRevokedAt && !userGrant) {
            profileTier = "free";
          }
        }
      } catch (err) {
        console.warn("useIsPremium profile fetch:", err);
      }

      // Read local storage metadata as fallback/supplement
      let localKeyId: string | null = null;
      let localKeyHash: string | null = null;
      try {
        const local = localStorage.getItem(`study_spark_premium_${user.id}`);
        if (local) {
          const parsed = JSON.parse(local);
          localKeyId = parsed.keyId || null;
          localKeyHash = parsed.keyHash || null;
          if (
            (!profileTier || profileTier === "free") &&
            (parsed.tier === "premium" || parsed.tier === "lifetime")
          ) {
            profileTier = parsed.tier;
            profileExpiresAt = parsed.expiresAt || null;
          }
        }
      } catch {}

      // Lifetime VIP granted by owner or key
      if (profileTier === "lifetime") {
        return true;
      }

      // If user is not marked premium, they are not premium
      if (profileTier !== "premium") {
        return false;
      }

      // Check if expired
      if (profileExpiresAt && new Date(profileExpiresAt) <= new Date()) {
        try {
          localStorage.removeItem(`study_spark_premium_${user.id}`);
        } catch {}
        return false;
      }

      // 3. KEY PAUSE VERIFICATION (STOPS USAGE FOR REDEEMED USERS WHEN KEY IS PAUSED)
      const effectiveKeyId = profileKeyId || localKeyId;
      const effectiveKeyHash = profileKeyHash || localKeyHash;

      if (systemKeys.length > 0) {
        // Find the key associated with this user
        const matchedKey = systemKeys.find((k) => {
          if (effectiveKeyId && k.id === effectiveKeyId) return true;
          if (effectiveKeyHash && k.key_hash === effectiveKeyHash) return true;
          if (Array.isArray(k.used_by) && k.used_by.includes(user.id)) return true;
          return false;
        });

        if (matchedKey && matchedKey.is_paused) {
          // KEY IS PAUSED BY OWNER! Revoke access immediately
          try {
            localStorage.removeItem(`study_spark_premium_${user.id}`);
          } catch {}
          return false;
        }
      }

      // User activated their key: one-time activation valid until expiry date!
      return profileTier === "premium";
    },
  });
}

export function formatKeyInput(val: string): string {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let rest = clean.startsWith("SPKX") ? clean.slice(4) : clean;
  rest = rest.slice(0, 16);
  const parts = ["SPKX"];
  for (let i = 0; i < rest.length; i += 4) {
    parts.push(rest.slice(i, i + 4));
  }
  return parts.join("-");
}

export function playCelebrationFanfare() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.2, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.45);
    });
  } catch {}
}

interface PremiumGateProps {
  children: ReactNode;
  featureName?: string;
  onBack?: () => void;
  backLabel?: string;
}

export function PremiumGate({
  children,
  featureName = "this feature",
  onBack,
  backLabel = "Back",
}: PremiumGateProps) {
  const { freemiumEnabled, ready } = useConfig();
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const isPremiumQuery = useIsPremium();
  const { data: commercialPricing } = useCommercialPricing();
  const earlyBirdPrice = getEarlyBirdPrice(commercialPricing);

  const [keyInput, setKeyInput] = useState("");
  const [activating, setActivating] = useState(false);

  // Force-lock toggle for testing (Restricted strictly to Admins)
  const [forceLock, setForceLock] = useState<boolean>(() => {
    if (typeof window === "undefined" || !isAdmin) return false;
    const isFreePreview = localStorage.getItem("study-spark-owner-preview-free") === "true";
    const saved = localStorage.getItem("study-spark-force-lock");
    return isFreePreview || saved === "true";
  });

  const effectiveForceLock = isAdmin ? forceLock : false;
  const isPremium = !!isPremiumQuery.data;

  const handleToggleLock = (lock: boolean) => {
    setForceLock(lock);
    try {
      if (lock) {
        localStorage.setItem("study-spark-force-lock", "true");
        localStorage.setItem("study-spark-owner-preview-free", "true");
      } else {
        localStorage.setItem("study-spark-force-lock", "false");
        localStorage.removeItem("study-spark-owner-preview-free");
      }
    } catch {}
    void qc.invalidateQueries({ queryKey: ["premium-status"] });
    toast.info(lock ? "Lock mode enabled (testing student view)" : "Bypassed lock as admin");
  };

  const handleResetTestKey = async () => {
    if (user) {
      localStorage.removeItem(`study_spark_premium_${user.id}`);
      try {
        await supabase
          .from("profiles")
          .update({
            focus_layout: {
              premium_tier: "free",
              premium_expires_at: null,
            },
          } as any)
          .eq("id", user.id);
      } catch {}
    }
    localStorage.setItem("study-spark-force-lock", "true");
    localStorage.setItem("study-spark-owner-preview-free", "true");
    setForceLock(true);
    void qc.invalidateQueries({ queryKey: ["premium-status"] });
    void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
    toast.success("Test key cleared & profile reset to Free Tier! Locked student view active.");
  };

  // Inline activation function
  const handleInlineActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in first to activate your key.");
      return;
    }
    const cleanKey = keyInput.trim().toUpperCase();
    if (cleanKey.length < 15) {
      toast.error("Please enter a valid 16-character key (SPKX-XXXX-XXXX-XXXX-XXXX)");
      return;
    }

    setActivating(true);

    try {
      const session = (await supabase.auth.getSession()).data.session;
      let succeeded = false;
      let expiresAt: string | null = null;
      let tier = "premium";
      let keyPrefix = cleanKey.slice(0, 9) + "…";
      let keyId: string | null = null;
      let keyHash: string | null = null;
      let errorMsg = "";

      // 1. Try server API route
      try {
        const res = await fetch("/api/redeem-key", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
          },
          body: JSON.stringify({ key: cleanKey, userId: user.id }),
        });

        const result = await res.json();
        if (res.ok && result.success) {
          succeeded = true;
          expiresAt = result.expiresAt;
          tier = result.tier || "premium";
          keyPrefix = result.keyPrefix || keyPrefix;
          keyId = result.keyId || null;
          keyHash = result.keyHash || null;
        } else {
          errorMsg = result.error || "";
        }
      } catch (apiErr) {
        console.warn("[PremiumGate] /api/redeem-key network notice:", apiErr);
      }

      // 2. RPC fallback if server endpoint had an issue
      if (!succeeded) {
        try {
          const { data: rpcData, error: rpcErr } = await (supabase.rpc as any)("activate_key", {
            _raw_key: cleanKey,
          });
          if (!rpcErr && rpcData?.success) {
            succeeded = true;
            expiresAt = rpcData.expires_at;
            tier = "premium";
          } else if (rpcData?.error) {
            errorMsg = rpcData.error;
          }
        } catch (rpcCatch) {
          console.warn("[PremiumGate] activate_key RPC fallback notice:", rpcCatch);
        }
      }

      if (!succeeded) {
        toast.error(errorMsg || "Invalid activation key. Please check the code and try again.");
        setActivating(false);
        return;
      }

      // Compute client hash if missing for robust Owner tool association
      let effectiveHash = keyHash;
      if (!effectiveHash && typeof window !== "undefined" && window.crypto?.subtle) {
        try {
          const enc = new TextEncoder().encode(cleanKey);
          const buf = await window.crypto.subtle.digest("SHA-256", enc);
          effectiveHash = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
        } catch {}
      }

      // Authoritative: Save premium status, key ID, key hash, and redemption timestamp in student's profile focus_layout
      try {
        const { data: currentProf } = await supabase.from("profiles").select("focus_layout").eq("id", user.id).maybeSingle();
        const currentFl = (currentProf?.focus_layout && typeof currentProf.focus_layout === "object" ? currentProf.focus_layout : {}) as Record<string, any>;
        await supabase.from("profiles").update({
          focus_layout: {
            ...currentFl,
            premium_tier: tier,
            premium_expires_at: expiresAt,
            premium_key_id: keyId,
            premium_key_hash: effectiveHash,
            premium_redeemed_at: new Date().toISOString(),
            vip_activated_at: new Date().toISOString(),
            vip_key_ref: keyPrefix,
          },
        } as any).eq("id", user.id);
      } catch (profErr) {
        console.warn("[PremiumGate] profile focus_layout update warning:", profErr);
      }

      // Save local cache with verified status
      localStorage.setItem(
        `study_spark_premium_${user.id}`,
        JSON.stringify({
          tier: tier,
          expiresAt: expiresAt,
          keyId: keyId,
          keyHash: effectiveHash,
          keyPrefix: keyPrefix,
          activationKey: cleanKey,
          activatedAt: new Date().toISOString(),
        }),
      );

      playCelebrationFanfare();
      toast.success("🎉 Key Activated! Full Premium access unlocked.");
      setKeyInput("");
      setForceLock(false);
      try {
        localStorage.removeItem("study-spark-force-lock");
        localStorage.removeItem("study-spark-owner-preview-free");
      } catch {}
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
      void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
      void qc.invalidateQueries({ queryKey: ["owner-all-profiles-keys"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to activate key.");
    } finally {
      setActivating(false);
    }
  };

  // Non-blocking verification loader: Prevent premature locked screen flash while checking VIP status
  if (user && (!ready || isPremiumQuery.isLoading)) {
    return (
      <div className="flex flex-col items-center justify-center p-12 rounded-3xl bg-card/60 border border-border/50 text-center space-y-3 min-h-[280px]">
        <div className="size-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
        <p className="text-xs font-semibold text-muted-foreground animate-pulse">
          Verifying your VIP access…
        </p>
      </div>
    );
  }

  // If freemium is explicitly off globally and forceLock is not set
  if (ready && !freemiumEnabled && !effectiveForceLock) {
    return <>{children}</>;
  }

  // If user has active Premium and not forcing lock test
  if (user && isPremium && !effectiveForceLock) {
    return (
      <div className="space-y-2">
        {isAdmin && (
          <div className="flex items-center justify-between rounded-2xl bg-brand/10 border border-brand/20 px-3.5 py-1.5 text-xs">
            <span className="font-bold text-brand flex items-center gap-1.5">
              👑 Owner: Premium Active (Content Unlocked)
            </span>
            <button
              type="button"
              onClick={() => handleToggleLock(true)}
              className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-brand/90 transition"
            >
              Test Locked View (Student Mode)
            </button>
          </div>
        )}
        {children}
      </div>
    );
  }

  // If Admin chose to bypass lock
  if (isAdmin && !effectiveForceLock) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-1.5 text-xs">
          <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <Eye className="size-3.5" /> Owner Mode: Admin Bypass Active
          </span>
          <button
            type="button"
            onClick={() => handleToggleLock(true)}
            className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-amber-700 transition"
          >
            Show Locked Screen
          </button>
        </div>
        {children}
      </div>
    );
  }

  // =========================================================================
  // GATED / LOCKED VIEW: Blurred background + VIP Activation Card
  // =========================================================================
  return (
    <div className="relative overflow-hidden rounded-3xl min-h-[440px] border border-border/80 shadow-sm">
      {/* Admin Floating Control Bar */}
      {isAdmin && (
        <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between rounded-2xl bg-neutral-900/95 backdrop-blur text-neutral-100 px-3.5 py-2 text-xs shadow-md border border-brand/30">
          <span className="font-bold flex items-center gap-1.5 text-accent text-[11px]">
            👑 Owner Mode: Testing Locked Student View
          </span>
          <div className="flex items-center gap-2">
            {isPremium && (
              <button
                type="button"
                onClick={handleResetTestKey}
                className="rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/30"
              >
                Clear Test Key
              </button>
            )}
            <button
              type="button"
              onClick={() => handleToggleLock(false)}
              className="rounded-lg bg-brand px-2.5 py-1 text-[10px] font-black text-white hover:bg-brand/90 shadow-sm"
            >
              Bypass as Admin
            </button>
          </div>
        </div>
      )}

      {/* Tangible Blurred Preview */}
      <div className="pointer-events-none select-none absolute inset-0 overflow-hidden blur-[4px] opacity-35 scale-[0.99] transition-all pt-8">
        {children}
      </div>

      {/* Overlay with VIP Lock Card & Inline Key Input */}
      <div
        className={`relative z-20 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-t from-background/95 via-background/85 to-background/50 backdrop-blur-[2px] min-h-[460px] ${
          isAdmin ? "pt-16" : ""
        }`}
      >
        {onBack && (
          <div className="w-full max-w-md flex justify-start mb-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onBack}
              className="rounded-xl font-bold text-xs gap-1.5 shadow-sm"
            >
              <ArrowLeft className="size-3.5" />
              {backLabel}
            </Button>
          </div>
        )}
        <div className="w-full max-w-md rounded-3xl border-2 border-brand/20 bg-card/95 p-6 shadow-2xl backdrop-blur-md">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-brand text-white shadow-md animate-bounce">
            <Lock className="size-7" />
          </div>

          <div className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-brand mb-1">
            <Crown className="size-3 text-accent" /> Premium Feature Locked
          </div>

          <h3 className="font-display text-2xl font-black text-foreground mt-1">
            Unlock {featureName}
          </h3>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Upgrade for instant VIP access or enter an activation key.
          </p>

          {/* Quick Secure Checkout */}
          <div className="mt-4 space-y-1.5">
            <RazorpayCheckoutButton
              planId="early_bird"
              className="w-full rounded-2xl py-6 font-display text-sm font-black bg-brand hover:bg-brand/90 text-white shadow-lg shadow-brand/25 active:scale-95 transition-transform"
            >
              <Zap className="size-4 mr-2 fill-current text-accent" /> ⚡ Unlock Instant Access — Only ₹{earlyBirdPrice}
            </RazorpayCheckoutButton>
            <p className="text-[10px] text-muted-foreground text-center">
              Instant activation via UPI, GPay, PhonePe, Cards & NetBanking
            </p>
          </div>

          <div className="relative my-3 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative bg-card px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              Or enter activation key
            </div>
          </div>

          {/* Inline Activation Form */}
          <form onSubmit={handleInlineActivate} className="mt-2 space-y-2.5 text-left">
            <label htmlFor="gate-key" className="text-[11px] font-extrabold uppercase tracking-wider text-foreground/80 block">
              Enter Activation Key:
            </label>
            <div className="flex gap-2">
              <input
                id="gate-key"
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(formatKeyInput(e.target.value))}
                placeholder="SPKX-XXXX-XXXX-XXXX-XXXX"
                maxLength={24}
                className="flex-1 rounded-2xl border-2 border-border bg-background px-3.5 py-2.5 text-xs font-mono font-bold tracking-widest text-foreground uppercase outline-none focus:border-brand"
              />
              <Button
                type="submit"
                disabled={activating || keyInput.length < 15}
                className="rounded-2xl bg-brand px-5 py-2.5 text-xs font-extrabold text-brand-foreground shadow-sm hover:bg-brand/90 transition active:scale-95 disabled:opacity-50"
              >
                {activating ? "Checking…" : "Unlock"}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground text-center">
              Keys are generated by the app administrator. Once entered, your account is upgraded instantly.
            </p>
          </form>

          {/* Links & CTA */}
          <div className="mt-4 pt-3 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <Link
              to="/premium"
              className="font-bold text-brand hover:underline inline-flex items-center gap-1"
            >
              Get an activation key <ArrowRight className="size-3" />
            </Link>
            <Link
              to="/support"
              className="text-muted-foreground hover:text-foreground font-semibold"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
export default PremiumGate;
