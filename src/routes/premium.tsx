import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, Key, Sparkles, Zap, BookOpen, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useConfig } from "@/lib/app-config";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface StoredActivationKey {
  id: string;
  key_hash: string;
  display_prefix: string;
  note: string | null;
  expires_days: number;
  is_used: boolean;
  is_paused?: boolean;
  max_uses: number;
  use_count: number;
  used_by: string[];
  used_at: string | null;
  created_at: string;
}

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Study Spark Premium — Unlock Your Full Potential" },
      { name: "description", content: "Activate your Study Spark key for Mock Tests, PYQs, and Study Materials." },
    ],
  }),
  component: PremiumPage,
});

function formatKeyInput(val: string): string {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  // Format as SPKX-XXXX-XXXX-XXXX-XXXX
  let rest = clean.startsWith("SPKX") ? clean.slice(4) : clean;
  rest = rest.slice(0, 16);
  const parts = ["SPKX"];
  for (let i = 0; i < rest.length; i += 4) {
    parts.push(rest.slice(i, i + 4));
  }
  return parts.join("-");
}

export function PremiumPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const config = useConfig();
  const [keyCode, setKeyCode] = useState("");
  const [activating, setActivating] = useState(false);
  const [activatedSuccess, setActivatedSuccess] = useState(false);

  const profile = useQuery({
    queryKey: ["my-premium-status", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("premium_tier, premium_expires_at")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  const isAlreadyPremium =
    profile.data?.premium_tier === "premium" &&
    (!profile.data?.premium_expires_at || new Date(profile.data.premium_expires_at) > new Date());

  const freemiumEnabled = !!config.freemiumEnabled;

  async function handleActivateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in first to activate your key.");
      return;
    }
    const cleanKey = keyCode.trim().toUpperCase();
    if (cleanKey.length < 15) {
      toast.error("Please enter a valid activation key (e.g. SPKX-ABCD-1234-EFGH-5678)");
      return;
    }

    setActivating(true);

    try {
      // 1. Calculate SHA-256 of the key
      const encoder = new TextEncoder();
      const data = encoder.encode(cleanKey);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      // 2. Check app_config keys (system_activation_keys)
      const { data: configData } = await supabase
        .from("app_config")
        .select("key,value")
        .in("key", ["system_activation_keys", "keys_global_paused"]);

      const configMap = Object.fromEntries((configData ?? []).map((r) => [r.key, r.value]));

      if (configMap["keys_global_paused"] === true) {
        toast.error("Key activation is temporarily paused by the administrator.");
        setActivating(false);
        return;
      }

      const systemKeys = (Array.isArray(configMap["system_activation_keys"])
        ? configMap["system_activation_keys"]
        : []) as StoredActivationKey[];

      const matchedKeyIndex = systemKeys.findIndex((k) => k.key_hash === hashHex);

      if (matchedKeyIndex !== -1) {
        const keyItem = systemKeys[matchedKeyIndex]!;

        if (keyItem.is_paused) {
          toast.error("This activation key has been paused by the administrator.");
          setActivating(false);
          return;
        }

        if (keyItem.max_uses > 0 && (keyItem.use_count || 0) >= keyItem.max_uses) {
          toast.error("This activation key has reached its maximum redemption limit.");
          setActivating(false);
          return;
        }

        if (Array.isArray(keyItem.used_by) && keyItem.used_by.includes(user.id)) {
          toast.error("You have already redeemed this activation key on this account.");
          setActivating(false);
          return;
        }

        const days = keyItem.expires_days || 365;
        const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

        // Update profile
        const { error: profErr } = await supabase
          .from("profiles")
          .update({
            premium_tier: "premium",
            premium_expires_at: expiresAt,
          })
          .eq("id", user.id);
        if (profErr) throw profErr;

        // Update key record in system_activation_keys
        const updatedUseCount = (keyItem.use_count || 0) + 1;
        const updatedUsedBy = [...(keyItem.used_by || []), user.id];
        const isNowUsed = keyItem.max_uses > 0 && updatedUseCount >= keyItem.max_uses;

        const updatedKeyItem: StoredActivationKey = {
          ...keyItem,
          use_count: updatedUseCount,
          used_by: updatedUsedBy,
          used_at: new Date().toISOString(),
          is_used: isNowUsed,
        };

        const updatedSystemKeys = [...systemKeys];
        updatedSystemKeys[matchedKeyIndex] = updatedKeyItem;

        await supabase.from("app_config").upsert({
          key: "system_activation_keys",
          value: updatedSystemKeys,
          updated_at: new Date().toISOString(),
        });

        // Also try updating activation_keys table if it exists
        try {
          await supabase
            .from("activation_keys")
            .update({
              is_used: true,
              used_by_user_id: user.id,
              used_at: new Date().toISOString(),
            })
            .eq("key_hash", hashHex);
        } catch {
          // ignore table error
        }

        setActivatedSuccess(true);
        toast.success("🎉 Key activated! Welcome to Study Spark Premium!");
        void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
        void qc.invalidateQueries({ queryKey: ["premium-status"] });
        return;
      }

      // 3. Fallback: check activation_keys table in Postgres
      try {
        const { data: keyRow, error: fetchErr } = await supabase
          .from("activation_keys")
          .select("id, is_used, expires_days")
          .eq("key_hash", hashHex)
          .maybeSingle();

        if (!fetchErr && keyRow) {
          if (keyRow.is_used) {
            toast.error("This activation key has already been redeemed.");
            setActivating(false);
            return;
          }

          const days = keyRow.expires_days || 365;
          const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

          await supabase
            .from("activation_keys")
            .update({
              is_used: true,
              used_by_user_id: user.id,
              used_at: new Date().toISOString(),
            })
            .eq("id", keyRow.id);

          await supabase
            .from("profiles")
            .update({
              premium_tier: "premium",
              premium_expires_at: expiresAt,
            })
            .eq("id", user.id);

          setActivatedSuccess(true);
          toast.success("🎉 Key activated! Welcome to Study Spark Premium!");
          void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
          void qc.invalidateQueries({ queryKey: ["premium-status"] });
          return;
        }
      } catch {
        // Table doesn't exist
      }

      toast.error("Invalid activation key. Please check and try again.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to activate key");
    } finally {
      setActivating(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b border-ink/5 bg-cream/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus"><ArrowLeft className="size-4 mr-1.5" /> Back to App</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12 space-y-12">
        {/* Banner if freemium is currently OFF */}
        {!freemiumEnabled && (
          <div className="rounded-3xl bg-mint/15 border-2 border-mint/30 p-5 text-center">
            <p className="font-display text-base font-black text-ink">
              ✨ Free Beta Access Active
            </p>
            <p className="mt-1 text-xs font-semibold text-ink/70">
              All Study Spark features (including Mock Tests, PYQs, and Study Materials) are currently unlocked and free for all users!
            </p>
          </div>
        )}

        {/* Hero */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-1.5 text-xs font-black text-brand">
            <Sparkles className="size-4" /> Elevate Your Preparation
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight leading-tight">
            Study Smarter. <br />
            <span className="text-brand">No Boundaries.</span>
          </h1>
          <p className="text-base font-semibold text-ink/65 leading-relaxed">
            Get complete access to official NTA mock simulators, categorized past year papers (PYQs), and comprehensive chapter-wise study materials.
          </p>
        </div>

        {/* Status card if already premium */}
        {isAlreadyPremium && (
          <div className="rounded-3xl bg-brand/10 border-2 border-brand/20 p-6 text-center space-y-2 max-w-md mx-auto">
            <div className="text-3xl">⭐</div>
            <h2 className="font-display text-xl font-black text-brand">
              You Have Study Spark Premium!
            </h2>
            <p className="text-xs font-semibold text-ink/60">
              {profile.data?.premium_expires_at
                ? `Active until ${new Date(profile.data.premium_expires_at).toLocaleDateString()}`
                : "Lifetime Active Status"}
            </p>
          </div>
        )}

        {/* Key Activation Form */}
        {!isAlreadyPremium && (
          <div className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 max-w-md mx-auto space-y-5 shadow-sm">
            <div className="text-center space-y-1">
              <div className="inline-grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand mx-auto">
                <Key className="size-6" />
              </div>
              <h2 className="font-display text-2xl font-black">Activate Premium Key</h2>
              <p className="text-xs text-ink/55">
                Enter your serial code to unlock premium features
              </p>
            </div>

            {activatedSuccess ? (
              <div className="text-center space-y-3 py-4">
                <div className="text-4xl">🎉</div>
                <h3 className="font-display text-xl font-black text-brand">Access Unlocked!</h3>
                <p className="text-xs text-ink/60">
                  Your account has been granted full Premium access.
                </p>
                <Button asChild className="rounded-2xl font-black w-full">
                  <Link to="/hub">Go to Exam Hub →</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleActivateKey} className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={keyCode}
                    onChange={(e) => setKeyCode(formatKeyInput(e.target.value))}
                    placeholder="SPKX-XXXX-XXXX-XXXX-XXXX"
                    maxLength={24}
                    className="w-full rounded-2xl border-2 border-ink/10 bg-ink/5 px-4 py-3.5 text-center font-mono text-base font-bold tracking-wider outline-none focus:border-brand"
                  />
                  <p className="mt-1.5 text-center text-[11px] text-ink/40">
                    Keys are provided by the Study Spark team or partners.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={activating || !keyCode.trim()}
                  className="w-full rounded-2xl py-6 font-display text-base font-black shadow-md active:scale-95 transition-transform"
                >
                  {activating ? "Verifying key..." : "Activate Now →"}
                </Button>
              </form>
            )}
          </div>
        )}

        {/* Feature Comparison */}
        <div className="space-y-6">
          <h2 className="text-center font-display text-2xl font-black">
            What You Get with Premium
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
              <div className="size-10 rounded-2xl bg-brand/10 grid place-items-center text-brand font-bold">
                <Zap className="size-5" />
              </div>
              <h3 className="font-display text-lg font-bold">NTA Simulator Tests</h3>
              <p className="text-xs text-ink/65 leading-relaxed">
                Full-length real exam interface with palette navigation, mark for review, timer sync, and authentic scoring.
              </p>
            </div>

            <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
              <div className="size-10 rounded-2xl bg-accent/20 grid place-items-center text-ink font-bold">
                <BookOpen className="size-5" />
              </div>
              <h3 className="font-display text-lg font-bold">Chapter-Wise PYQs</h3>
              <p className="text-xs text-ink/65 leading-relaxed">
                Decade of authentic past papers sorted chapter by chapter with solutions, answer keys, and difficulty filters.
              </p>
            </div>

            <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
              <div className="size-10 rounded-2xl bg-mint/20 grid place-items-center text-mint font-bold">
                <Layers className="size-5" />
              </div>
              <h3 className="font-display text-lg font-bold">Comprehensive Materials</h3>
              <p className="text-xs text-ink/65 leading-relaxed">
                Topper revision formulas, handwritten notes, textbook exemplars, and curated Telegram study guides.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 space-y-4 max-w-2xl mx-auto text-sm">
          <h3 className="font-display text-xl font-bold">Frequently Asked Questions</h3>
          <div className="space-y-3">
            <div>
              <p className="font-bold text-ink">How do I get an activation key?</p>
              <p className="text-xs text-ink/65 mt-0.5">
                Activation keys are distributed by the owner and official community partners via WhatsApp, Instagram, and events.
              </p>
            </div>
            <div>
              <p className="font-bold text-ink">Can I transfer or share my key?</p>
              <p className="text-xs text-ink/65 mt-0.5">
                Keys are single-use and tied to your account upon activation.
              </p>
            </div>
            <div>
              <p className="font-bold text-ink">What happens if freemium mode is turned off?</p>
              <p className="text-xs text-ink/65 mt-0.5">
                Whenever freemium mode is off, all features remain available to every user completely free!
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
