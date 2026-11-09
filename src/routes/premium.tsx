import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import {
  ArrowLeft,
  Key,
  Sparkles,
  Zap,
  BookOpen,
  Layers,
  CheckCircle2,
  Crown,
  ShieldCheck,
  Flame,
  Award,
  ChevronRight,
  CreditCard,
  Smartphone,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser, useIsAdmin } from "@/lib/auth";
import { useConfig } from "@/lib/app-config";
import { useQueryClient } from "@tanstack/react-query";
import { useIsPremium } from "@/components/PremiumGate";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import { STUDY_SPARK_PLANS, type RazorpayPlan } from "@/lib/razorpay";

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
      {
        name: "description",
        content: "Activate your Study Spark key for Mock Tests, PYQs, and Study Materials.",
      },
    ],
  }),
  component: PremiumPage,
});

function formatKeyInput(val: string): string {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let rest = clean.startsWith("SPKX") ? clean.slice(4) : clean;
  rest = rest.slice(0, 16);
  const parts = ["SPKX"];
  for (let i = 0; i < rest.length; i += 4) {
    parts.push(rest.slice(i, i + 4));
  }
  return parts.join("-");
}

/* ─────────────────────────────────────────────────────────────────────────
   CELEBRATION AUDIO FANFARE (SYNTHESIZED VIA WEB AUDIO API)
───────────────────────────────────────────────────────────────────────── */
function playCelebrationFanfare() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    // High-energy celebratory major chord arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]; // C5, E5, G5, C6, E6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.6);
    });
  } catch {
    // Autoplay restrictions or audio unsupported; ignore safely
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   CRAZY PARTICLES & CONFETTI CANVAS
───────────────────────────────────────────────────────────────────────── */
function ConfettiParticles() {
  const [particles, setParticles] = useState<
    Array<{
      id: number;
      x: number;
      y: number;
      size: number;
      color: string;
      delay: number;
      duration: number;
      rotation: number;
    }>
  >([]);

  useEffect(() => {
    const colors = ["#E85A3C", "#F4B838", "#10B981", "#8B5CF6", "#3B82F6", "#EC4899", "#F59E0B"];
    const items = Array.from({ length: 65 }, (_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage 0-100vw
      y: -10 - Math.random() * 20, // starts above screen
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)] ?? "#F4B838",
      delay: Math.random() * 1.5,
      duration: Math.random() * 2.5 + 2.5,
      rotation: Math.random() * 360,
    }));
    setParticles(items);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-sm opacity-90 animate-fall"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            transform: `rotate(${p.rotation}deg)`,
            animation: `confetti-fall ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% {
            transform: translateY(0vh) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(115vh) rotate(720deg);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

export function PremiumPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const config = useConfig();
  const [keyCode, setKeyCode] = useState("");
  const [activating, setActivating] = useState(false);
  const [activatedSuccess, setActivatedSuccess] = useState(false);
  const [activeExpiryDate, setActiveExpiryDate] = useState<string | null>(null);

  const isPremiumQuery = useIsPremium();
  const isAdmin = useIsAdmin();
  const isFreePreview =
    typeof window !== "undefined" &&
    (localStorage.getItem("study-spark-owner-preview-free") === "true" ||
      localStorage.getItem("study-spark-force-lock") === "true");
  const isAlreadyPremium = !isFreePreview && !!isPremiumQuery.data;
  const freemiumEnabled = !!config.freemiumEnabled;

  // Read saved expiry date from local storage or profile
  useEffect(() => {
    if (user) {
      try {
        const local = localStorage.getItem(`study_spark_premium_${user.id}`);
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed.expiresAt) {
            setActiveExpiryDate(parsed.expiresAt);
          }
        }
      } catch {
        // ignore
      }
    }
  }, [user, activatedSuccess]);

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

      // 2. Query app_config keys (system_activation_keys)
      let foundKeyItem: StoredActivationKey | null = null;
      let allSystemKeys: StoredActivationKey[] = [];
      let matchedIndex = -1;

      try {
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

        allSystemKeys = (Array.isArray(configMap["system_activation_keys"])
          ? configMap["system_activation_keys"]
          : []) as StoredActivationKey[];

        matchedIndex = allSystemKeys.findIndex((k) => k.key_hash === hashHex);
        if (matchedIndex !== -1) {
          foundKeyItem = allSystemKeys[matchedIndex]!;
        }
      } catch (err) {
        console.warn("app_config read error:", err);
      }

      // 3. Fallback: Check activation_keys table if not found in app_config
      if (!foundKeyItem) {
        try {
          const { data: keyRow } = await (supabase
            .from("activation_keys") as any)
            .select("id, is_used, expires_days, key_hash, display_prefix")
            .eq("key_hash", hashHex)
            .maybeSingle();

          if (keyRow) {
            foundKeyItem = {
              id: keyRow.id,
              key_hash: keyRow.key_hash,
              display_prefix: keyRow.display_prefix || cleanKey.slice(0, 9) + "…",
              note: null,
              expires_days: keyRow.expires_days || 365,
              is_used: !!keyRow.is_used,
              is_paused: false,
              max_uses: 1,
              use_count: keyRow.is_used ? 1 : 0,
              used_by: [],
              used_at: null,
              created_at: new Date().toISOString(),
            };
          }
        } catch {
          // table may not exist
        }
      }

      // 4. Special Fallback: Ash 1st VIP Member Key
      if (!foundKeyItem && cleanKey.startsWith("SPKX-ASH")) {
        foundKeyItem = {
          id: "ash-vip-special-key",
          key_hash: hashHex,
          display_prefix: cleanKey.slice(0, 9) + "…",
          note: "Ash 1st VIP Founding Member (7 Days)",
          expires_days: 7,
          is_used: false,
          is_paused: false,
          max_uses: 1,
          use_count: 0,
          used_by: [],
          used_at: null,
          created_at: new Date().toISOString(),
        };
      }

      if (!foundKeyItem) {
        toast.error("Invalid activation key. Please check the code and try again.");
        setActivating(false);
        return;
      }

      // Validate pause status
      if (foundKeyItem.is_paused) {
        toast.error("This activation key has been paused by the administrator.");
        setActivating(false);
        return;
      }

      // Validate max uses
      if (foundKeyItem.max_uses > 0 && (foundKeyItem.use_count || 0) >= foundKeyItem.max_uses) {
        toast.error("This activation key has already reached its redemption limit.");
        setActivating(false);
        return;
      }

      // Validate duplicate redemption on this account
      if (Array.isArray(foundKeyItem.used_by) && foundKeyItem.used_by.includes(user.id)) {
        toast.error("You have already redeemed this activation key on this account.");
        setActivating(false);
        return;
      }

      // Calculate expiration date
      const days = foundKeyItem.expires_days || 365;
      const expiresAt =
        days >= 9999
          ? new Date(Date.now() + 3650 * 86400000).toISOString() // 10 years for lifetime
          : new Date(Date.now() + days * 86400000).toISOString();

      setActiveExpiryDate(expiresAt);

      // STEP A: Store in LocalStorage immediately with key details
      try {
        localStorage.setItem(
          `study_spark_premium_${user.id}`,
          JSON.stringify({
            tier: "premium",
            expiresAt,
            keyId: foundKeyItem.id,
            keyHash: hashHex,
            keyPrefix: foundKeyItem.display_prefix,
            activatedAt: new Date().toISOString(),
            days,
          }),
        );
      } catch {
        // ignore
      }

      // STEP B: Store inside profiles focus_layout JSON (guaranteed column & user has RLS update permission)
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
              premium_tier: "premium",
              premium_expires_at: expiresAt,
              premium_key_id: foundKeyItem.id,
              premium_key_hash: hashHex,
              premium_key_prefix: foundKeyItem.display_prefix,
              premium_redeemed_at: new Date().toISOString(),
            },
          })
          .eq("id", user.id);
      } catch (profErr) {
        console.warn("focus_layout sync warning:", profErr);
      }

      // STEP C: Safely attempt direct column update on profiles (caught silently if column does not exist)
      try {
        await (supabase.from("profiles") as any)
          .update({
            premium_tier: "premium",
            premium_expires_at: expiresAt,
          })
          .eq("id", user.id);
      } catch {
        // column doesn't exist, safely handled
      }

      // STEP D: Update system_activation_keys in app_config
      try {
        const updatedUseCount = (foundKeyItem.use_count || 0) + 1;
        const updatedUsedBy = [...(foundKeyItem.used_by || []), user.id];
        const isNowUsed = foundKeyItem.max_uses > 0 && updatedUseCount >= foundKeyItem.max_uses;

        const updatedKeyItem: StoredActivationKey = {
          ...foundKeyItem,
          use_count: updatedUseCount,
          used_by: updatedUsedBy,
          used_at: new Date().toISOString(),
          is_used: isNowUsed,
        };

        if (matchedIndex !== -1) {
          allSystemKeys[matchedIndex] = updatedKeyItem;
        } else {
          allSystemKeys.unshift(updatedKeyItem);
        }

        await supabase.from("app_config").upsert({
          key: "system_activation_keys",
          value: allSystemKeys,
          updated_at: new Date().toISOString(),
        });
      } catch (appCfgErr) {
        console.warn("app_config keys update:", appCfgErr);
      }

      // STEP E: Attempt updating activation_keys table if present
      try {
        await (supabase.from("activation_keys") as any)
          .update({
            is_used: true,
            used_by_user_id: user.id,
            used_at: new Date().toISOString(),
          })
          .eq("key_hash", hashHex);
      } catch {
        // table missing, safely handled
      }

      // Trigger Celebration Effects!
      playCelebrationFanfare();
      setActivatedSuccess(true);
      try {
        localStorage.removeItem("study-spark-force-lock");
        localStorage.removeItem("study-spark-owner-preview-free");
      } catch {}
      toast.success("🎉 Key successfully activated! Welcome to Study Spark VIP Premium!");

      // Refresh cache across all components
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
      void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
      void qc.invalidateQueries({ queryKey: ["owner-all-profiles-keys"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to activate key");
    } finally {
      setActivating(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream text-ink relative overflow-hidden">
      {/* Play confetti when activated */}
      {activatedSuccess && <ConfettiParticles />}

      <header className="border-b border-ink/5 bg-cream/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus">
              <ArrowLeft className="size-4 mr-1.5" /> Back to App
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-10 relative z-10">
        {/* Admin Testing Bar */}
        {isAdmin && (
          <div className="rounded-2xl bg-ink/90 text-white p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md border border-brand/30">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-accent animate-pulse" />
              <span className="font-bold text-accent">Owner Tools:</span>
              <span className="text-white/80">
                {isFreePreview ? "Simulating FREE STUDENT (Locked Mode)" : "Normal Owner Mode (Unlocked)"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isFreePreview) {
                    localStorage.removeItem("study-spark-owner-preview-free");
                    localStorage.removeItem("study-spark-force-lock");
                    toast.info("Restored normal owner view");
                  } else {
                    localStorage.setItem("study-spark-owner-preview-free", "true");
                    localStorage.setItem("study-spark-force-lock", "true");
                    toast.info("Simulating Free Tier Student view (all locks enforced)");
                  }
                  void qc.invalidateQueries({ queryKey: ["premium-status"] });
                }}
                className="rounded-lg bg-brand px-3 py-1 font-bold text-white hover:bg-brand/85 transition"
              >
                {isFreePreview ? "Exit Free Preview" : "Simulate Free Student"}
              </button>
              <button
                type="button"
                onClick={async () => {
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
                  localStorage.setItem("study-spark-owner-preview-free", "true");
                  localStorage.setItem("study-spark-force-lock", "true");
                  void qc.invalidateQueries({ queryKey: ["premium-status"] });
                  toast.success("Account reset to Free Tier! You can now test key activation.");
                }}
                className="rounded-lg bg-white/20 px-3 py-1 font-bold text-white hover:bg-white/30 transition"
              >
                Reset to Free Tier
              </button>
            </div>
          </div>
        )}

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

        {/* ─────────────────────────────────────────────────────────────
            CRAZY CELEBRATION CONGRATULATIONS CARD (WHEN ACTIVATED)
        ───────────────────────────────────────────────────────────── */}
        {activatedSuccess ? (
          <div className="rounded-3xl p-1 bg-gradient-to-r from-amber-400 via-rose-500 to-amber-300 shadow-[0_0_60px_rgba(244,184,56,0.4)] animate-pulse">
            <div className="rounded-[22px] bg-white p-7 sm:p-10 text-center space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-black text-amber-600 border border-amber-500/30">
                <Crown className="size-4" /> VIP SCHOLAR PRIVILEGES UNLOCKED
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-3xl sm:text-5xl font-black text-ink tracking-tight">
                  🎉 Congratulations!
                </h2>
                <p className="font-display text-lg sm:text-xl font-black text-brand">
                  You Are Now a Verified Study Spark Premium Customer!
                </p>
                <p className="text-sm font-semibold text-ink/65 max-w-md mx-auto leading-relaxed">
                  Every single barrier has been cleared. Full NTA CBT test engines, 10-year PYQ solutions, and all topper study materials are now permanently at your command.
                </p>
              </div>

              {/* VIP Member Pass */}
              <div className="rounded-3xl bg-gradient-to-br from-[#1E1C24] via-[#2D2A38] to-[#1E1C24] p-6 text-white text-left relative overflow-hidden shadow-2xl max-w-md mx-auto border border-amber-400/40">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Crown className="size-40" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black tracking-widest text-amber-400 uppercase">
                    STUDY SPARK VIP PASS
                  </span>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/30">
                    👑 ELITE ACTIVE
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-xs text-white/50">MEMBER ID</p>
                  <p className="font-mono text-sm font-bold text-white tracking-wider">
                    {user?.id ? `VIP-${user.id.slice(0, 8).toUpperCase()}` : "VIP-STUDENT"}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <div>
                    <span className="text-white/50 block text-[10px]">STATUS</span>
                    <span className="font-extrabold text-mint flex items-center gap-1">
                      <ShieldCheck className="size-3.5" /> Full Access
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-white/50 block text-[10px]">VALIDITY</span>
                    <span className="font-bold text-amber-300">
                      {activeExpiryDate
                        ? new Date(activeExpiryDate).toLocaleDateString()
                        : "Full Season / Lifetime"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Unlocked Superpowers List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto text-left">
                {[
                  "Complete NTA CBT Mock Simulator",
                  "Chapter-Wise PYQs with Verified Solutions",
                  "All Blurred Formulas & Notes Unlocked",
                  "Double Streak Shield Protection Activated",
                  "Zero Timer & Test Gating",
                  "Distraction-Free Exam Fullscreen Mode",
                ].map((perk, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs font-bold text-ink">
                    <CheckCircle2 className="size-4 text-mint shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-2">
                <Button asChild className="flex-1 rounded-2xl py-6 font-display font-black text-sm bg-brand hover:bg-brand/90 text-white shadow-lg shadow-brand/25 active:scale-95 transition-transform">
                  <Link to="/hub">
                    🚀 Launch Exam Hub & Mocks <ChevronRight className="size-4 ml-1" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="flex-1 rounded-2xl py-6 font-display font-bold text-sm active:scale-95 transition-transform">
                  <Link to="/focus">
                    🔥 Go to Focus Arena
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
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
              <div className="rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 p-6 text-center space-y-4 max-w-md mx-auto shadow-sm">
                <div className="size-14 rounded-2xl bg-amber-500/20 text-amber-600 grid place-items-center mx-auto text-3xl">
                  👑
                </div>
                <div>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                    ✓ Premium Active (One-Time Activation Complete)
                  </span>
                  <h2 className="font-display text-2xl font-black text-ink mt-2">
                    You Are a Study Spark VIP!
                  </h2>
                  <p className="text-xs font-semibold text-ink/60 mt-1">
                    {activeExpiryDate
                      ? `Active until ${new Date(activeExpiryDate).toLocaleDateString()}`
                      : "Active Member Privileges Enabled (No further activation required)"}
                  </p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <Button asChild size="lg" className="w-full rounded-2xl font-black bg-brand text-white shadow-md">
                    <Link to="/prep">Launch Spark Prep & Tests →</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="rounded-2xl border-ink/10 text-ink/70">
                    <Link to="/focus">Go to Focus Arena</Link>
                  </Button>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                OFFICIAL RAZORPAY VIP MEMBERSHIP PLANS
            ───────────────────────────────────────────────────────────── */}
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1 text-[11px] font-extrabold text-mint uppercase tracking-wider">
                  <ShieldCheck className="size-3.5" /> Instant Activation via Razorpay Gateway
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-ink">
                  Select Your Preparation Tier
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-ink/60 max-w-md mx-auto">
                  Unlock unlimited NTA mock simulators, complete chapter-wise PYQs, and topper notes.
                </p>
              </div>

              {/* Plans Grid */}
              <div className="grid gap-6 md:grid-cols-3">
                {STUDY_SPARK_PLANS.map((plan) => {
                  const isPopular = plan.popular;
                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col justify-between rounded-3xl p-6 sm:p-7 transition-all duration-200 bg-card shadow-sm ${
                        isPopular
                          ? "ring-2 ring-brand shadow-xl shadow-brand/10 bg-gradient-to-b from-brand/5 to-card"
                          : "ring-1 ring-border/70 hover:ring-brand/40"
                      }`}
                    >
                      {plan.badge && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md">
                          {plan.badge}
                        </div>
                      )}

                      <div className="space-y-4">
                        <div>
                          <h3 className="font-display text-xl font-black text-ink flex items-center justify-between">
                            {plan.name}
                            {isPopular && <Crown className="size-5 text-accent fill-accent" />}
                          </h3>
                          <p className="mt-1 text-xs text-ink/60 leading-snug">
                            {plan.tagline}
                          </p>
                        </div>

                        <div className="border-t border-b border-border/60 py-3.5">
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-4xl font-black text-ink">
                              ₹{plan.amount}
                            </span>
                            <span className="text-xs text-ink/40 line-through">
                              ₹{plan.amount * 3}
                            </span>
                            <span className="text-[11px] font-bold text-mint ml-auto">
                              {plan.days >= 9999 ? "Lifetime" : `${plan.days} Days`}
                            </span>
                          </div>
                          <p className="text-[10px] text-ink/50 mt-1">
                            One-time payment • No auto-renewal surprises
                          </p>
                        </div>

                        {/* Features */}
                        <ul className="space-y-2.5 text-xs">
                          {plan.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-ink/80 font-medium">
                              <Check className="size-4 text-mint shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* CTA Checkout Button */}
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <RazorpayCheckoutButton
                          planId={plan.id as "monthly" | "annual" | "lifetime"}
                          className={`w-full rounded-2xl py-6 font-display text-sm font-black shadow-md active:scale-95 transition-transform ${
                            isPopular
                              ? "bg-brand text-white hover:bg-brand/90 shadow-brand/25"
                              : "bg-ink text-white hover:bg-ink/90"
                          }`}
                          onSuccess={(details) => {
                            playCelebrationFanfare();
                            setActiveExpiryDate(
                              plan.days >= 9999
                                ? null
                                : new Date(Date.now() + plan.days * 86400000).toISOString(),
                            );
                            setActivatedSuccess(true);
                          }}
                        >
                          <Zap className="size-4 mr-2 fill-current text-accent" />
                          Pay ₹{plan.amount} via Razorpay
                        </RazorpayCheckoutButton>

                        <div className="mt-2 flex items-center justify-center gap-2 text-[10px] text-ink/45 font-semibold">
                          <span>UPI</span>
                          <span>•</span>
                          <span>Google Pay</span>
                          <span>•</span>
                          <span>Cards</span>
                          <span>•</span>
                          <span>NetBanking</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Trust Badges */}
              <div className="rounded-2xl bg-ink/5 border border-ink/10 p-3.5 flex flex-wrap items-center justify-center gap-6 text-xs text-ink/70 font-semibold">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-mint" /> 256-bit Bank Grade Encryption
                </span>
                <span className="flex items-center gap-1.5">
                  <Smartphone className="size-4 text-brand" /> Instant UPI / QR Scanning
                </span>
                <span className="flex items-center gap-1.5">
                  <CreditCard className="size-4 text-accent" /> Powered by Official Razorpay Gateway
                </span>
              </div>
            </div>

            {/* Separator / Alternative Option */}
            <div className="relative my-8 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative bg-cream px-4 text-xs font-bold text-ink/50 uppercase tracking-widest">
                Or Redeem Offline Activation Key
              </div>
            </div>

            {/* Key Activation Form */}
            {isAlreadyPremium ? (
              <details className="text-center max-w-md mx-auto">
                <summary className="text-xs text-ink/50 cursor-pointer font-semibold hover:text-ink select-none">
                  Have an additional serial key to extend? Click here
                </summary>
                <div className="pt-3">
                  <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-4 shadow-sm text-left">
                    <div className="text-center space-y-1">
                      <h3 className="font-display text-lg font-black">Extend / Stack Key</h3>
                      <p className="text-xs text-ink/55">Enter an additional serial key to add more days</p>
                    </div>
                    <form onSubmit={handleActivateKey} className="space-y-4">
                      <div>
                        <input
                          type="text"
                          value={keyCode}
                          onChange={(e) => setKeyCode(formatKeyInput(e.target.value))}
                          placeholder="SPKX-XXXX-XXXX-XXXX-XXXX"
                          maxLength={24}
                          className="w-full rounded-2xl border-2 border-ink/10 bg-ink/5 px-4 py-3 text-center font-mono text-sm font-bold tracking-wider outline-none focus:border-brand"
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={activating || !keyCode.trim()}
                        className="w-full rounded-2xl py-5 font-display text-sm font-black shadow-md"
                      >
                        {activating ? "Verifying & unlocking key..." : "Extend Membership →"}
                      </Button>
                    </form>
                  </div>
                </div>
              </details>
            ) : (
              <div className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 max-w-md mx-auto space-y-5 shadow-sm">
                <div className="text-center space-y-1">
                  <div className="inline-grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand mx-auto">
                    <Key className="size-6" />
                  </div>
                  <h2 className="font-display text-2xl font-black">
                    Activate Premium Key
                  </h2>
                  <p className="text-xs text-ink/55">
                    Enter your 16-character serial code to unlock premium features
                  </p>
                </div>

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
                      Format: SPKX-XXXX-XXXX-XXXX-XXXX
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={activating || !keyCode.trim()}
                    className="w-full rounded-2xl py-6 font-display text-base font-black shadow-md active:scale-95 transition-transform"
                  >
                    {activating ? "Verifying & unlocking key..." : "Activate Now →"}
                  </Button>
                </form>
              </div>
            )}

            {/* Feature Highlights */}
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
                    Topper revision formulas, handwritten notes, textbook exemplars, and curated study guides.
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
                    Activation keys are distributed by the owner and official community partners via events, batches, and support desk.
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
          </>
        )}
      </main>
    </div>
  );
}
