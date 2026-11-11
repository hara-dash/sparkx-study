import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Shield, Sparkles, Lock, Zap, CheckCircle2, ShoppingCart, RefreshCw, Check } from "lucide-react";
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
  { key: "buy", label: "Get Orbs (Packs)", emoji: "🔮" },
  { key: "models", label: "Spark Avatars", emoji: "🎨" },
  { key: "survival", label: "Survival & Streaks", emoji: "🛡️" },
  { key: "titles", label: "Titles & Badges", emoji: "🏷️" },
];

// ─── Component ──────────────────────────────────────────────────────
interface SparkBazaarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
}

export function SparkBazaarModal({ open, onOpenChange, userId, isPro }: SparkBazaarModalProps) {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("buy");
  const [modelCategory, setModelCategory] = useState<"All" | StudyiconCategory>("All");
  const { balance, spendOrbs, hasItem, isOwner, setUnlimitedOwnerOrbs } = useSparkOrbs(userId);
  const { config: economyConfig } = useSparkEconomyConfig();
  const [purchasingPkgId, setPurchasingPkgId] = useState<string | null>(null);
  const [isEquippingModelId, setIsEquippingModelId] = useState<string | null>(null);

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

  const handleUnlockItem = async (item: BazaarItem) => {
    const cost = getEffectiveBazaarPrice(item.id, item.orbCost, economyConfig);
    await spendOrbs(cost, item.label, item.id);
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
        },
      });
    } finally {
      setPurchasingPkgId(null);
    }
  };

  const orbPackages = getEffectiveOrbPackages(economyConfig);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col bg-background">
        {/* ── Header ─────────────────────────────────────── */}
        <DialogHeader className="shrink-0 space-y-2">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground flex-wrap">
            <span className="flex items-center gap-2 text-lg font-black">
              <Sparkles className="h-5 w-5 text-purple-500" />
              🔮 Spark Bazaar
            </span>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 border border-purple-500/30 px-3 py-1 text-xs font-black text-purple-500">
                🔮 {isOwner ? "999,999 (Unlimited 👑)" : `${balance} Orbs`}
              </span>
              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">
                  <Crown className="h-3.5 w-3.5" />
                  VIP Pro
                </span>
              )}
            </div>
          </DialogTitle>

          {/* Owner Test Mode Ribbon */}
          {isOwner && (
            <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 px-3 py-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-purple-500 flex items-center gap-1.5">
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
        <div className="shrink-0 -mx-1 overflow-x-auto scrollbar-none">
          <div className="flex gap-1.5 px-1 py-1.5">
            {visibleTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-all
                  ${
                    resolvedTab === tab.key
                      ? "bg-purple-600 text-white shadow-md"
                      : "bg-card text-muted-foreground hover:bg-purple-500/10 hover:text-purple-500 border border-border/60"
                  }
                `}
              >
                {tab.emoji} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Content Panes ──────────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1">
          {/* TAB 1: BUY ORB PACKS */}
          {resolvedTab === "buy" ? (
            <div className="space-y-4 py-2">
              <div className="text-center space-y-1">
                <p className="font-display text-sm font-black text-foreground">
                  {economyConfig.avatar_enabled
                    ? "Get Spark Orbs to Rescue Streaks & Style Your Spark Avatar"
                    : "Get Spark Orbs to Rescue Streaks & Unlock Rewards"}
                </p>
                <p className="text-xs text-muted-foreground">
                  1 Streak Saver = {getEffectiveBazaarPrice("streak_saver_shield", 100, economyConfig)} Orbs. Microtransaction-friendly, safe & instant via UPI / Cards.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {orbPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`relative rounded-2xl border p-4 flex flex-col justify-between gap-3 transition hover:shadow-md ${
                      pkg.popular
                        ? "bg-purple-500/10 border-purple-500/60 ring-1 ring-purple-500/30"
                        : "bg-card border-border/70"
                    }`}
                  >
                    {pkg.badge && (
                      <span className="absolute -top-2.5 right-4 rounded-full bg-purple-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm">
                        {pkg.badge}
                      </span>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-display font-extrabold text-foreground text-sm">
                          {pkg.name}
                        </span>
                        <span className="font-mono text-base font-black text-purple-500">
                          🔮 {pkg.orbs}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-snug">
                        {pkg.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50">
                      <div>
                        <span className="text-[11px] text-muted-foreground font-semibold">Price: </span>
                        <span className="font-display font-black text-sm text-foreground">
                          ₹{pkg.priceInRs}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        disabled={purchasingPkgId === pkg.id}
                        onClick={() => handleBuyPackage(pkg)}
                        className={`rounded-xl text-xs font-bold gap-1 ${
                          isOwner
                            ? "bg-amber-600 hover:bg-amber-700 text-white"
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
                ))}
              </div>
            </div>
          ) : resolvedTab === "models" ? (
            /* TAB 2: STUDYICON MODELS */
            <div className="space-y-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Growth", "Wuxia", "Fantasy", "Cute", "Anime", "Neon"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setModelCategory(cat)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition ${
                      modelCategory === cat
                        ? "border-purple-500 bg-purple-500/15 text-purple-600 dark:text-purple-400"
                        : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat === "All" ? `All (${STUDYICON_MODELS.length})` : cat}
                  </button>
                ))}
              </div>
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
                const proLocked = model.proOnly && !isPro && !isOwner;
                const canAfford = balance >= effectiveCost;

                return (
                  <div
                    key={model.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                      isEquipped
                        ? "bg-brand/10 border-brand/60 ring-1 ring-brand/40"
                        : "bg-card border-border/70 hover:border-purple-500/40"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Live Render Preview */}
                      <div className="size-20 shrink-0 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-center overflow-hidden p-1 shadow-inner">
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
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-black">
                              Owned ✓
                            </span>
                          ) : model.proOnly ? (
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[10px] font-black flex items-center gap-0.5">
                              <Crown className="size-2.5" /> VIP Pro
                            </span>
                          ) : (
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-500 text-[10px] font-black">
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
                          onClick={() => handleEquipModel(model.id, model.name)}
                          className="h-7 rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-bold"
                        >
                          {isEquippingModelId === model.id ? "Equipping..." : "Equip to Circle"}
                        </Button>
                      ) : proLocked ? (
                        <Link
                          to="/premium"
                          className="font-bold text-amber-500 hover:underline flex items-center gap-1"
                        >
                          <Lock className="size-3" /> Get VIP Pro →
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!canAfford && !isOwner}
                          onClick={() => handleUnlockModel(model)}
                          className="h-7 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-40"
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 py-2">
              {(resolvedTab === "survival" ? SURVIVAL_ITEMS : TITLE_ITEMS).map((item) => {
                const effectiveCost = getEffectiveBazaarPrice(item.id, item.orbCost, economyConfig);
                const owned = hasItem(item.id);
                const isFree = effectiveCost === 0;
                const proLocked = item.proOnly && !isPro && !isOwner;
                const canAfford = balance >= effectiveCost;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-card border border-border/60 p-4 flex flex-col items-center gap-2 text-center relative"
                  >
                    {item.badge && (
                      <span className="absolute top-2 right-2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 text-[9px] font-black uppercase">
                        {item.badge}
                      </span>
                    )}

                    {/* Emoji icon */}
                    <span className="text-3xl leading-none">{item.emoji}</span>

                    {/* Name */}
                    <span className="text-xs font-bold text-foreground leading-tight">
                      {item.label}
                    </span>

                    {/* Price / Status */}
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
                          PRO VIP 👑
                        </span>
                        <Link
                          to="/premium"
                          className="text-[11px] font-semibold text-purple-500 hover:underline"
                        >
                          Get Pro →
                        </Link>
                      </div>
                    ) : item.comingSoon ? (
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-bold text-purple-500">
                          🔮 {effectiveCost}
                        </span>
                        <Button
                          size="sm"
                          disabled
                          className="rounded-xl text-xs font-bold opacity-50"
                        >
                          Coming Soon
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 w-full">
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-bold text-purple-500">
                          🔮 {effectiveCost}
                        </span>
                        <Button
                          size="sm"
                          disabled={!canAfford && !isOwner}
                          onClick={() => handleUnlockItem(item)}
                          className="w-full rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 disabled:opacity-40"
                        >
                          {isOwner ? "👑 Free Unlock" : "Unlock"}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Footer ─────────────────────────────────────── */}
        <div className="shrink-0 border-t border-border pt-2.5 pb-1 flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
          <span>🔮 Safe UPI Microtransactions • 100 Orbs = ₹20</span>
          {resolvedTab !== "buy" && (
            <button
              type="button"
              onClick={() => setActiveTab("buy")}
              className="font-bold text-purple-500 hover:underline"
            >
              + Need more Orbs? Buy Packs →
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
