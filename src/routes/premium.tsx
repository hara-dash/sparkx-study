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
  Copy,
  Download,
  Clock,
  Shield,
  HelpCircle,
  Ghost,
  Brain,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser, useIsAdmin } from "@/lib/auth";
import { useConfig } from "@/lib/app-config";
import { useSparkEconomyConfig } from "@/lib/spark-orbs";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useIsPremium } from "@/components/PremiumGate";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import {
  DEFAULT_COMMERCIAL_CONFIG,
  getCommercialPricingConfig,
  type CommercialPricingConfig,
  type CommercialPlanConfig,
} from "@/lib/razorpay";
import { FormulaSheetsDeck } from "@/components/materials/FormulaSheetsDeck";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/premium" }],
    meta: [
      { title: "SparkX PRO — Official VIP Activation & Pricing" },
      {
        name: "description",
        content: "Get your official SparkX activation key with instant delivery. Early bird offer starting at ₹49 for the first 49 students.",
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
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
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
      x: Math.random() * 100,
      y: -10 - Math.random() * 20,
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

function downloadReceiptFile(keyStr: string, planName: string) {
  const content = `=====================================================
SPARKX STUDY (STUDY SPARK) — OFFICIAL VIP ACTIVATION RECEIPT
=====================================================
Item Purchased: ${planName}
Issued Activation Key: ${keyStr}
Date: ${new Date().toLocaleString()}
Status: ACTIVE & VERIFIED
Payment Gateway: Official Razorpay Standard Checkout
Support Email: studysparkx@yahoo.com
=====================================================
Keep this activation key for your personal records.
Your VIP privileges (NTA Mock CBT, Chapter PYQs, Formula Sheets)
are permanently activated on your account.
Study Smarter with SparkX!
=====================================================`;

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `SparkX_Activation_Key_${keyStr.slice(0, 9)}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function PremiumPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const config = useConfig();
  const { config: economyConfig } = useSparkEconomyConfig();
  const [keyCode, setKeyCode] = useState("");
  const [activating, setActivating] = useState(false);
  const [activatedSuccess, setActivatedSuccess] = useState(false);
  const [activeExpiryDate, setActiveExpiryDate] = useState<string | null>(null);
  const [deliveredKey, setDeliveredKey] = useState<string | null>(null);
  const [copiedDeliveredKey, setCopiedDeliveredKey] = useState(false);
  const [showFormulaVault, setShowFormulaVault] = useState(false);
  const [premiumTab, setPremiumTab] = useState<"features" | "buy" | "support">("buy");

  const isPremiumQuery = useIsPremium();
  const isAdmin = useIsAdmin();
  const isFreePreview =
    typeof window !== "undefined" &&
    (localStorage.getItem("study-spark-owner-preview-free") === "true" ||
      localStorage.getItem("study-spark-force-lock") === "true");
  const isAlreadyPremium = !isFreePreview && !!isPremiumQuery.data;
  const freemiumEnabled = !!config.freemiumEnabled;

  // Load commercial pricing from app_config dynamically
  const commercialQuery = useQuery({
    queryKey: ["app-config-commercial-pricing"],
    queryFn: async () => getCommercialPricingConfig(),
    staleTime: 10_000,
  });

  const commercialConfig: CommercialPricingConfig =
    commercialQuery.data ?? DEFAULT_COMMERCIAL_CONFIG;

  const earlyBirdPlan =
    commercialConfig.plans?.find((p) => p.id === "early_bird") || commercialConfig.plans?.[0];
  const earlyBirdPrice = earlyBirdPlan?.salePrice ?? 49;
  const earlyBirdAnchor = earlyBirdPlan?.anchorPrice ?? 999;

  const spotsLeft = Math.max(
    1,
    commercialConfig.earlyBirdSpotsTotal - commercialConfig.earlyBirdSpotsClaimed,
  );
  const spotsPct = Math.min(
    95,
    Math.round(
      (commercialConfig.earlyBirdSpotsClaimed / commercialConfig.earlyBirdSpotsTotal) * 100,
    ),
  );

  // Read saved expiry date and key from local storage or profile
  useEffect(() => {
    if (user) {
      try {
        const local = localStorage.getItem(`study_spark_premium_${user.id}`);
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed.expiresAt) {
            setActiveExpiryDate(parsed.expiresAt);
          }
          if (parsed.activationKey) {
            setDeliveredKey(parsed.activationKey);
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
        console.warn("[PremiumPage] /api/redeem-key network notice:", apiErr);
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
          console.warn("[PremiumPage] activate_key RPC fallback notice:", rpcCatch);
        }
      }

      if (!succeeded) {
        toast.error(errorMsg || "Invalid activation key. Please check the code or purchase an official key below.");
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
        console.warn("[PremiumPage] profile focus_layout update warning:", profErr);
      }

      setActiveExpiryDate(expiresAt);
      setDeliveredKey(cleanKey);

      try {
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
      } catch {}

      playCelebrationFanfare();
      setActivatedSuccess(true);
      try {
        localStorage.removeItem("study-spark-force-lock");
        localStorage.removeItem("study-spark-owner-preview-free");
      } catch {}
      toast.success("🎉 Key successfully activated! Welcome to SparkX VIP!");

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
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden transition-colors">
      {activatedSuccess && <ConfettiParticles />}

      {/* Top Header */}
      <header className="border-b border-border/60 bg-background/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus">
              <ArrowLeft className="size-4 mr-1.5" /> Back to App
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-10 space-y-8 relative z-10">
        {/* 3-Button Upper Bar: Features | Join Us | Support */}
        <div className="mx-auto flex max-w-md items-center gap-1.5 rounded-2xl border border-border/70 bg-card/90 p-1.5 shadow-sm">
          {(
            [
              { id: "features", label: "Features" },
              { id: "buy", label: "Join Us" },
              { id: "support", label: "Support" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPremiumTab(t.id)}
              className={`flex-1 rounded-xl py-2 text-xs sm:text-sm font-bold transition ${
                premiumTab === t.id
                  ? "bg-brand text-white shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {/* Admin Testing Bar */}
        {isAdmin && (
          <div className="rounded-2xl bg-card text-card-foreground p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md border border-brand/30">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-accent animate-pulse" />
              <span className="font-bold text-accent">Owner Testing Suite:</span>
              <span className="text-muted-foreground font-semibold">
                {isFreePreview ? "Simulating FREE STUDENT (Locks Enforced)" : "Normal Owner Mode (Unlocked)"}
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
                    toast.info("Simulating Free Tier Student view");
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
                  toast.success("Account reset to Free Tier! You can test key checkout.");
                }}
                className="rounded-lg bg-muted px-3 py-1 font-bold text-foreground hover:bg-muted/80 border border-border/60 transition"
              >
                Reset to Free Tier
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            CRAZY CELEBRATION CONGRATULATIONS CARD (WHEN ACTIVATED)
        ───────────────────────────────────────────────────────────── */}
        {activatedSuccess ? (
          <div className="rounded-3xl p-1 bg-gradient-to-r from-amber-400 via-rose-500 to-amber-300 shadow-[0_0_60px_rgba(244,184,56,0.35)] animate-pulse">
            <div className="rounded-[22px] bg-card p-7 sm:p-10 text-center space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-black text-amber-600 border border-amber-500/30">
                <Crown className="size-4" /> VIP SCHOLAR PRIVILEGES UNLOCKED
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-3xl sm:text-5xl font-black text-foreground tracking-tight">
                  🎉 Congratulations!
                </h2>
                <p className="font-display text-lg sm:text-xl font-black text-brand">
                  You Are Now an Official SparkX PRO Customer!
                </p>
                <p className="text-sm font-semibold text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Every single barrier has been cleared. Full NTA CBT test engines, 10-year PYQ solutions, and all topper study materials are now permanently at your command.
                </p>
              </div>

              {/* DELIVERED ACTIVATION KEY BOX */}
              {deliveredKey && (
                <div className="rounded-2xl border-2 border-brand/40 bg-brand/5 dark:bg-brand/10 p-5 max-w-md mx-auto text-left space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-brand flex items-center gap-1.5">
                      <Key className="size-3.5" /> Your Official Serial Key
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      ✓ Auto-Activated
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl bg-card border-2 border-border p-3 font-mono font-black text-base sm:text-lg text-foreground tracking-wider select-all shadow-inner">
                    <span className="truncate">{deliveredKey}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(deliveredKey);
                        setCopiedDeliveredKey(true);
                        toast.success("Activation Key copied to clipboard!");
                        setTimeout(() => setCopiedDeliveredKey(false), 2000);
                      }}
                      className="rounded-lg bg-brand text-white px-3 py-1.5 text-xs font-bold hover:bg-brand/90 transition shrink-0 flex items-center gap-1"
                    >
                      {copiedDeliveredKey ? (
                        <>
                          <Check className="size-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                    <span>Keep key for your records</span>
                    <button
                      type="button"
                      onClick={() => downloadReceiptFile(deliveredKey, "SparkX VIP Key")}
                      className="font-bold text-brand hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="size-3.5" /> Save Receipt (.txt)
                    </button>
                  </div>
                </div>
              )}

              {/* VIP Member Pass Card */}
              <div className="relative mt-8 max-w-md mx-auto">
                <img
                  src="/assets/mascot/mimo_sitting_sticker.png"
                  alt="Sitting Mimo"
                  className="pointer-events-none select-none absolute -top-11 right-5 h-12 sm:h-14 w-auto z-10 drop-shadow-md"
                />
                <div className="rounded-3xl bg-gradient-to-br from-[#1E1C24] via-[#2D2A38] to-[#1E1C24] p-6 text-white text-left relative overflow-hidden shadow-2xl border border-amber-400/40">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Crown className="size-40" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black tracking-widest text-amber-400 uppercase">
                    SPARKX VIP SCHOLAR PASS
                  </span>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/30">
                    👑 ELITE ACTIVE
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-xs text-white/50">MEMBER ID</p>
                  <p className="font-mono text-sm font-bold text-white tracking-wider">
                    {user?.id ? `SPKX-${user.id.slice(0, 8).toUpperCase()}` : "VIP-STUDENT"}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <div>
                    <span className="text-white/50 block text-[10px]">STATUS</span>
                    <span className="font-extrabold text-mint flex items-center gap-1">
                      <ShieldCheck className="size-3.5" /> Full Access Unlocked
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
            {/* ── ASTONISHING SPARKX PRO HERO & LOGO DESIGN ── */}
            <div className="text-center space-y-5 max-w-3xl mx-auto pt-4">
              {/* Glowing SparkX Pro Brand Crest */}
              <div className="inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-amber-500/15 via-brand/15 to-amber-500/15 p-1.5 pr-4 border border-amber-500/30 shadow-md backdrop-blur-md">
                <div className="size-8 rounded-full bg-gradient-to-br from-amber-400 via-brand to-rose-500 grid place-items-center text-white shadow-md">
                  <Zap className="size-4 fill-current animate-pulse" />
                </div>
                <span className="font-display font-black text-xs uppercase tracking-wider bg-gradient-to-r from-amber-600 to-brand bg-clip-text text-transparent">
                  SparkX PRO Suite
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">· 100% Verified Secure</span>
              </div>

              {/* GOAT Value Tagline - No one can beat this price */}
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-purple-500/20 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 border border-amber-500/40 shadow-sm">
                <Crown className="size-3.5 text-amber-600 dark:text-amber-400 animate-bounce" />
                <span>NO ONE CAN BEAT THIS PRICE WITH THIS MUCH FEATURES — THE GOAT PREP SUITE</span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-[1.1]">
                Crack Your Exam. <br />
                <span className="bg-gradient-to-r from-brand via-amber-500 to-rose-500 bg-clip-text text-transparent">
                  Without Limits.
                </span>
              </h1>

              <p className="text-sm sm:text-base font-semibold text-muted-foreground leading-relaxed max-w-xl mx-auto">
                Official NTA CBT Exam Simulators, 21,300+ Spark Engine Precision PYQs with LaTeX Solutions, Tier 1/2/3 Target Vectors, and Complete Study Spark YPT Study Halls.
              </p>
            </div>

            {premiumTab === "buy" && (
              <>
            {/* ── CLEAN EARLY BIRD ACCESS BANNER ── */}
            <div id="premium-sec-buy" className="scroll-mt-24 relative mt-6 sm:mt-8">
              <img
                src="/assets/mascot/mimo_sitting_sticker.png"
                alt="Sitting Mimo"
                className="pointer-events-none select-none absolute -top-11 right-4 sm:-top-14 sm:right-8 h-12 sm:h-16 w-auto z-10 drop-shadow-md"
              />
              <div className="rounded-3xl border border-brand/25 bg-gradient-to-br from-card via-card to-brand/5 p-5 sm:p-6 text-center space-y-2 shadow-sm">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold text-brand uppercase tracking-wider">
                  <Sparkles className="size-3.5" />
                  <span>Early Bird Launch Offer</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-foreground">
                  Unlock SparkX PRO starting at ₹{earlyBirdPrice}
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Instant activation on your account—no waiting, no ads, full access to mock exams, PYQs &amp; AI explanations.
                </p>
              </div>
            </div>

            {/* ── EXCLUSIVE PRO FUTURE FEATURES GUARANTEE ── */}
            <div className="scroll-mt-24 rounded-2xl border-2 border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-brand/5 to-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left shadow-sm">
              <div className="size-12 rounded-2xl bg-amber-500/20 text-amber-500 grid place-items-center shrink-0 text-xl font-bold">
                👑
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="font-display font-black text-sm text-foreground flex items-center justify-center sm:justify-start gap-1.5">
                  SparkX PRO Early Access Promise
                </h4>
                <p className="text-xs text-muted-foreground font-semibold leading-relaxed">
                  {commercialConfig.earlyAccessPromise}
                </p>
              </div>
              <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-black uppercase text-amber-600 dark:text-amber-300 border border-amber-500/40 shrink-0">
                100% FREE UPGRADES
              </span>
            </div>

            {/* Status card if already premium */}
            {isAlreadyPremium && (
              <div className="rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 p-6 text-center space-y-4 max-w-md mx-auto shadow-sm">
                <div className="size-14 rounded-2xl bg-amber-500/20 text-amber-500 grid place-items-center mx-auto text-3xl">
                  👑
                </div>
                <div>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                    ✓ Premium Active
                  </span>
                  <h2 className="font-display text-2xl font-black text-foreground mt-2">
                    You Are a SparkX VIP!
                  </h2>
                  <p className="text-xs font-semibold text-muted-foreground mt-1">
                    {activeExpiryDate
                      ? `Active until ${new Date(activeExpiryDate).toLocaleDateString()}`
                      : "Permanent Member Privileges Active (No Expiry)"}
                  </p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <Button asChild size="lg" className="w-full rounded-2xl font-black bg-brand text-white shadow-md">
                    <Link to="/hub">Launch Exam Hub & Tests →</Link>
                  </Button>
                </div>
              </div>
            )}

            {/* ── THE 3 COMMERCIAL PRICING PLANS (PSYCHOLOGICAL ANCHORING) ── */}
            <div className="space-y-6">
              <div className="text-center space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Select Your SparkX Access Pass
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground max-w-md mx-auto">
                  Instant activation key delivered to your screen immediately upon payment verification.
                </p>
              </div>

              {/* Plans Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {commercialConfig.plans.map((plan) => {
                  const isPopular = plan.popular;
                  const discountPct = Math.round(
                    ((plan.anchorPrice - plan.salePrice) / plan.anchorPrice) * 100,
                  );

                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col justify-between rounded-3xl p-5 sm:p-7 transition-all duration-200 bg-card shadow-sm ${
                        isPopular
                          ? "ring-2 ring-brand shadow-xl shadow-brand/15 bg-gradient-to-b from-brand/5 via-card to-card"
                          : "ring-1 ring-border/80 hover:ring-brand/40"
                      }`}
                    >
                      {plan.badge && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md max-w-[90%] truncate text-center">
                          {plan.badge}
                        </div>
                      )}

                      <div className="space-y-4 pt-1">
                        <div>
                          <div className="flex items-start justify-between gap-2 pr-1">
                            <h3 className="font-display text-xl font-black text-foreground leading-tight">
                              {plan.name}
                            </h3>
                            {isPopular && <Crown className="size-5 text-amber-400 fill-amber-400 shrink-0 mt-0.5" />}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground leading-snug">
                            {plan.tagline}
                          </p>
                        </div>

                        {/* Psychological Anchoring Price Block */}
                        <div className="border-t border-b border-border/60 py-3.5 space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                            <div className="flex items-baseline gap-2 min-w-0">
                              <span className="font-display text-3xl sm:text-4xl font-black text-foreground tracking-tight">
                                ₹{plan.salePrice}
                              </span>
                              {plan.anchorPrice > plan.salePrice && (
                                <span className="text-xs sm:text-sm font-bold text-muted-foreground line-through shrink-0 opacity-70">
                                  ₹{plan.anchorPrice}
                                </span>
                              )}
                            </div>
                            {discountPct > 0 && (
                              <span className="inline-flex items-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                                {discountPct}% OFF
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground font-semibold pt-0.5">
                            <span className="truncate">One-time payment • No recurring charges</span>
                            <span className="font-bold text-brand shrink-0">
                              {plan.days >= 9999 ? "Lifetime" : `${plan.days} Days`}
                            </span>
                          </div>
                        </div>

                        {/* Features List */}
                        <ul className="space-y-2.5 text-xs">
                          {plan.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-foreground/90 font-medium">
                              <Check className="size-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span className="leading-snug">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Razorpay Purchase Button */}
                      <div className="mt-6 pt-4 border-t border-border/50 space-y-2">
                        <RazorpayCheckoutButton
                          plan={plan}
                          className={`w-full rounded-2xl py-5 font-display text-sm font-black shadow-md active:scale-95 transition-transform ${
                            isPopular
                              ? "bg-brand text-white hover:bg-brand/90 shadow-brand/25"
                              : "bg-card border-2 border-brand/40 text-foreground hover:bg-accent/20 dark:bg-muted dark:hover:bg-muted/80"
                          }`}
                          onSuccess={(details) => {
                            if (details.activation_key) {
                              setDeliveredKey(details.activation_key);
                            }
                            playCelebrationFanfare();
                            setActiveExpiryDate(
                              plan.days >= 9999
                                ? null
                                : new Date(Date.now() + plan.days * 86400000).toISOString(),
                            );
                            setActivatedSuccess(true);
                          }}
                        >
                          <Zap className="size-4 mr-1.5 fill-current text-accent shrink-0" />
                          <span className="truncate">Buy Key — ₹{plan.salePrice} (Instant Access)</span>
                        </RazorpayCheckoutButton>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-muted-foreground font-semibold">
                          <span>UPI</span>
                          <span>•</span>
                          <span>GPay</span>
                          <span>•</span>
                          <span>PhonePe</span>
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

              {/* Trust & Guarantee Badges */}
              <div className="rounded-2xl bg-card border border-border/60 p-4 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground font-semibold shadow-sm">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-mint" /> 256-bit Encrypted Checkout
                </span>
                <span className="flex items-center gap-1.5">
                  <Smartphone className="size-4 text-brand" /> Instant UPI QR & Mobile Autopay
                </span>
                <span className="flex items-center gap-1.5">
                  <Key className="size-4 text-accent" /> Key Auto-Delivered On Screen
                </span>
              </div>
            </div>
              </>
            )}

            {premiumTab === "features" && (
            /* ── FEATURE SHOWCASE SECTION (BUILT FOR SERIOUS RANKERS) ── */
            <div className="space-y-6 pt-2">
              <div className="text-center space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Built for Serious Rankers
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground max-w-md mx-auto">
                  Every tool in SparkX PRO is engineered to maximize your score per hour studied.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-brand/10 grid place-items-center text-brand font-bold">
                    <Zap className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">NTA CBT Simulator</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Exact authentic interface matching the actual computer-based tests. Palettes, review tags, sectional timing, and real scoring rules.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-accent/20 grid place-items-center text-accent-foreground font-bold">
                    <BookOpen className="size-5 text-brand" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">10-Year Chapterwise PYQs</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Every past year question cataloged by chapter and topic with verified step-by-step solutions and error analysis.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="size-11 rounded-2xl bg-emerald-500/15 grid place-items-center text-emerald-500 font-bold">
                      <Layers className="size-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground">Formula Vaults & Notes</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      All topper formula sheets, memory maps, and high-yield revision cards for Physics, Chemistry, and Mathematics.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFormulaVault(true)}
                    className="w-full rounded-2xl border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs hover:bg-emerald-500/10 mt-2"
                  >
                    Open Formula Vault ⚡
                  </Button>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-amber-500/15 grid place-items-center text-amber-500 font-bold">
                    <Flame className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">Double Streak Shields</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Never lose your hard-earned study streak due to travel or sickness. Automated streak savers preserve your fire.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-blue-500/15 grid place-items-center text-blue-500 font-bold">
                    <Sparkles className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">24/7 Spark AI Tutor</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Instant step-by-step doubt resolution, conceptual clarity, and custom practice drill generation anytime.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-purple-500/15 grid place-items-center text-purple-500 font-bold">
                    <Crown className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">VIP Scholar Standing</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Custom VIP crown emblem on your profile, priority leaderboards in study circles, and exclusive focus room audio.
                  </p>
                </div>

                {economyConfig.enabled && (
                  <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                    <div className="size-11 rounded-2xl bg-purple-500/15 grid place-items-center text-purple-500 font-bold">
                      <span className="text-xl">🔮</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground">2x Spark Orbs Multiplier</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {economyConfig.avatar_enabled
                        ? "Earn virtual Spark Orbs twice as fast during every focus session. Redeem for streak savers, Spark Avatar models, and rewards in the Bazaar."
                        : "Earn virtual Spark Orbs twice as fast during every focus session. Redeem for streak savers and exclusive rewards in the Bazaar."}
                    </p>
                  </div>
                )}

                {economyConfig.ghost_rival_enabled && (
                  <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                    <div className="size-11 rounded-2xl bg-violet-500/15 grid place-items-center text-violet-400 font-bold">
                      <Ghost className="size-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-foreground">Ghost Study Rival</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Accountability study companion: a ghost desk sits beside you replaying yesterday's study rhythm to challenge your focus.
                    </p>
                  </div>
                )}

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-pink-500/15 grid place-items-center text-pink-500 font-bold">
                    <Brain className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">Smart Study Debrief</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    AI-powered daily analysis assessing your subject distribution, detecting potential burnout, and balancing your revision timetable.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-amber-500/40 bg-gradient-to-b from-amber-500/10 via-card to-card space-y-3">
                  <div className="size-11 rounded-2xl bg-amber-500/20 grid place-items-center text-amber-500 font-bold">
                    <Target className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-1.5">
                    <span>⚡ Spark Engine (Precision PYQ Suite)</span>
                    <span className="text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-black">21.3k PYQs</span>
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    FAISS topic clustering & historical appearance probability (p_appear). Target Tier 1 (120 marks), Tier 2 (240 marks), or Tier 3 (280 marks) with ROI-ranked practice vectors.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-border/60 space-y-3">
                  <div className="size-11 rounded-2xl bg-sky-500/15 grid place-items-center text-sky-500 font-bold">
                    <BookOpen className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">Pro Solving & Mistake Notebook</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Lightning-fast keyboard shortcuts (A for answers, S for LaTeX derivations, B to bookmark), NTA Reduced Syllabus warnings, and re-test mistake queues.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-emerald-500/40 bg-gradient-to-b from-emerald-500/5 via-card to-card space-y-3">
                  <div className="size-11 rounded-2xl bg-emerald-500/20 grid place-items-center text-emerald-500 font-bold">
                    <ShieldCheck className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-1.5">
                    <span>100% Ad-Free Sanctuary</span>
                    <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-black">ZERO ADS</span>
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Zero popup ads, zero sponsored clutter, zero video interruptions. Keep your hyper-focus flow state intact from minute 1 to minute 180.
                  </p>
                </div>

                <div className="rounded-3xl bg-card p-6 ring-1 ring-purple-500/40 bg-gradient-to-b from-purple-500/5 via-card to-card space-y-3">
                  <div className="size-11 rounded-2xl bg-purple-500/20 grid place-items-center text-purple-500 font-bold">
                    <Award className="size-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-1.5">
                    <span>48+ Cool Avatars</span>
                    <span className="text-[10px] bg-purple-500 text-white px-2 py-0.5 rounded-full font-black">MYTHICAL</span>
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Express your grind: unlock 48+ cool handcrafted avatars including Cybernetic Ronin, Obsidian Reaper, and Solar Phoenix Emperor.
                  </p>
                </div>
              </div>

              {/* ── UNBEATABLE VALUE COMPARISON TABLE ── */}
              <div className="rounded-3xl bg-gradient-to-br from-card via-card to-brand/5 border-2 border-brand/20 p-6 sm:p-8 space-y-5 shadow-lg">
                <div className="text-center space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/20">
                    👑 Unrivaled Price-to-Feature Ratio
                  </span>
                  <h3 id="premium-sec-features" className="scroll-mt-24 font-display text-xl sm:text-2xl font-black text-foreground">
                    Why No One Can Beat SparkX PRO
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-lg mx-auto">
                    Compare what other test prep and study apps charge versus our all-in-one early bird student pass.
                  </p>
                </div>

                <div className="w-full overflow-x-auto scrollbar-none">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border/80 text-[11px] font-black text-muted-foreground uppercase">
                        <th className="py-3 px-3">Feature Included</th>
                        <th className="py-3 px-3 text-muted-foreground">Traditional Test Series</th>
                        <th className="py-3 px-3 text-muted-foreground">Standard Timer Apps</th>
                        <th className="py-3 px-3 text-brand font-black bg-brand/10 rounded-t-xl">SparkX PRO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 font-medium">
                      <tr>
                        <td className="py-3 px-3 font-bold text-foreground">21,300+ PYQs & 160 Topic Clusters</td>
                        <td className="py-3 px-3 text-rose-500">₹3,000–₹6,000 extra</td>
                        <td className="py-3 px-3 text-muted-foreground">❌ Not Available</td>
                        <td className="py-3 px-3 text-emerald-500 font-bold bg-brand/5">✓ Included Full Access</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-bold text-foreground">NTA CBT Full Test Simulators</td>
                        <td className="py-3 px-3 text-rose-500">₹4,000/yr</td>
                        <td className="py-3 px-3 text-muted-foreground">❌ Not Available</td>
                        <td className="py-3 px-3 text-emerald-500 font-bold bg-brand/5">✓ Included Full Access</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-bold text-foreground">24/7 Spark AI Doubt Solver</td>
                        <td className="py-3 px-3 text-rose-500">₹999/mo</td>
                        <td className="py-3 px-3 text-muted-foreground">❌ Not Available</td>
                        <td className="py-3 px-3 text-emerald-500 font-bold bg-brand/5">✓ Unlimited AI Tutor</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-bold text-foreground">Ghost Study Peer & Rhythms</td>
                        <td className="py-3 px-3 text-muted-foreground">❌ None</td>
                        <td className="py-3 px-3 text-rose-500">₹499/mo</td>
                        <td className="py-3 px-3 text-emerald-500 font-bold bg-brand/5">✓ Included Built-in</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-bold text-foreground">100% Ad-Free & Zero Distractions</td>
                        <td className="py-3 px-3 text-amber-500">Partial</td>
                        <td className="py-3 px-3 text-rose-500">Banner Ads</td>
                        <td className="py-3 px-3 text-emerald-500 font-bold bg-brand/5">✓ 100% Ad-Free</td>
                      </tr>
                      <tr className="border-t-2 border-brand/30 bg-muted/20 font-black">
                        <td className="py-3.5 px-3 text-sm text-foreground">Total Annual Cost</td>
                        <td className="py-3.5 px-3 text-sm text-rose-600 line-through">₹8,000–₹12,000</td>
                        <td className="py-3.5 px-3 text-sm text-rose-600 line-through">₹2,400+</td>
                        <td className="py-3.5 px-3 text-base text-brand font-black bg-brand/15 rounded-b-xl">
                          Starting at ₹{earlyBirdPrice} <span className="text-[10px] text-muted-foreground font-normal">(Launch Pass)</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            )}

            {premiumTab === "buy" && (
              <>
            {/* ── OFFLINE ACTIVATION KEY REDEMPTION (COLLAPSIBLE / ACCORDION) ── */}
            <div className="relative my-10 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative bg-background px-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                Have An Offline Voucher Code?
              </div>
            </div>

            <div className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 max-w-md mx-auto space-y-4 shadow-sm">
              <div className="text-center space-y-1">
                <div className="inline-grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand mx-auto">
                  <Key className="size-6" />
                </div>
                <h3 className="font-display text-xl font-black text-foreground">
                  Redeem Serial Key
                </h3>
                <p className="text-xs text-muted-foreground">
                  Purchased offline or received an event voucher? Enter your 16-character code below:
                </p>
              </div>

              <form onSubmit={handleActivateKey} className="space-y-4 pt-1">
                <div>
                  <input
                    type="text"
                    value={keyCode}
                    onChange={(e) => setKeyCode(formatKeyInput(e.target.value))}
                    placeholder="SPKX-XXXX-XXXX-XXXX-XXXX"
                    maxLength={24}
                    className="w-full rounded-2xl border-2 border-border bg-card px-4 py-3.5 text-center font-mono text-base font-bold tracking-wider outline-none focus:border-brand text-foreground"
                  />
                  <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
                    Format: SPKX-XXXX-XXXX-XXXX-XXXX
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={activating || !keyCode.trim()}
                  className="w-full rounded-2xl py-6 font-display text-sm font-black shadow-md active:scale-95 transition-transform"
                >
                  {activating ? "Verifying & Unlocking..." : "Activate Offline Key →"}
                </Button>
              </form>
            </div>
              </>
            )}

            {premiumTab === "support" && (
              <div className="space-y-6 max-w-2xl mx-auto">
                {/* Modern Customer Support Card */}
                <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card to-brand/5 p-6 sm:p-8 shadow-sm space-y-5">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold text-brand">
                      Priority Student Support
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-black text-foreground">
                      Need help with payment or activation?
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      If your PRO access didn&apos;t unlock right after paying, or you need help with an activation key, reach us in one tap and we&apos;ll resolve it immediately.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button asChild className="h-11 rounded-2xl font-bold">
                      <Link to="/support">Open Support Center →</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-2xl font-semibold">
                      <a href="mailto:studysparkx@yahoo.com?subject=SparkX%20PRO%20Activation%20Support">
                        Email studysparkx@yahoo.com
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Clean FAQ */}
                <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 space-y-4 text-sm">
                  <h3 className="font-display text-lg font-bold text-foreground">Frequently Asked Questions</h3>
                  <div className="divide-y divide-border/50 space-y-3">
                    <div className="pt-1">
                      <p className="font-semibold text-foreground">How do I receive my access after payment?</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Your account is upgraded automatically the moment Razorpay confirms your payment, and your activation key is also shown on screen.
                      </p>
                    </div>
                    <div className="pt-3">
                      <p className="font-semibold text-foreground">Is the ₹{earlyBirdPrice} early bird price permanent?</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Yes — early bird pricing is locked in for launch students before standard rates apply.
                      </p>
                    </div>
                    <div className="pt-3">
                      <p className="font-semibold text-foreground">What does the PRO early access guarantee mean?</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        SparkX PRO members get all upcoming AI tools, syllabus updates, and mock question banks at no extra cost.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <Dialog open={showFormulaVault} onOpenChange={setShowFormulaVault}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
            <DialogHeader className="sr-only">
              <DialogTitle>Formula Sheets & Revision Vault</DialogTitle>
            </DialogHeader>
            <FormulaSheetsDeck />
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
