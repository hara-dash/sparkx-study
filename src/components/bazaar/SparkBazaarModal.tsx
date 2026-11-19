import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Shield, Sparkles, Lock, Zap, CheckCircle2, ShoppingCart, RefreshCw, Check, ArrowRight } from "lucide-react";
import {
  useSparkOrbs,
  useSparkEconomyConfig,
  SURVIVAL_ITEMS,
  TITLE_ITEMS,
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
  emoji: string;
}

const TABS: BazaarTab[] = [
  { key: "buy", label: "Orb Packs", emoji: "🔮" },
  { key: "models", label: "Spark Avatars & Desks", emoji: "🎨" },
  { key: "survival", label: "Streak Shields & Rescue", emoji: "🛡️" },
  { key: "titles", label: "Aura Titles & Badges", emoji: "🏷️" },
];

// ─── Component ──────────────────────────────────────────────────────
interface SparkBazaarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
  initialTab?: string;
}

export function SparkBazaarModal({ open, onOpenChange, userId, isPro, initialTab = "buy" }: SparkBazaarModalProps) {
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

  // Fetch current equipped model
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

  const equippedModelId =
    ((profileQuery.data?.focus_layout as any)?.studyicon_model as string) || DEFAULT_STUDYICON_MODEL;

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
        toast.success(`🛡️ Streak Saver Shield deposited in your vault! (${newShields}/3)`);
      } catch (e) {
        console.error("Could not increment streak shield:", e);
      }
    }
  };

  const handleUnlockModel = async (model: StudyiconModel) => {
    if (model.proOnly && !isPro && !isOwner) {
      toast.error("This model is exclusive to SparkX Pro members!");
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
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col bg-background p-4 sm:p-6 border-zinc-800 shadow-2xl">
        {/* ── Header & Balance HUD ───────────────────────────── */}
        <DialogHeader className="shrink-0 space-y-2 pb-2 border-b border-border/60">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground flex-wrap">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-purple-500/20 text-purple-400">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h3 className="text-lg font-black tracking-tight leading-none text-foreground">
                  Study Armory & Vault
                </h3>
                <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                  Study Armory & Cosmic Collectibles
                </p>
              </div>
            </div>

            {/* Live Reactive Balance Capsule */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 border border-purple-500/40 px-3.5 py-1 text-xs font-black text-purple-400 shadow-xs">
                🔮 {isOwner ? "999,999 (Unlimited 👑)" : `${balance.toLocaleString()} Orbs`}
              </span>
              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">
                  <Crown className="size-3.5" />
                  VIP Pro
                </span>
              )}
            </div>
          </DialogTitle>

          {/* Owner Test Mode Ribbon */}
          {isOwner && (
            <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 px-3 py-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-purple-400 flex items-center gap-1.5">
                👑 Owner Testing Active: Unlimited Orbs Enabled
              </span>
              <button
                type="button"
                onClick={setUnlimitedOwnerOrbs}
                className="font-black text-[11px] bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-0.5 rounded-lg transition active:scale-95 flex items-center gap-1"
              >
                <RefreshCw className="size-3" />
                Refill 999,999 🔮
              </button>
            </div>
          )}
        </DialogHeader>

        {/* ── Category Tabs ──────────────────────────────── */}
        <div className="shrink-0 -mx-1 overflow-x-auto scrollbar-none py-1">
          <div className="flex gap-1.5 px-1">
            {visibleTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer
                  ${
                    resolvedTab === tab.key
                      ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                      : "bg-card text-muted-foreground hover:bg-purple-500/10 hover:text-purple-400 border border-border/60"
                  }
                `}
              >
                {tab.emoji} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Content Panes ──────────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-4 pt-1">
          {/* TAB 1: BUY ORB PACKS */}
          {resolvedTab === "buy" ? (
            <div className="space-y-4 py-1">
              <div className="text-center space-y-1 pt-1">
                <p className="font-display text-sm font-black text-foreground">
                  Top-Up Orb Packs — Zero Subscriptions
                </p>
                <p className="text-xs text-muted-foreground">
                  Top up pocket Orbs to safeguard streaks, unlock rare companions, and customize desks.
                  <span className="block text-[11px] text-purple-400 font-semibold mt-0.5">
                    💡 Free Orbs are earned exclusively through Daily Streaks Rewards!
                  </span>
                </p>
              </div>

              {/* High-Converting Sensible INR Packs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {orbPackages.map((pkg) => {
                  const effectivePrice = (pkg.priceInRs / pkg.orbs).toFixed(2);
                  return (
                    <div
                      key={pkg.id}
                      className={`relative rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all hover:shadow-lg ${
                        pkg.popular
                          ? "bg-gradient-to-b from-purple-950/40 via-card to-purple-950/20 border-purple-500/80 ring-2 ring-purple-500/40 shadow-purple-500/10"
                          : "bg-card border-border/80 hover:border-purple-500/50"
                      }`}
                    >
                      {pkg.badge && (
                        <span className={`absolute -top-2.5 right-4 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm ${
                          pkg.popular ? "bg-gradient-to-r from-orange-500 to-purple-600 animate-pulse" : "bg-purple-600"
                        }`}>
                          {pkg.badge}
                        </span>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-display font-extrabold text-foreground text-sm flex items-center gap-1.5">
                            {pkg.name}
                          </span>
                          <span className="font-mono text-base font-black text-purple-400">
                            🔮 {pkg.orbs.toLocaleString()}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {pkg.description}
                        </p>

                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            ₹{effectivePrice} / Orb
                          </span>
                          {pkg.bonusOrbs > 0 && (
                            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-500">
                              +{pkg.bonusOrbs} Bonus Orbs Free
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-border/60">
                        <div>
                          <span className="text-[11px] text-muted-foreground font-semibold">Total: </span>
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
                              ? "bg-amber-600 hover:bg-amber-700 text-white"
                              : pkg.popular
                              ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-600/30"
                              : "bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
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
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-3.5 text-center space-y-2">
                <div className="flex items-center justify-center gap-3 text-xs font-bold text-muted-foreground flex-wrap">
                  <span className="inline-flex items-center gap-1 text-emerald-500">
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
                <p className="text-[11px] text-muted-foreground/80">
                  🔒 Encrypted and powered by Razorpay. Zero recurring charges or auto-renewals.
                </p>
              </div>
            </div>
          ) : resolvedTab === "models" ? (
            /* TAB 2: STUDYICON MODELS WITH LIVE PREVIEW PEDESTAL */
            <div className="space-y-4 py-1">
              {/* Interactive Hologram Pedestal */}
              {activePreviewModel && (
                <div className="relative overflow-hidden rounded-3xl border border-purple-500/40 bg-gradient-to-b from-purple-950/40 via-card to-zinc-950 p-5 shadow-xl">
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    {/* Floating Avatar Stage with ambient glow ring */}
                    <div className="relative grid size-32 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-purple-500/10 to-transparent border border-purple-500/30 shadow-inner">
                      <div className="absolute inset-0 rounded-2xl bg-purple-500/15 blur-xl pointer-events-none animate-pulse" />
                      <div className="relative z-10 scale-125">
                        <StudyiconRenderer modelId={activePreviewModel.id} pose="studying" size="avatar" />
                      </div>
                      <div className="absolute bottom-1.5 inset-x-4 h-2 rounded-full bg-purple-500/30 blur-xs" />
                    </div>

                    {/* Companion Details & Quick Actions */}
                    <div className="space-y-2 min-w-0 flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-black text-purple-400 uppercase tracking-wider">
                          {activePreviewModel.category}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                          🪵 {activePreviewModel.deskStyle}
                        </span>
                        {activePreviewModel.proOnly && (
                          <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-500 flex items-center gap-1">
                            <Crown className="size-2.5" /> VIP Pro Exclusive
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-black text-foreground">
                        {activePreviewModel.name}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {activePreviewModel.description}
                      </p>

                      <div className="pt-1 flex items-center justify-center sm:justify-start gap-3">
                        {equippedModelId === activePreviewModel.id ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-black text-brand bg-brand/10 border border-brand/30 px-3 py-1 rounded-xl">
                            <Check className="size-3.5" /> Currently Active in Study Hall
                          </span>
                        ) : hasItem(`studyicon_${activePreviewModel.id}`) ||
                          (activePreviewModel.proOnly && isPro) ||
                          isOwner ||
                          activePreviewModel.orbCost === 0 ? (
                          <Button
                            size="sm"
                            disabled={isEquippingModelId === activePreviewModel.id}
                            onClick={() => handleEquipModel(activePreviewModel.id, activePreviewModel.name)}
                            className="rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground font-black text-xs cursor-pointer shadow-md"
                          >
                            {isEquippingModelId === activePreviewModel.id ? "Equipping..." : "Equip to Study Hall"}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleUnlockModel(activePreviewModel)}
                            className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs cursor-pointer shadow-md shadow-purple-600/30"
                          >
                            Unlock for {getEffectiveBazaarPrice(`studyicon_${activePreviewModel.id}`, activePreviewModel.orbCost, economyConfig)} Orbs
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Growth", "Wuxia", "Fantasy", "Cute", "Anime", "Neon"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setModelCategory(cat)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer ${
                      modelCategory === cat
                        ? "border-purple-500 bg-purple-500/15 text-purple-400"
                        : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat === "All" ? `All (${STUDYICON_MODELS.length})` : cat}
                  </button>
                ))}
              </div>

              {/* Avatar Catalog Grid */}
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
                  const isSelected = activePreviewModel.id === model.id;
                  const proLocked = model.proOnly && !isPro && !isOwner;
                  const canAfford = balance >= effectiveCost;

                  return (
                    <div
                      key={model.id}
                      onClick={() => setPreviewModelId(model.id)}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition cursor-pointer ${
                        isSelected
                          ? "bg-purple-950/30 border-purple-500 ring-2 ring-purple-500/40"
                          : isEquipped
                          ? "bg-brand/10 border-brand/60"
                          : "bg-card border-border/70 hover:border-purple-500/40"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="size-16 shrink-0 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-center overflow-hidden p-1 shadow-inner">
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
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[10px] font-black flex items-center gap-0.5">
                                <Crown className="size-2.5" /> VIP Pro
                              </span>
                            ) : (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 text-[10px] font-black">
                                🔮 {effectiveCost}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] font-semibold text-muted-foreground line-clamp-1">
                            {model.tagline}
                          </p>
                          <p className="text-[10px] text-muted-foreground/80 line-clamp-2 leading-tight">
                            {model.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
                        <span className="text-muted-foreground font-medium">
                          🪵 {model.deskStyle}
                        </span>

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
                            {isEquippingModelId === model.id ? "Equipping..." : "Equip to Circle"}
                          </Button>
                        ) : proLocked ? (
                          <Link
                            to="/premium"
                            onClick={(e) => e.stopPropagation()}
                            className="font-bold text-amber-500 hover:underline flex items-center gap-1"
                          >
                            <Lock className="size-3" /> Get VIP Pro →
                          </Link>
                        ) : (
                          <Button
                            size="sm"
                            disabled={!canAfford && !isOwner}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleUnlockModel(model);
                            }}
                            className="h-7 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                          >
                            {isOwner ? "👑 Free Unlock" : `Unlock (🔮 ${effectiveCost})`}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* TAB 3 & 4: SURVIVAL & TITLES */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 py-1">
              {(resolvedTab === "survival" ? SURVIVAL_ITEMS : TITLE_ITEMS).map((item) => {
                const effectiveCost = getEffectiveBazaarPrice(item.id, item.orbCost, economyConfig);
                const owned = hasItem(item.id);
                const isFree = effectiveCost === 0;
                const proLocked = item.proOnly && !isPro && !isOwner;
                const canAfford = balance >= effectiveCost;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-card border border-border/80 p-4 flex flex-col justify-between items-center gap-3 text-center relative hover:border-purple-500/50 transition-colors"
                  >
                    {item.badge && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-purple-500/15 text-purple-400 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                        {item.badge}
                      </span>
                    )}

                    <div className="space-y-1.5 pt-2">
                      <span className="text-4xl leading-none block">{item.emoji}</span>
                      <h4 className="text-xs font-black text-foreground">
                        {item.label}
                      </h4>
                    </div>

                    <div className="w-full pt-2 border-t border-border/50">
                      {isFree ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                          Free Default
                        </span>
                      ) : owned ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                          Owned ✓
                        </span>
                      ) : proLocked ? (
                        <div className="flex flex-col items-center gap-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-500">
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
                          <span className="font-mono text-xs font-black text-purple-400">
                            🔮 {effectiveCost} Orbs
                          </span>
                          <Button
                            size="sm"
                            disabled={!canAfford && !isOwner}
                            onClick={() => handleUnlockItem(item)}
                            className="w-full rounded-xl bg-purple-600 text-white text-xs font-black hover:bg-purple-700 disabled:opacity-40 cursor-pointer"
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
          )}
        </div>

        {/* ── Footer ─────────────────────────────────────── */}
        <div className="shrink-0 border-t border-border/80 pt-3 pb-1 flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
          <span className="flex items-center gap-1 text-[11px] font-semibold">
            🔮 Study Armory & Vault • 1-Tap UPI via Razorpay • Zero Recurring Charges
          </span>
          {resolvedTab !== "buy" && (
            <button
              type="button"
              onClick={() => setActiveTab("buy")}
              className="font-bold text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              + Need more Orbs? View Packs <ArrowRight className="size-3" />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
