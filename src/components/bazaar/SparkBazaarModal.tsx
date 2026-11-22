import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Crown,
  Shield,
  Sparkles,
  Lock,
  ShoppingCart,
  RefreshCw,
  Check,
  ArrowRight,
  Coins,
  Palette,
  CheckCircle2,
  BookOpen,
  Coffee,
  Moon,
} from "lucide-react";
import {
  useSparkOrbs,
  useSparkEconomyConfig,
  SURVIVAL_ITEMS,
  getEffectiveBazaarPrice,
  getEffectiveOrbPackages,
  type BazaarItem,
  type OrbPackage,
  initiateOrbPurchase,
} from "@/lib/spark-orbs";
import {
  STUDYICON_MODELS,
  type StudyiconCategory,
  type StudyiconModel,
  type StudyiconModelId,
  type StudyiconPose,
  DEFAULT_STUDYICON_MODEL,
} from "@/components/studyicon/StudyiconModels";
import { StudyiconRenderer } from "@/components/studyicon/StudyiconRenderer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { equipStudyiconModel } from "@/lib/live-study-presence";

// ─── Tab Definitions ────────────────────────────────────────────────
interface BazaarTab {
  key: string;
  label: string;
  icon: typeof Coins;
  badge?: string;
}

const TABS: BazaarTab[] = [
  { key: "buy", label: "Orb Packs", icon: Coins, badge: "Instant UPI" },
  { key: "models", label: "Avatars & Desks", icon: Palette, badge: `${STUDYICON_MODELS.length}` },
  { key: "survival", label: "Streak Shields", icon: Shield, badge: "Vault" },
];

// ─── Component ──────────────────────────────────────────────────────
interface SparkBazaarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
  initialTab?: string;
}

