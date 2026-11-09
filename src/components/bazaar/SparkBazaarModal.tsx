import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Shield, Sparkles, Lock, Zap, CheckCircle2, ShoppingCart, RefreshCw } from "lucide-react";
import {
  useSparkOrbs,
  ORB_PACKAGES,
  type OrbPackage,
  initiateOrbPurchase,
} from "@/lib/spark-orbs";
import { AVATAR_CATALOG, type AvatarCatalogItem } from "@/components/avatar/AvatarTypes";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// ─── Tab Definitions ────────────────────────────────────────────────
interface BazaarTab {
  key: string;
  label: string;
  emoji: string;
}

const TABS: BazaarTab[] = [
  { key: "buy", label: "Get Orbs (Packs)", emoji: "🔮" },
  { key: "survival", label: "Survival & Streaks", emoji: "🛡️" },
  { key: "wardrobe", label: "Avatar Wardrobe", emoji: "👔" },
  { key: "desk", label: "Desk & Pets", emoji: "🪵" },
  { key: "accessories", label: "Accessories & Props", emoji: "🎧" },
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

// ─── Category filters for catalog tabs ──────────────────────────────
const WARDROBE_CATEGORIES: AvatarCatalogItem["category"][] = ["outfit", "hair", "hairColor", "face"];
const DESK_CATEGORIES: AvatarCatalogItem["category"][] = ["desk", "lamp", "pet"];
const ACCESSORY_CATEGORIES: AvatarCatalogItem["category"][] = ["accessory", "prop"];

function catalogToBazaarItem(item: AvatarCatalogItem): BazaarItem {
  return {
    id: item.id,
    label: item.label,
    emoji: item.emoji,
    orbCost: item.orbCost,
    proOnly: item.proOnly,
  };
}

// ─── Component ──────────────────────────────────────────────────────
interface SparkBazaarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
}

export function SparkBazaarModal({ open, onOpenChange, userId, isPro }: SparkBazaarModalProps) {
  const [activeTab, setActiveTab] = useState("buy");
  const { balance, spendOrbs, hasItem, isOwner, setUnlimitedOwnerOrbs } = useSparkOrbs(userId);
  const [purchasingPkgId, setPurchasingPkgId] = useState<string | null>(null);

  // Resolve items for current catalog tab
  const items: BazaarItem[] = (() => {
    switch (activeTab) {
      case "survival":
        return SURVIVAL_ITEMS;
      case "wardrobe":
        return AVATAR_CATALOG
          .filter((c) => WARDROBE_CATEGORIES.includes(c.category))
          .map(catalogToBazaarItem);
      case "desk":
        return AVATAR_CATALOG
          .filter((c) => DESK_CATEGORIES.includes(c.category))
          .map(catalogToBazaarItem);
      case "accessories":
        return AVATAR_CATALOG
          .filter((c) => ACCESSORY_CATEGORIES.includes(c.category))
          .map(catalogToBazaarItem);
      case "titles":
        return TITLE_ITEMS;
      default:
        return [];
    }
  })();

  const handleUnlock = async (item: BazaarItem) => {
    await spendOrbs(item.orbCost, item.label, item.id);
  };

  const handleBuyPackage = async (pkg: OrbPackage) => {
    setPurchasingPkgId(pkg.id);
    try {
      await initiateOrbPurchase({
        pkg,
        userId,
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
                  Get Spark Orbs to Rescue Streaks & Style Your Avatar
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
          ) : (
            /* TAB 2..N: ITEMS GRID (SURVIVAL, WARDROBE, DESKS, ACCESSORIES) */
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 py-2">
              {items.map((item) => {
                const owned = hasItem(item.id);
                const isFree = item.orbCost === 0;
                const proLocked = item.proOnly && !isPro;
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
                          onClick={() => handleUnlock(item)}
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
