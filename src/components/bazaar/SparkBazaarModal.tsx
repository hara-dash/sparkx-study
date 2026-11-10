import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Shield, Sparkles, Lock, Zap, CheckCircle2, ShoppingCart, RefreshCw, Check } from "lucide-react";
import {
  useSparkOrbs,
  ORB_PACKAGES,
  type OrbPackage,
  initiateOrbPurchase,
} from "@/lib/spark-orbs";
import {
  STUDYICON_MODELS,
  normalizeModelId,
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

// ─── Tab Definitions ────────────────────────────────────────────────
interface BazaarTab {
  key: string;
  label: string;
  emoji: string;
}

const TABS: BazaarTab[] = [
  { key: "buy", label: "Get Orbs (Packs)", emoji: "🔮" },
  { key: "models", label: "Spark Avatars", emoji: "⚔️" },
  { key: "survival", label: "Survival & Streaks", emoji: "🛡️" },
  { key: "titles", label: "Titles & Badges", emoji: "🏷️" },
];

// ─── Static Items ───────────────────────────────────────────────────
interface BazaarItem {
  id: string;
  label: string;
  emoji: string;
  orbCost: number;
  proOnly: boolean;
  comingSoon?: boolean;
  badge?: string;
}

const SURVIVAL_ITEMS: BazaarItem[] = [
  {
    id: "streak_saver_shield",
    label: "Streak Saver Shield",
    emoji: "🛡️",
    orbCost: 100, // ₹20 standard value!
    proOnly: false,
    badge: "₹20 Value",
  },
  {
    id: "double_orb_booster_3h",
    label: "Double Orb Booster 3h",
    emoji: "⚡",
    orbCost: 100,
    proOnly: false,
    comingSoon: true,
  },
];

const TITLE_ITEMS: BazaarItem[] = [
  { id: "title_focus_beast", label: "Focus Beast 🦁", emoji: "🦁", orbCost: 100, proOnly: false },
  { id: "title_rank1_manifested", label: "Rank 1 Manifested 🎯", emoji: "🎯", orbCost: 150, proOnly: false },
  { id: "title_night_owl", label: "Night Owl Scholar 🌙", emoji: "🌙", orbCost: 80, proOnly: false },
  { id: "title_consistency_king", label: "Consistency King 👑", emoji: "👑", orbCost: 200, proOnly: true },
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
  const { balance, spendOrbs, hasItem, isOwner, setUnlimitedOwnerOrbs } = useSparkOrbs(userId);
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
    enabled: Boolean(userId),
  });

  const equippedModelId = normalizeModelId(
    (profileQuery.data?.focus_layout as any)?.studyicon_model as string | undefined
  );

  const handleUnlockItem = async (item: BazaarItem) => {
    await spendOrbs(item.orbCost, item.label, item.id);
  };

  const handleUnlockModel = async (model: StudyiconModel) => {
    if (model.proOnly && !isPro && !isOwner) {
      toast.error("This model is exclusive to SparkX Pro members!");
      return;
    }
    const success = await spendOrbs(model.orbCost, `Unlock ${model.name}`, `studyicon_${model.id}`);
    if (success) {
      // Auto-equip once unlocked!
      await handleEquipModel(model.id, model.name);
    }
  };

  const handleEquipModel = async (modelId: StudyiconModelId, modelName: string) => {
    if (!userId) return;
    setIsEquippingModelId(modelId);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      const currentLayout = (profile?.focus_layout ?? {}) as Record<string, unknown>;
      const updatedLayout = { ...currentLayout, studyicon_model: modelId };

      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: updatedLayout })
        .eq("id", userId);

      if (error) throw error;
      toast.success(`Equipped ${modelName}! Active in circle focus rooms.`);
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["profile-equipped-model"] });
      void qc.invalidateQueries({ queryKey: ["circle-live-study"] });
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
          // Stay on modal so student sees their updated balance!
        },
      });
    } finally {
      setPurchasingPkgId(null);
    }
  };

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
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-all
                  ${
                    activeTab === tab.key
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
          {activeTab === "buy" ? (
            <div className="space-y-4 py-2">
              <div className="text-center space-y-1">
                <p className="font-display text-sm font-black text-foreground">
                  Get Spark Orbs to Rescue Streaks & Unlock Mythic Spark Avatars
                </p>
                <p className="text-xs text-muted-foreground">
                  1 Streak Saver = 100 Orbs (just ₹20). Microtransaction-friendly, safe & instant via UPI / Cards.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ORB_PACKAGES.map((pkg) => (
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
          ) : activeTab === "models" ? (
            /* TAB 2: SPARK AVATAR COLLECTOR CARDS */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 py-2">
              {STUDYICON_MODELS.map((model) => {
                const isOwned =
                  model.orbCost === 0 ||
                  hasItem(`studyicon_${model.id}`) ||
                  (model.proOnly && isPro) ||
                  isOwner;
                const isEquipped = equippedModelId === model.id;
                const proLocked = model.proOnly && !isPro && !isOwner;
                const canAfford = balance >= model.orbCost;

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
                      {/* Animated Final Form Portrait Preview */}
                      <div className="size-20 shrink-0 relative">
                        <StudyiconRenderer modelId={model.id} pose="studying" forceStage={4} size="avatar" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="font-display text-sm font-black text-foreground truncate">
                            {model.emoji} {model.name}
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
                              🔮 {model.orbCost}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className="rounded px-1.5 py-0.2 text-[9px] font-black uppercase text-white"
                            style={{ backgroundColor: model.rarityColor }}
                          >
                            {model.rarity}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground truncate">
                            {model.title}
                          </span>
                        </div>

                        <p className="text-[10px] text-muted-foreground/85 line-clamp-2 leading-tight">
                          {model.description}
                        </p>
                      </div>
                    </div>

                    {/* 4-Stage Evolution Preview Strip */}
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {model.stages.map((st) => (
                        <div key={st.stage} className="flex flex-col items-center gap-0.5">
                          <div className="w-full aspect-square relative">
                            <StudyiconRenderer
                              modelId={model.id}
                              pose={st.stage === 1 ? "sleeping" : "studying"}
                              forceStage={st.stage}
                              size="avatar"
                            />
                          </div>
                          <span className="text-[8px] font-bold text-muted-foreground leading-none">
                            {st.hoursLabel.split("·")[0]?.trim()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
                      <span className="text-muted-foreground font-medium truncate">
                        {model.tagline}
                      </span>

                      {isEquipped ? (
                        <span className="font-bold text-brand flex items-center gap-1 shrink-0">
                          <Check className="size-3.5" /> Active in Hall
                        </span>
                      ) : isOwned ? (
                        <Button
                          size="sm"
                          disabled={isEquippingModelId === model.id}
                          onClick={() => handleEquipModel(model.id, model.name)}
                          className="h-7 rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-bold shrink-0"
                        >
                          {isEquippingModelId === model.id ? "Equipping..." : "Equip Card"}
                        </Button>
                      ) : proLocked ? (
                        <Link
                          to="/premium"
                          className="font-bold text-amber-500 hover:underline flex items-center gap-1 shrink-0"
                        >
                          <Lock className="size-3" /> Get VIP Pro →
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!canAfford && !isOwner}
                          onClick={() => handleUnlockModel(model)}
                          className="h-7 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-40 shrink-0"
                        >
                          {isOwner ? "👑 Free Unlock" : `Unlock (🔮 ${model.orbCost})`}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* TAB 3 & 4: SURVIVAL & TITLES */
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 py-2">
              {(activeTab === "survival" ? SURVIVAL_ITEMS : TITLE_ITEMS).map((item) => {
                const owned = hasItem(item.id);
                const isFree = item.orbCost === 0;
                const proLocked = item.proOnly && !isPro && !isOwner;
                const canAfford = balance >= item.orbCost;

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
                          🔮 {item.orbCost}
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
                          🔮 {item.orbCost}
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
          {activeTab !== "buy" && (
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