export function SparkBazaarModal({
  open,
  onOpenChange,
  userId,
  isPro,
  initialTab = "buy",
}: SparkBazaarModalProps) {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (open && initialTab) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const [modelCategory, setModelCategory] = useState<"All" | StudyiconCategory>("All");
  const { balance, spendOrbs, hasItem, isOwner, setUnlimitedOwnerOrbs } = useSparkOrbs(userId);
  const { config: economyConfig } = useSparkEconomyConfig();
  const [purchasingPkgId, setPurchasingPkgId] = useState<string | null>(null);
  const [isEquippingModelId, setIsEquippingModelId] = useState<string | null>(null);
  const [previewModelId, setPreviewModelId] = useState<StudyiconModelId>(DEFAULT_STUDYICON_MODEL);
  const [previewPose, setPreviewPose] = useState<StudyiconPose>("studying");

  // Fetch current equipped model & streak shield count
  const profileQuery = useQuery({
    queryKey: ["profile-equipped-model", userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .maybeSingle();
      return data;
    },
    enabled: Boolean(userId) && economyConfig.enabled,
  });

  if (!economyConfig.enabled) return null;

  const visibleTabs = economyConfig.avatar_enabled
    ? TABS
    : TABS.filter((t) => t.key !== "models");
  const resolvedTab =
    !economyConfig.avatar_enabled && activeTab === "models" ? "buy" : activeTab;

  const focusLayout = (profileQuery.data?.focus_layout as any) || {};
  const equippedModelId =
    (focusLayout?.studyicon_model as string) || DEFAULT_STUDYICON_MODEL;
  const userShields = typeof focusLayout?.streak_shields === "number" ? focusLayout.streak_shields : 1;

  const activePreviewModel =
    STUDYICON_MODELS.find((m) => m.id === previewModelId) ||
    STUDYICON_MODELS.find((m) => m.id === equippedModelId) ||
    STUDYICON_MODELS[0];

  const handleUnlockItem = async (item: BazaarItem) => {
    const cost = getEffectiveBazaarPrice(item.id, item.orbCost, economyConfig);
    const success = await spendOrbs(cost, item.label, item.id);
    if (success && item.id === "streak_saver_shield" && userId) {
      try {
        const { data: pData } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", userId)
          .maybeSingle();
        const fl = (pData?.focus_layout as any) || {};
        const curShields = typeof fl.streak_shields === "number" ? fl.streak_shields : 1;
        const newShields = Math.min(3, curShields + 1);
        await supabase
          .from("profiles")
          .update({ focus_layout: { ...fl, streak_shields: newShields } })
          .eq("id", userId);
        try {
          localStorage.setItem(`spark_shields_${userId}`, String(newShields));
        } catch {}
        void qc.invalidateQueries({ queryKey: ["my-server-stats", userId] });
        void qc.invalidateQueries({ queryKey: ["stats", userId] });
        void qc.invalidateQueries({ queryKey: ["profile-equipped-model", userId] });
        toast.success(`🛡️ Streak Saver Shield deposited in your vault! (${newShields}/3)`);
      } catch (e) {
        console.error("Could not increment streak shield:", e);
      }
    }
  };

  const handleUnlockModel = async (model: StudyiconModel) => {
    if (model.proOnly && !isPro && !isOwner) {
      toast.error("This companion is exclusive to SparkX Pro members!");
      return;
    }
    const cost = getEffectiveBazaarPrice(`studyicon_${model.id}`, model.orbCost, economyConfig);
    const success = await spendOrbs(cost, `Unlock ${model.name}`, `studyicon_${model.id}`);
    if (success) {
      // Auto-equip once unlocked!
      await handleEquipModel(model.id, model.name);
    }
  };

  const handleEquipModel = async (modelId: StudyiconModelId, modelName: string) => {
    if (!userId) return;
    setIsEquippingModelId(modelId);
    try {
      await equipStudyiconModel(userId, modelId, qc);
      toast.success(`Equipped ${modelName}! Active in circle focus rooms.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to equip model");
    } finally {
      setIsEquippingModelId(null);
    }
  };

  const handleBuyPackage = async (pkg: OrbPackage) => {
    setPurchasingPkgId(pkg.id);
    try {
      await initiateOrbPurchase({
        pkg,
        ...(userId ? { userId } : {}),
        isOwner,
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: ["spark-orbs", userId] });
          void qc.invalidateQueries({ queryKey: ["spark_orbs", userId] });
        },
      });
    } finally {
      setPurchasingPkgId(null);
    }
  };

  const orbPackages = getEffectiveOrbPackages(economyConfig);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col bg-zinc-950/95 border border-purple-500/30 shadow-[0_20px_70px_-10px_rgba(168,85,247,0.25)] rounded-3xl p-4 sm:p-6 backdrop-blur-2xl text-foreground">
        {/* Specular Top Hairline Accent */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-500/60 to-transparent pointer-events-none" />
        {/* Ambient Cosmic Violet Orb Glow behind Header */}
        <div className="absolute -top-24 -left-24 size-64 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />

        {/* ── Header & Precision Reactive Orb Balance HUD ───────────────── */}
        <DialogHeader className="shrink-0 space-y-2.5 pb-3 border-b border-zinc-800/80 relative z-10">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground flex-wrap">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/25 to-indigo-500/20 border border-purple-500/40 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.25)]">
                <Sparkles className="size-4.5" />
              </span>
              <div>
                <h3 className="text-xl font-black tracking-tight leading-none text-foreground font-display flex items-center gap-2">
                  Spark Orbs Bazaar
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-400/90 bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-full">
                    Store
                  </span>
                </h3>
                <p className="text-[11px] font-semibold text-zinc-400 mt-1">
                  Ambience, Avatars & Cosmic Collectibles
                </p>
              </div>
            </div>

            {/* Precision Reactive Orb Balance HUD with Quick Top-Up */}
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-zinc-900/90 border border-purple-500/40 px-3.5 py-1.5 shadow-[0_0_15px_rgba(168,85,247,0.15)]">
                <span className="size-2 rounded-full bg-purple-400 animate-pulse" />
                <span className="font-mono text-xs font-black text-purple-200 tabular-nums">
                  🔮 {isOwner ? "999,999 (👑 Owner)" : `${balance.toLocaleString()} Orbs`}
                </span>
                {resolvedTab !== "buy" && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("buy")}
                    className="ml-0.5 text-[10px] font-black uppercase tracking-wider text-purple-300 hover:text-white bg-purple-500/25 hover:bg-purple-600 px-2 py-0.5 rounded-full transition-colors cursor-pointer flex items-center gap-0.5"
                  >
                    + Top Up
                  </button>
                )}
              </div>

              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-xs font-bold text-amber-400 shadow-xs">
                  <Crown className="size-3.5" />
                  VIP Pro
                </span>
              )}
            </div>
          </DialogTitle>

          {/* Owner Test Mode Ribbon */}
          {isOwner && (
            <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 px-3 py-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-purple-300 flex items-center gap-1.5">
                👑 Owner Testing Active: Unlimited Orbs Enabled
              </span>
              <button
                type="button"
                onClick={setUnlimitedOwnerOrbs}
                className="font-black text-[11px] bg-purple-600 hover:bg-purple-500 text-white px-2.5 py-0.5 rounded-lg transition active:scale-95 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="size-3" />
                Refill 999,999 🔮
              </button>
            </div>
          )}
        </DialogHeader>

        {/* ── Unified Modern Segmented Tabs Bar ──────────────────────────── */}
        <div className="shrink-0 py-2">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-zinc-900/80 border border-zinc-800/80">
            {visibleTabs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = resolvedTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`
                    relative rounded-xl py-2 px-2 text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer
                    ${
                      isActive
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.35)]"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                    }
                  `}
                >
                  <TabIcon className="size-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.2 rounded-full hidden sm:inline-block ${
                        isActive
                          ? "bg-black/30 text-purple-200"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Content Panes ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-4 pt-1">
          {/* TAB 1: BUY ORB PACKS */}
          {resolvedTab === "buy" ? (
            <div className="space-y-4 py-1">
              <div className="text-center space-y-1 pt-1">
                <p className="font-display text-sm font-black text-foreground">
                  Top-Up Orb Packs — Zero Subscriptions
                </p>
                <p className="text-xs text-zinc-400 max-w-lg mx-auto">
                  Top up pocket Orbs to safeguard streaks, unlock companions, and customize desks.
                  <span className="block text-[11px] text-purple-300 font-semibold mt-0.5">
                    💡 Free Orbs are earned naturally every day through focus streaks & study milestones!
                  </span>
                </p>
              </div>

              {/* Tiered Plasma INR Packs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {orbPackages.map((pkg) => {
                  const effectivePrice = (pkg.priceInRs / pkg.orbs).toFixed(2);
                  return (
                    <div
                      key={pkg.id}
                      className={`relative rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all hover:shadow-lg ${
                        pkg.popular
                          ? "bg-gradient-to-b from-purple-950/50 via-zinc-900/90 to-zinc-950 border-amber-500/70 ring-1 ring-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
                          : "bg-zinc-900/70 border-zinc-800/90 hover:border-purple-500/50"
                      }`}
                    >
                      {pkg.badge && (
                        <span
                          className={`absolute -top-2.5 right-4 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm ${
                            pkg.popular
                              ? "bg-gradient-to-r from-amber-500 to-purple-600 shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                              : "bg-purple-600"
                          }`}
                        >
                          {pkg.badge}
                        </span>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-display font-extrabold text-foreground text-sm flex items-center gap-1.5">
                            {pkg.name}
                          </span>
                          <span className="font-mono text-base font-black text-purple-300 tabular-nums">
                            🔮 {pkg.orbs.toLocaleString()}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {pkg.description}
                        </p>

                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="rounded-md bg-zinc-800/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                            ₹{effectivePrice} / Orb
                          </span>
                          {pkg.bonusOrbs > 0 && (
                            <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-400">
                              +{pkg.bonusOrbs} Bonus Free
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
                        <div>
                          <span className="text-[11px] text-zinc-400 font-semibold">Total: </span>
                          <span className="font-display font-black text-base text-foreground">
                            ₹{pkg.priceInRs}
                          </span>
                        </div>

                        <Button
                          size="sm"
                          disabled={purchasingPkgId === pkg.id}
                          onClick={() => handleBuyPackage(pkg)}
                          className={`rounded-xl text-xs font-black gap-1.5 cursor-pointer transition active:scale-95 ${
                            isOwner
                              ? "bg-amber-600 hover:bg-amber-500 text-white"
                              : pkg.popular
                              ? "bg-gradient-to-r from-amber-500 via-orange-500 to-purple-600 hover:from-amber-600 hover:to-purple-700 text-white shadow-md shadow-orange-500/20"
                              : "bg-purple-600 hover:bg-purple-500 text-white shadow-sm"
                          }`}
                        >
                          {purchasingPkgId === pkg.id ? (
                            "Processing..."
                          ) : isOwner ? (
                            "👑 Free Mint (Owner)"
                          ) : (
                            <>
                              <ShoppingCart className="size-3.5" />
                              Get for ₹{pkg.priceInRs}
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* UPI & Payment Trust Badges */}
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5 text-center space-y-2">
                <div className="flex items-center justify-center gap-3 text-xs font-bold text-zinc-300 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> 1-Tap Instant UPI
                  </span>
                  <span>•</span>
                  <span>Google Pay</span>
                  <span>•</span>
                  <span>PhonePe</span>
                  <span>•</span>
                  <span>Paytm</span>
                  <span>•</span>
                  <span>Cards / NetBanking</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  🔒 Encrypted and powered by Razorpay. Zero recurring charges or auto-renewals.
                </p>
              </div>
            </div>
          ) : resolvedTab === "models" ? (
            /* TAB 2: STUDYICON MODELS WITH LIVE HOLOGRAPHIC PEDESTAL & POSE PREVIEW */
            <div className="space-y-4 py-1">
              {/* True Holographic Inspection Pedestal with Live Pose Switcher */}
              {activePreviewModel && (
                <div className="relative overflow-hidden rounded-3xl border border-purple-500/40 bg-gradient-to-b from-purple-950/40 via-zinc-900/90 to-zinc-950 p-5 shadow-[0_10px_35px_rgba(147,51,234,0.2)]">
                  {/* Holographic perspective glow behind companion */}
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/15 via-transparent to-transparent pointer-events-none" />

                  <div className="flex flex-col sm:flex-row items-center gap-5 relative z-10">
                    {/* Floating Avatar Stage with ambient glow and live pose preview */}
                    <div className="relative flex flex-col items-center">
                      <div className="relative grid size-32 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-purple-500/15 to-transparent border border-purple-500/30 shadow-inner">
                        <div className="absolute inset-0 rounded-2xl bg-purple-500/20 blur-xl pointer-events-none animate-pulse" />
                        <div className="relative z-10 scale-125">
                          <StudyiconRenderer
                            modelId={activePreviewModel.id}
                            pose={previewPose}
                            size="avatar"
                          />
                        </div>
                        <div className="absolute bottom-1.5 inset-x-4 h-2 rounded-full bg-purple-500/40 blur-xs" />
                      </div>

                      {/* Live Pose Switcher Pills */}
                      <div className="flex items-center gap-1 mt-2.5 bg-zinc-900/90 border border-zinc-800 rounded-full p-0.5 shadow-sm">
                        <button
                          type="button"
                          onClick={() => setPreviewPose("studying")}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black transition cursor-pointer flex items-center gap-1 ${
                            previewPose === "studying"
                              ? "bg-purple-600 text-white"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                          title="Preview Studying Animation"
                        >
                          <BookOpen className="size-2.5" /> Study
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewPose("break")}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black transition cursor-pointer flex items-center gap-1 ${
                            previewPose === "break"
                              ? "bg-purple-600 text-white"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                          title="Preview Break Animation"
                        >
                          <Coffee className="size-2.5" /> Break
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewPose("sleeping")}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black transition cursor-pointer flex items-center gap-1 ${
                            previewPose === "sleeping"
                              ? "bg-purple-600 text-white"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                          title="Preview Sleep Animation"
                        >
                          <Moon className="size-2.5" /> Sleep
                        </button>
                      </div>
                    </div>

                    {/* Companion Details & Smart Action Bar */}
                    <div className="space-y-2 min-w-0 flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-2.5 py-0.5 text-[10px] font-black text-purple-300 uppercase tracking-wider">
                          {activePreviewModel.category}
                        </span>
                        <span className="rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300">
                          🪵 {activePreviewModel.deskStyle}
                        </span>
                        {activePreviewModel.proOnly && (
                          <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black text-amber-400 flex items-center gap-1">
                            <Crown className="size-2.5" /> VIP Pro Exclusive
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-black text-foreground">
                        {activePreviewModel.name}
                      </h3>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {activePreviewModel.description}
                      </p>

                      <div className="pt-1 flex items-center justify-center sm:justify-start gap-3">
                        {equippedModelId === activePreviewModel.id ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-black text-brand bg-brand/10 border border-brand/30 px-3.5 py-1.5 rounded-xl">
                            <Check className="size-3.5" /> Currently Active in Study Hall
                          </span>
                        ) : hasItem(`studyicon_${activePreviewModel.id}`) ||
                          (activePreviewModel.proOnly && isPro) ||
                          isOwner ||
                          activePreviewModel.orbCost === 0 ? (
                          <Button
                            size="sm"
                            disabled={isEquippingModelId === activePreviewModel.id}
                            onClick={() =>
                              handleEquipModel(activePreviewModel.id, activePreviewModel.name)
                            }
                            className="rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground font-black text-xs cursor-pointer shadow-md"
                          >
                            {isEquippingModelId === activePreviewModel.id
                              ? "Equipping..."
                              : "Equip to Study Hall"}
                          </Button>
                        ) : activePreviewModel.proOnly && !isPro && !isOwner ? (
                          <Link
                            to="/premium"
                            className="rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-black text-xs px-3.5 py-1.5 cursor-pointer shadow-md flex items-center gap-1.5"
                          >
                            <Crown className="size-3.5" /> Get VIP Pro to Unlock
                          </Link>
                        ) : balance >=
                          getEffectiveBazaarPrice(
                            `studyicon_${activePreviewModel.id}`,
                            activePreviewModel.orbCost,
                            economyConfig
                          ) || isOwner ? (
                          <Button
                            size="sm"
                            onClick={() => handleUnlockModel(activePreviewModel)}
                            className="rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs cursor-pointer shadow-md shadow-purple-600/30"
                          >
                            {isOwner
                              ? "👑 Free Unlock (Owner)"
                              : `Unlock for ${getEffectiveBazaarPrice(
                                  `studyicon_${activePreviewModel.id}`,
                                  activePreviewModel.orbCost,
                                  economyConfig
                                )} Orbs 🔮`}
                          </Button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveTab("buy")}
                            className="rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-purple-500/40 text-purple-300 font-black text-xs px-3.5 py-1.5 cursor-pointer flex items-center gap-1.5"
                          >
                            Need{" "}
                            {getEffectiveBazaarPrice(
                              `studyicon_${activePreviewModel.id}`,
                              activePreviewModel.orbCost,
                              economyConfig
                            ) - balance}{" "}
                            More Orbs → Top Up
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Growth", "Wuxia", "Fantasy", "Cute", "Anime", "Neon"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setModelCategory(cat)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer ${
                        modelCategory === cat
                          ? "border-purple-500 bg-purple-500/20 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.2)]"
                          : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                      }`}
                    >
                      {cat === "All" ? `All (${STUDYICON_MODELS.length})` : cat}
                    </button>
                  )
                )}
              </div>

              {/* Companion Catalog Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(modelCategory === "All"
                  ? STUDYICON_MODELS
                  : STUDYICON_MODELS.filter((m) => m.category === modelCategory)
                ).map((model) => {
                  const effectiveCost = getEffectiveBazaarPrice(
                    `studyicon_${model.id}`,
                    model.orbCost,
                    economyConfig
                  );
                  const isOwned =
                    effectiveCost === 0 ||
                    hasItem(`studyicon_${model.id}`) ||
                    (model.proOnly && isPro) ||
                    isOwner;
                  const isEquipped = equippedModelId === model.id;
                  const isSelected = activePreviewModel?.id === model.id;
                  const proLocked = model.proOnly && !isPro && !isOwner;
                  const canAfford = balance >= effectiveCost;

                  return (
                    <div
                      key={model.id}
                      onClick={() => setPreviewModelId(model.id)}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition cursor-pointer ${
                        isSelected
                          ? "bg-purple-950/30 border-purple-500 ring-2 ring-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                          : isEquipped
                          ? "bg-brand/10 border-brand/60"
                          : "bg-zinc-900/60 border-zinc-800 hover:border-purple-500/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="size-16 shrink-0 rounded-2xl bg-zinc-800/60 border border-zinc-700/60 flex items-center justify-center overflow-hidden p-1 shadow-inner">
                          <StudyiconRenderer modelId={model.id} pose="studying" size="avatar" />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <h4 className="font-display text-sm font-black text-foreground truncate">
                              {model.name}
                            </h4>
                            {isEquipped ? (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-brand/20 text-brand text-[10px] font-black">
                                Equipped ⭐
                              </span>
                            ) : isOwned ? (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-black">
                                Owned ✓
                              </span>
                            ) : model.proOnly ? (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-black flex items-center gap-0.5">
                                <Crown className="size-2.5" /> VIP Pro
                              </span>
                            ) : (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[10px] font-black">
                                🔮 {effectiveCost}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] font-semibold text-zinc-400 line-clamp-1">
                            {model.tagline}
                          </p>
                          <p className="text-[10px] text-zinc-500 line-clamp-2 leading-tight">
                            {model.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[11px]">
                        <span className="text-zinc-400 font-medium">🪵 {model.deskStyle}</span>

                        {isEquipped ? (
                          <span className="font-bold text-brand flex items-center gap-1">
                            <Check className="size-3.5" /> Active in Room
                          </span>
                        ) : isOwned ? (
                          <Button
                            size="sm"
                            disabled={isEquippingModelId === model.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleEquipModel(model.id, model.name);
                            }}
                            className="h-7 rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-bold cursor-pointer"
                          >
                            {isEquippingModelId === model.id ? "Equipping..." : "Equip"}
                          </Button>
                        ) : proLocked ? (
                          <Link
                            to="/premium"
                            onClick={(e) => e.stopPropagation()}
                            className="font-bold text-amber-400 hover:underline flex items-center gap-1"
                          >
                            <Lock className="size-3" /> Get VIP Pro →
                          </Link>
                        ) : canAfford || isOwner ? (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleUnlockModel(model);
                            }}
                            className="h-7 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer shadow-sm"
                          >
                            {isOwner ? "👑 Free" : `Unlock (🔮 ${effectiveCost})`}
                          </Button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTab("buy");
                            }}
                            className="text-[10px] font-bold text-purple-400 hover:underline cursor-pointer"
                          >
                            Need {effectiveCost - balance} Orbs →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* TAB 3: STREAK SHIELDS & VAULT */
            <div className="space-y-4 py-1">
              <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-r from-purple-950/30 via-zinc-900 to-zinc-950 p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/40">
                    <Shield className="size-5" />
                  </span>
                  <div>
                    <h4 className="text-sm font-black text-foreground font-display">
                      Streak Vault Deposit
                    </h4>
                    <p className="text-xs text-zinc-400">
                      Shields auto-protect your daily streak if life gets in the way.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-zinc-400">Your Vault:</span>
                  <span className="rounded-full bg-purple-500/20 border border-purple-500/40 px-3 py-1 text-xs font-black text-purple-300">
                    🛡️ {userShields} / 3 Shields Held
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {SURVIVAL_ITEMS.map((item) => {
                  const effectiveCost = getEffectiveBazaarPrice(item.id, item.orbCost, economyConfig);
                  const owned = hasItem(item.id);
                  const isFree = effectiveCost === 0;
                  const proLocked = item.proOnly && !isPro && !isOwner;
                  const canAfford = balance >= effectiveCost;

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 flex flex-col justify-between items-center gap-3 text-center relative hover:border-purple-500/50 transition-colors shadow-sm"
                    >
                      {item.badge && (
                        <span className="absolute top-2.5 right-2.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                          {item.badge}
                        </span>
                      )}

                      <div className="space-y-1.5 pt-2">
                        <span className="text-4xl leading-none block">{item.emoji}</span>
                        <h4 className="text-xs font-black text-foreground">{item.label}</h4>
                      </div>

                      <div className="w-full pt-2 border-t border-zinc-800">
                        {isFree ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                            Free Default
                          </span>
                        ) : owned ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                            Owned ✓
                          </span>
                        ) : proLocked ? (
                          <div className="flex flex-col items-center gap-1">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-400">
                              <Lock className="h-3 w-3" />
                              VIP PRO 👑
                            </span>
                            <Link
                              to="/premium"
                              className="text-[11px] font-semibold text-purple-400 hover:underline"
                            >
                              Get Pro →
                            </Link>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 w-full">
                            <span className="font-mono text-xs font-black text-purple-300">
                              🔮 {effectiveCost} Orbs
                            </span>
                            <Button
                              size="sm"
                              disabled={!canAfford && !isOwner}
                              onClick={() => handleUnlockItem(item)}
                              className="w-full rounded-xl bg-purple-600 text-white text-xs font-black hover:bg-purple-500 disabled:opacity-40 cursor-pointer shadow-sm"
                            >
                              {isOwner ? "👑 Free Unlock" : "Unlock"}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Sleek Compact Footer ────────────────────────────────────── */}
        <div className="shrink-0 border-t border-zinc-800/80 pt-3 pb-0.5 flex items-center justify-between text-xs text-zinc-400 flex-wrap gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold">
            🔮 Spark Orbs Bazaar • Instant UPI via Razorpay • 100% Encrypted
          </span>
          {resolvedTab !== "buy" && (
            <button
              type="button"
              onClick={() => setActiveTab("buy")}
              className="font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer"
            >
              Need more Orbs? View Packs <ArrowRight className="size-3" />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
