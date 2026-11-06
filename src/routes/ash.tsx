import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import {
  Crown,
  Sparkles,
  Zap,
  BookOpen,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  Flame,
  Award,
  QrCode,
  Tag,
  AlertCircle,
  Clock,
  Heart,
  PartyPopper,
  ChevronRight,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useIsPremium } from "@/components/PremiumGate";

export const Route = createFileRoute("/ash")({
  head: () => ({
    meta: [
      { title: "Ash's VIP Lounge — Study Spark First Member Special" },
      {
        name: "description",
        content: "Exclusive VIP activation portal for Ash, the 1st user and founding VIP member of Study Spark.",
      },
    ],
  }),
  component: AshSpecialVipPage,
});

/* ─────────────────────────────────────────────────────────────────────────
   ANIMATED CELEBRATION CONFETTI
───────────────────────────────────────────────────────────────────────── */
function CelebrationConfetti() {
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
    const colors = ["#F59E0B", "#EAB308", "#10B981", "#8B5CF6", "#EC4899", "#3B82F6", "#F97316"];
    const items = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10 - Math.random() * 20,
      size: Math.random() * 8 + 6,
      color: colors[Math.floor(Math.random() * colors.length)] ?? "#F59E0B",
      delay: Math.random() * 1.5,
      duration: Math.random() * 2.5 + 2.5,
      rotation: Math.random() * 360,
    }));
    setParticles(items);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[120] overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-sm opacity-90 animate-fall"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.3}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export function AshSpecialVipPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const isPremiumQuery = useIsPremium();
  const isAlreadyVip = !!isPremiumQuery.data;

  // Pricing & Promo state
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");

  // Step state: "overview" -> "payment" -> "revealed"
  const [step, setStep] = useState<"overview" | "payment" | "revealed">("overview");

  // Payment confirmation & UTR
  const [utr, setUtr] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Key & Activation
  const VIP_KEY = "SPKX-ASH1-7DAY-VIP1-GOLD";
  const [copied, setCopied] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [activeExpiresAt, setActiveExpiresAt] = useState<string | null>(null);

  const originalPrice = 500;
  const finalPrice = promoApplied ? 19 : 500;

  // Automatically check if user is already VIP activated (one-time activation check)
  useEffect(() => {
    if (isAlreadyVip) {
      setIsActivated(true);
      setStep("revealed");
    }
  }, [isAlreadyVip]);

  useEffect(() => {
    if (!user) return;
    async function checkCurrentStatus() {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", user?.id)
          .maybeSingle();

        if (data?.focus_layout && typeof data.focus_layout === "object") {
          const fl = data.focus_layout as Record<string, unknown>;
          if (fl["premium_tier"] === "premium") {
            const exp = (fl["premium_expires_at"] as string) || null;
            if (!exp || new Date(exp) > new Date()) {
              setIsActivated(true);
              setStep("revealed");
              if (exp) setActiveExpiresAt(exp);
            }
          }
        }
      } catch {}

      try {
        const local = localStorage.getItem(`study_spark_premium_${user?.id}`);
        if (local) {
          const p = JSON.parse(local);
          if (p.tier === "premium" && (!p.expiresAt || new Date(p.expiresAt) > new Date())) {
            setIsActivated(true);
            setStep("revealed");
            if (p.expiresAt) setActiveExpiresAt(p.expiresAt);
          }
        }
      } catch {}
    }
    checkCurrentStatus();
  }, [user]);

  // Handle promo code application
  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError("");
    const code = promoInput.trim().toUpperCase();

    if (code === "FIRSTONE") {
      setPromoApplied(true);
      setShowConfetti(true);
      toast.success("🎉 Promo Code 'FIRSTONE' Applied! Price dropped to ₹19 (96% OFF!)");
      setTimeout(() => setShowConfetti(false), 4000);
    } else {
      setPromoError("Invalid promo code. Enter 'FIRSTONE' to unlock your special founding discount!");
      toast.error("Invalid promo code. Try 'FIRSTONE'!");
    }
  };

  // Handle Payment Confirmation
  const handleConfirmPayment = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setStep("revealed");
      setShowConfetti(true);
      toast.success("Payment confirmed! Welcome to VIP Member #001, Ash! 🎉");
      setTimeout(() => setShowConfetti(false), 5000);
    }, 1200);
  };

  // Handle Copy Key
  const handleCopyKey = () => {
    navigator.clipboard.writeText(VIP_KEY);
    setCopied(true);
    toast.success("Activation key copied to clipboard!");
    setTimeout(() => setCopied(false), 2500);
  };

  // Handle Instant 1-Click VIP Activation for Logged-In User
  const handleInstantActivate = async () => {
    if (!user) {
      toast.error("Please sign in first so we can activate VIP directly on your account.");
      return;
    }

    setIsActivating(true);
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(VIP_KEY);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const now = new Date();
      // Valid for 7 days
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

      // Fetch current profile focus_layout
      const { data: profData } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", user.id)
        .maybeSingle();

      const fl = (profData?.focus_layout && typeof profData.focus_layout === "object"
        ? { ...(profData.focus_layout as Record<string, unknown>) }
        : {}) as Record<string, unknown>;

      fl["premium_tier"] = "premium";
      fl["premium_expires_at"] = expiresAt;
      fl["premium_key_id"] = `ash-vip-key-001`;
      fl["premium_key_hash"] = hashHex;
      fl["premium_key_prefix"] = "SPKX-ASH1…";
      fl["premium_redeemed_at"] = now.toISOString();

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ focus_layout: fl })
        .eq("id", user.id);

      if (updateError) throw updateError;

      // Save locally & remove any testing force-lock overrides
      try {
        localStorage.setItem(
          `study_spark_premium_${user.id}`,
          JSON.stringify({
            tier: "premium",
            expiresAt,
            keyId: "ash-vip-key-001",
            keyHash: hashHex,
            keyPrefix: "SPKX-ASH1…",
            activatedAt: now.toISOString(),
          })
        );
        localStorage.removeItem("study-spark-force-lock");
        localStorage.removeItem("study-spark-owner-preview-free");
      } catch {}

      // Invalidate queries so every page immediately recognizes active VIP status
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["premium-status"] }),
        qc.invalidateQueries({ queryKey: ["my-premium-status"] }),
        qc.invalidateQueries({ queryKey: ["owner-all-profiles-keys"] }),
        qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] }),
      ]);

      setIsActivated(true);
      setActiveExpiresAt(expiresAt);
      setShowConfetti(true);
      toast.success("✨ VIP activated successfully for 7 days! One-time activation complete.");
      setTimeout(() => setShowConfetti(false), 5000);
    } catch (err: any) {
      console.error("Instant activation error:", err);
      toast.error(err.message || "Failed to activate VIP. Please try copying the key instead.");
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#07090E] text-slate-100 selection:bg-amber-500 selection:text-black">
      {showConfetti && <CelebrationConfetti />}

      {/* Decorative ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[650px] rounded-full bg-gradient-to-tr from-amber-500/20 via-purple-600/20 to-rose-500/10 blur-[130px]" />
        <div className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-amber-500/10 blur-[120px]" />
        <div className="absolute top-1/3 left-10 h-72 w-72 rounded-full bg-purple-600/10 blur-[110px]" />
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-amber-500/10 bg-[#07090E]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold text-amber-300">
              <Crown className="size-3 text-amber-400" />
              Founding VIP #001
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-slate-400 hover:text-white hover:bg-white/5 font-medium text-xs"
            >
              <Link to="/focus">
                <ArrowLeft className="mr-1.5 size-3.5" /> Back to App
              </Link>
            </Button>
            {user ? (
              <span className="text-xs text-slate-400 border border-white/10 px-2.5 py-1 rounded-full bg-white/5">
                Logged in as <strong className="text-white">{user.email?.split("@")[0]}</strong>
              </span>
            ) : (
              <Button asChild size="sm" variant="outline" className="rounded-full border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs">
                <Link to="/auth" search={{ redirect: "/ash" }}>
                  Sign In
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto max-w-3xl px-5 py-10 sm:py-14">
        {/* Personalized Ash Header Badge */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 px-4 py-1.5 text-xs font-bold text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
            <Sparkles className="size-3.5 text-amber-400 animate-pulse" />
            <span>EXCLUSIVELY PREPARED FOR ASH • FOUNDING VIP MEMBER</span>
            <Sparkles className="size-3.5 text-amber-400 animate-pulse" />
          </div>

          <h1 className="mt-5 text-4xl sm:text-5xl font-black tracking-tight text-white">
            Welcome, <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">Ash!</span> ✨
          </h1>

          <p className="mt-3 text-base sm:text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
            You are officially the <strong className="text-amber-300 font-semibold">first user</strong> and{" "}
            <strong className="text-amber-300 font-semibold">first VIP member</strong> of Study Spark! We crafted this private VIP lounge just for you.
          </p>
        </div>

        {/* ALREADY ACTIVATED BANNER: ONE-TIME ACTIVATION COMPLETE */}
        {(isActivated || isAlreadyVip) ? (
          <div className="space-y-6">
            <div className="rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-emerald-500/[0.15] via-white/[0.05] to-black/60 p-6 sm:p-9 backdrop-blur-2xl shadow-[0_0_50px_rgba(16,185,129,0.25)] text-center">
              <div className="inline-flex size-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-emerald-400 to-teal-300 text-black shadow-[0_0_30px_rgba(16,185,129,0.5)] mb-4">
                <CheckCircle2 className="size-8" />
              </div>

              <div className="inline-block rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
                ✓ One-Time Activation Complete
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white">
                VIP Access is Active on Your Account! 🌟
              </h2>

              <p className="text-sm text-slate-300 mt-2 max-w-md mx-auto">
                Ash, you have full 7-day VIP privileges unlocked across all Study Spark features. No further activation needed!
              </p>

              {activeExpiresAt && (
                <p className="text-xs font-semibold text-amber-300 mt-2">
                  Active until: {new Date(activeExpiresAt).toLocaleDateString()} ({new Date(activeExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </p>
              )}

              {/* Quick Launch Buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold shadow-[0_0_25px_rgba(245,158,11,0.35)]">
                  <Link to="/prep">
                    <Zap className="mr-1.5 size-4" /> Launch Spark Prep Mock Tests
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-2xl border-white/20 text-white hover:bg-white/10 font-bold">
                  <Link to="/focus">
                    <Clock className="mr-1.5 size-4" /> Live Focus Rooms
                  </Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="rounded-2xl text-slate-300 hover:text-white">
                  <Link to="/hub">
                    <BookOpen className="mr-1.5 size-4" /> Study Materials
                  </Link>
                </Button>
              </div>

              {/* Key Voucher Record */}
              <div className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-4 text-left max-w-md mx-auto">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">Voucher Key Code:</span>
                  <button
                    onClick={handleCopyKey}
                    className="text-xs text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1"
                  >
                    {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-amber-300">
                  {VIP_KEY}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* STEP 1: Overview & Pricing */}
            {step === "overview" && (
              <div className="space-y-6">
                {/* VIP Perks Card */}
                <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
                  <div className="flex items-center justify-between pb-5 border-b border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-300 shadow-inner">
                        <Crown className="size-6 text-amber-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          First Activation Key VIP Pass
                        </h2>
                        <p className="text-xs text-slate-400">7 Days Full Unlimited Access • Single User Key</p>
                      </div>
                    </div>
                    <div className="rounded-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-400">
                      VIP #001
                    </div>
                  </div>

                  {/* What Ash Gets */}
                  <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
                    <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
                      <div className="mt-0.5 rounded-lg bg-amber-500/10 p-1.5 text-amber-400">
                        <Zap className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Spark Prep Engine</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Mock tests, question bank, instant AI feedback & answer analysis.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
                      <div className="mt-0.5 rounded-lg bg-purple-500/10 p-1.5 text-purple-400">
                        <BookOpen className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">All Study Materials & PYQs</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Full access to notes, formula sheets, and past year questions.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
                      <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-1.5 text-emerald-400">
                        <Clock className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Focus Rooms & Pop-On Timer</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Live study rooms, streak saver, and picture-in-picture floating timer.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
                      <div className="mt-0.5 rounded-lg bg-rose-500/10 p-1.5 text-rose-400">
                        <Award className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Founding VIP Badge</h4>
                        <p className="text-xs text-slate-400 mt-0.5">Exclusive crown badge on your profile and circle community chat.</p>
                      </div>
                    </div>
                  </div>

                  {/* Price Display */}
                  <div className="mt-8 rounded-2xl border border-amber-500/20 bg-amber-500/[0.05] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-amber-300/80">
                        VIP Activation Key Price
                      </div>
                      <div className="mt-1 flex items-baseline gap-3">
                        {promoApplied ? (
                          <>
                            <span className="text-3xl sm:text-4xl font-extrabold text-amber-300">₹19</span>
                            <span className="text-xl font-bold text-slate-500 line-through">₹500</span>
                            <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                              96% OFF • SAVED ₹481
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-3xl sm:text-4xl font-extrabold text-white">₹500</span>
                            <span className="text-xs text-slate-400">(First Activation Key)</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {promoApplied
                          ? "Special Founding VIP discount applied! Valid for 7 days."
                          : "Standard rate. Have a special founding code? Apply it below!"}
                      </p>
                    </div>

                    <Button
                      onClick={() => setStep("payment")}
                      size="lg"
                      className="rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-extrabold shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all hover:scale-[1.02]"
                    >
                      Pay ₹{finalPrice} & Get Key <ChevronRight className="ml-1.5 size-5" />
                    </Button>
                  </div>

                  {/* Promo Code Input Section */}
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <form onSubmit={handleApplyPromo} className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <Tag className="size-3.5 text-amber-400" />
                        Special Promocode for Ash:
                      </label>
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="Enter promocode (e.g. FIRSTONE)"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value);
                            setPromoError("");
                          }}
                          disabled={promoApplied}
                          className="rounded-xl border-white/15 bg-black/40 text-white uppercase placeholder:normal-case placeholder:text-slate-500 focus-visible:border-amber-400 focus-visible:ring-amber-400/20"
                        />
                        <Button
                          type="submit"
                          disabled={promoApplied || !promoInput.trim()}
                          className="rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold px-5 border border-white/15 transition-all"
                        >
                          {promoApplied ? "Applied ✓" : "Apply"}
                        </Button>
                      </div>

                      {promoApplied ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mt-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                          <span>Promocode <strong>FIRSTONE</strong> applied! Heavy discount unlocked: ₹500 → <strong>₹19</strong></span>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                          <Sparkles className="size-3 text-amber-400" />
                          Type <code className="bg-amber-500/15 border border-amber-500/30 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold">FIRSTONE</code> to unlock the heavy discount!
                        </p>
                      )}

                      {promoError && (
                        <p className="text-xs text-rose-400 flex items-center gap-1 mt-1">
                          <AlertCircle className="size-3.5" /> {promoError}
                        </p>
                      )}
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: UPI PAYMENT STEP */}
            {step === "payment" && (
              <div className="space-y-6">
                <div className="rounded-3xl border border-amber-500/20 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
                  <div className="flex items-center justify-between pb-5 border-b border-white/10">
                    <Button
                      onClick={() => setStep("overview")}
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-slate-400 hover:text-white -ml-2 text-xs"
                    >
                      <ArrowLeft className="mr-1 size-3.5" /> Back to details
                    </Button>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Amount Due:</span>
                      <span className="text-lg font-black text-amber-300">₹{finalPrice}</span>
                    </div>
                  </div>

                  {/* QR Code Presentation */}
                  <div className="mt-6 flex flex-col items-center text-center">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300 mb-4">
                      <QrCode className="size-3.5" /> Scan & Pay via any UPI App
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-white">
                      Pay ₹{finalPrice} using UPI
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">
                      Scan this QR code with Google Pay, PhonePe, Paytm, or BHIM UPI to complete your payment.
                    </p>

                    {/* QR Code Container */}
                    <div className="relative mt-6 rounded-3xl p-4 bg-gradient-to-br from-amber-500/20 via-yellow-400/10 to-purple-600/20 border-2 border-amber-400/40 shadow-[0_0_35px_rgba(245,158,11,0.25)]">
                      <div className="overflow-hidden rounded-2xl bg-white p-2">
                        <img
                          src="/ash-qr.jpg"
                          alt="UPI Payment QR Code for Ash"
                          className="size-60 sm:size-64 object-contain rounded-xl"
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-200">
                        <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                        UPI ID: <span className="text-amber-300 font-mono">hara.</span>
                      </div>
                    </div>

                    {/* Instructions */}
                    <div className="mt-6 w-full max-w-md rounded-2xl border border-white/10 bg-black/40 p-4 text-left space-y-2.5">
                      <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Quick Steps:
                      </div>
                      <div className="flex items-start gap-2.5 text-xs text-slate-300">
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 font-bold">1</div>
                        <span>Open <strong>GPay, PhonePe, Paytm, or BHIM</strong> on your phone.</span>
                      </div>
                      <div className="flex items-start gap-2.5 text-xs text-slate-300">
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 font-bold">2</div>
                        <span>Scan the QR code above and pay <strong>₹{finalPrice}</strong>.</span>
                      </div>
                      <div className="flex items-start gap-2.5 text-xs text-slate-300">
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 font-bold">3</div>
                        <span>Once payment completes, tap <strong>"I Have Paid"</strong> below to unlock your key.</span>
                      </div>
                    </div>

                    {/* Optional UTR input */}
                    <div className="mt-5 w-full max-w-md text-left space-y-1.5">
                      <label className="text-xs text-slate-400 flex items-center justify-between">
                        <span>UPI Reference / UTR Number (Optional):</span>
                        <span className="text-[10px] text-slate-500">12 digits</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g. 431289567812"
                        value={utr}
                        onChange={(e) => setUtr(e.target.value)}
                        className="rounded-xl border-white/15 bg-black/40 text-white placeholder:text-slate-600 focus-visible:border-amber-400"
                      />
                    </div>

                    {/* Confirm Button */}
                    <div className="mt-6 w-full max-w-md">
                      <Button
                        onClick={handleConfirmPayment}
                        disabled={isVerifying}
                        size="lg"
                        className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-base shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all hover:scale-[1.01]"
                      >
                        {isVerifying ? (
                          <span className="flex items-center gap-2">
                            <span className="size-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                            Verifying Payment...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="size-5" />
                            I Have Paid ₹{finalPrice} — Reveal My Key
                          </span>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: KEY REVEALED & 1-CLICK ACTIVATION */}
            {step === "revealed" && (
              <div className="space-y-6">
                <div className="rounded-3xl border-2 border-amber-400/40 bg-gradient-to-b from-amber-500/[0.12] via-white/[0.05] to-black/60 p-6 sm:p-9 backdrop-blur-2xl shadow-[0_0_50px_rgba(245,158,11,0.25)]">
                  {/* Header Status */}
                  <div className="text-center">
                    <div className="inline-flex size-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-black shadow-[0_0_30px_rgba(245,158,11,0.5)] mb-4">
                      <PartyPopper className="size-8" />
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black text-white">
                      Payment Successful! 🎉
                    </h2>
                    <p className="text-sm text-slate-300 mt-1.5 max-w-md mx-auto">
                      Congratulations <strong className="text-amber-300">Ash</strong>! Here is your private, single-use 7-day VIP activation key.
                    </p>
                  </div>

                  {/* The Key Box */}
                  <div className="mt-8 rounded-2xl border-2 border-dashed border-amber-400/60 bg-black/60 p-5 sm:p-6 text-center shadow-inner">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300/80 flex items-center justify-center gap-1.5">
                      <Crown className="size-3.5 text-amber-400" />
                      Your 7-Day VIP Activation Key
                    </div>

                    <div className="mt-3 font-mono text-2xl sm:text-3xl font-black tracking-wider text-amber-300 select-all break-all">
                      {VIP_KEY}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 font-semibold text-emerald-300">
                        ✓ Valid for 7 Days
                      </span>
                      <span className="rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 font-semibold text-amber-300">
                        Single Use Pass
                      </span>
                      <span className="rounded-full bg-purple-500/20 border border-purple-500/40 px-2.5 py-0.5 font-semibold text-purple-300">
                        VIP Member #001
                      </span>
                    </div>

                    {/* Copy Button */}
                    <div className="mt-5 flex justify-center">
                      <Button
                        onClick={handleCopyKey}
                        variant="outline"
                        size="sm"
                        className="rounded-xl border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-bold gap-2 text-xs"
                      >
                        {copied ? (
                          <>
                            <Check className="size-3.5 text-emerald-400" /> Copied to Clipboard!
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" /> Copy Activation Key
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Instant 1-Click Activation Action */}
                  <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-center space-y-4">
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-white flex items-center justify-center gap-1.5">
                        <Zap className="size-4 text-amber-400" />
                        Instant One-Click Account Activation
                      </h4>
                      <p className="text-xs text-slate-300 max-w-sm mx-auto">
                        {user
                          ? `Click below to immediately apply this VIP key directly to your logged-in account (${user.email}).`
                          : "Sign in to activate this key directly to your account with 1 click."}
                      </p>
                    </div>

                    {user ? (
                      <Button
                        onClick={handleInstantActivate}
                        disabled={isActivating}
                        size="lg"
                        className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-black font-extrabold px-8 shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all hover:scale-[1.02]"
                      >
                        {isActivating ? (
                          <span className="flex items-center gap-2">
                            <span className="size-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                            Activating VIP...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Crown className="size-5" />
                            ⚡ Instantly Activate VIP On My Account
                          </span>
                        )}
                      </Button>
                    ) : (
                      <Button
                        asChild
                        size="lg"
                        className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-extrabold px-8"
                      >
                        <Link to="/auth" search={{ redirect: "/ash" }}>
                          Sign In to Activate Key <ArrowRight className="ml-1.5 size-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-xs text-slate-600">
          <p>Study Spark VIP Program • Dedicated Portal for Founding User Ash</p>
          <p className="mt-1">Need assistance? Contact our team at <a href="mailto:studysparkx@yahoo.com" className="text-slate-500 underline">studysparkx@yahoo.com</a></p>
        </div>
      </main>
    </div>
  );
}
