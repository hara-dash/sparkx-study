import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Shield, Sparkles, Lock } from "lucide-react";
import { useSparkOrbs } from "@/lib/spark-orbs";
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
}

const SURVIVAL_ITEMS: BazaarItem[] = [
  {
    id: "streak_saver_shield",
    label: "Streak Saver Shield",
    emoji: "🛡️",
    orbCost: 250,
    proOnly: false,
  },
  {
    id: "double_orb_booster_3h",
    label: "Double Orb Booster 3h",
    emoji: "⚡",
    orbCost: 120,
    proOnly: false,
    comingSoon: true,
  },
];

const TITLE_ITEMS: BazaarItem[] = [
  { id: "title_focus_beast", label: "Focus Beast 🦁", emoji: "🦁", orbCost: 150, proOnly: false },
  { id: "title_rank1_manifested", label: "Rank 1 Manifested 🎯", emoji: "🎯", orbCost: 200, proOnly: false },
  { id: "title_night_owl", label: "Night Owl Scholar 🌙", emoji: "🌙", orbCost: 100, proOnly: false },
  { id: "title_consistency_king", label: "Consistency King 👑", emoji: "👑", orbCost: 250, proOnly: true },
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
  const [activeTab, setActiveTab] = useState("survival");
  const { balance, spendOrbs, hasItem } = useSparkOrbs(userId);

  // Resolve items for current tab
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col bg-background">
        {/* ── Header ─────────────────────────────────────── */}
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground">
            <span className="flex items-center gap-2 text-lg font-black">
              <Sparkles className="h-5 w-5 text-purple-500" />
              ✨ Spark Vault
            </span>

            <span className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-1 text-sm font-black text-purple-500 animate-pulse">
                🔮 {balance} Orbs
              </span>
              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">
                  <Crown className="h-3.5 w-3.5" />
                  2x Earning
                </span>
              )}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* ── Category Tabs ──────────────────────────────── */}
        <div className="shrink-0 -mx-1 overflow-x-auto scrollbar-none">
          <div className="flex gap-1.5 px-1 py-2">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-all
                  ${
                    activeTab === tab.key
                      ? "bg-purple-500 text-white shadow-md"
                      : "bg-card text-muted-foreground hover:bg-purple-500/10 hover:text-purple-500 border border-border/60"
                  }
                `}
              >
                {tab.emoji} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Items Grid ─────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 py-2">
            {items.map((item) => {
              const owned = hasItem(item.id);
              const isFree = item.orbCost === 0;
              const proLocked = item.proOnly && !isPro;
              const canAfford = balance >= item.orbCost;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-card border border-border/60 p-4 flex flex-col items-center gap-2 text-center"
                >
                  {/* Emoji icon */}
                  <span className="text-3xl leading-none">{item.emoji}</span>

                  {/* Name */}
                  <span className="text-sm font-bold text-foreground leading-tight">
                    {item.label}
                  </span>

                  {/* Price / Status */}
                  {isFree ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                      Free
                    </span>
                  ) : owned ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                      Owned ✓
                    </span>
                  ) : proLocked ? (
                    <div className="flex flex-col items-center gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-500">
                        <Lock className="h-3 w-3" />
                        PRO Only 👑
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
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-bold text-purple-500">
                        🔮 {item.orbCost}
                      </span>
                      <Button
                        size="sm"
                        disabled={!canAfford}
                        onClick={() => handleUnlock(item)}
                        className="rounded-xl bg-purple-500 text-white text-xs font-bold hover:bg-purple-600 disabled:opacity-40"
                      >
                        <Shield className="mr-1 h-3.5 w-3.5" />
                        Unlock
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────── */}
        <div className="shrink-0 border-t border-border pt-3 pb-1 text-center">
          <p className="text-xs text-muted-foreground">
            Earn more Orbs by studying! <strong>30/hr</strong> (60/hr for Pro)
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
