import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, Crown, Lock, CheckCircle2, Heart, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { equipStudyiconModel } from "@/lib/live-study-presence";
import {
  STUDYICON_MODELS,
  STUDYICON_SITUATIONS,
  DEFAULT_STUDYICON_MODEL,
  type StudyiconCategory,
  type StudyiconModel,
  type StudyiconModelId,
  type StudyiconSituation,
} from "./StudyiconModels";
import { StudyiconRenderer } from "./StudyiconRenderer";
import { useSparkOrbs, useSparkEconomyConfig, getEffectiveBazaarPrice } from "@/lib/spark-orbs";

interface StudyiconPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
  currentModelId?: string;
  onModelEquipped?: (modelId: StudyiconModelId) => void;
}

type FilterChipId = "all" | "favorites" | "free" | StudyiconCategory;

const FILTER_CHIPS: { id: FilterChipId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "favorites", label: "❤️ Favorites" },
  { id: "free", label: "🆓 Free" },
  { id: "Growth", label: "🥚 Growth" },
  { id: "Wuxia", label: "⚔️ Wuxia" },
  { id: "Fantasy", label: "✨ Fantasy" },
  { id: "Cute", label: "🐾 Cute" },
  { id: "Anime", label: "🎓 Anime" },
  { id: "Neon", label: "🌌 Neon" },
];

const FAVORITES_KEY_PREFIX = "spark_favorite_studyicons_";

function readLocalFavorites(userId: string | undefined): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${FAVORITES_KEY_PREFIX}${userId ?? "anon"}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeLocalFavorites(userId: string | undefined, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${FAVORITES_KEY_PREFIX}${userId ?? "anon"}`, JSON.stringify(ids));
  } catch {}
}

export function StudyiconPickerModal({
  open,
  onOpenChange,
  userId,
  isPro,
  currentModelId = DEFAULT_STUDYICON_MODEL,
  onModelEquipped,
}: StudyiconPickerModalProps) {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<StudyiconModelId>(
    (currentModelId as StudyiconModelId) || DEFAULT_STUDYICON_MODEL
  );
  const [situationId, setSituationId] = useState<StudyiconSituation["id"]>("studying_1");
  const [isEquipping, setIsEquipping] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterChipId>("all");
  const [favorites, setFavorites] = useState<string[]>(() => readLocalFavorites(userId));

  useEffect(() => {
    setFavorites(readLocalFavorites(userId));
  }, [userId]);

  useEffect(() => {
    if (!open || !userId) return;
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", userId)
          .maybeSingle();
        if (!active) return;
        const layout = (data?.focus_layout ?? null) as Record<string, unknown> | null;
        const remoteFavs = layout?.["favorite_studyicons"];
        if (Array.isArray(remoteFavs)) {
          const valid = remoteFavs.filter((x): x is string => typeof x === "string");
          setFavorites(valid);
          writeLocalFavorites(userId, valid);
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [open, userId]);

  useEffect(() => {
    if (open && currentModelId) {
      setSelectedId(currentModelId as StudyiconModelId);
    }
  }, [open, currentModelId]);

  const previewSituation =
    STUDYICON_SITUATIONS.find((s) => s.id === situationId) ?? STUDYICON_SITUATIONS[2]!;

  const { balance, spendOrbs, hasItem, isOwner } = useSparkOrbs(userId);
  const { config: economyConfig } = useSparkEconomyConfig();

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STUDYICON_MODELS.filter((model) => {
      if (activeFilter === "favorites" && !favoriteSet.has(model.id)) return false;
      if (activeFilter === "free") {
        const effective = getEffectiveBazaarPrice(
          `studyicon_${model.id}`,
          model.orbCost,
          economyConfig
        );
        if (effective !== 0) return false;
      } else if (
        activeFilter !== "all" &&
        activeFilter !== "favorites" &&
        model.category !== activeFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        model.name.toLowerCase().includes(q) ||
        model.tagline.toLowerCase().includes(q) ||
        model.category.toLowerCase().includes(q) ||
        model.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [activeFilter, economyConfig, favoriteSet, searchQuery]);

  if (!economyConfig.avatar_enabled) return null;

  const selectedModel =
    STUDYICON_MODELS.find((m) => m.id === selectedId) ?? STUDYICON_MODELS[0]!;
  const selectedCost = getEffectiveBazaarPrice(
    `studyicon_${selectedModel.id}`,
    selectedModel.orbCost,
    economyConfig
  );

  const isUnlocked =
    selectedCost === 0 ||
    hasItem(`studyicon_${selectedModel.id}`) ||
    (selectedModel.proOnly && isPro) ||
    isOwner;

  const isEquipped = selectedId === currentModelId;
  const isSelectedFavorite = favoriteSet.has(selectedModel.id);

  const toggleFavorite = async (modelId: StudyiconModelId) => {
    const next = favoriteSet.has(modelId)
      ? favorites.filter((id) => id !== modelId)
      : [...favorites, modelId];
    setFavorites(next);
    writeLocalFavorites(userId, next);

    if (!userId) return;
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();
      const currentLayout = (profile?.focus_layout ?? {}) as Record<string, unknown>;
      await supabase
        .from("profiles")
        .update({
          focus_layout: { ...currentLayout, favorite_studyicons: next },
        } as any)
        .eq("id", userId);
    } catch {}
  };

  const handleEquip = async (model: StudyiconModel) => {
    if (!userId) return;
    setIsEquipping(true);
    try {
      await equipStudyiconModel(userId, model.id, qc);
      toast.success(`Equipped ${model.name}! Now visible in your circle study hall.`);
      onModelEquipped?.(model.id);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to equip Spark Avatar");
    } finally {
      setIsEquipping(false);
    }
  };

  const handleUnlockAndEquip = async (model: StudyiconModel) => {
    if (model.proOnly && !isPro && !isOwner) {
      toast.error("This model is exclusive to SparkX Pro members!");
      return;
    }

    if (isOwner) {
      await handleEquip(model);
      return;
    }

    const cost = getEffectiveBazaarPrice(`studyicon_${model.id}`, model.orbCost, economyConfig);
    const success = await spendOrbs(
      cost,
      `Unlock ${model.name}`,
      `studyicon_${model.id}`
    );

    if (success) {
      await handleEquip(model);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-hidden flex flex-col bg-background">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground flex-wrap">
            <span className="flex items-center gap-2 text-lg font-black">
              <Sparkles className="h-5 w-5 text-brand" />
              Choose Your Spark Companion ({STUDYICON_MODELS.length})
            </span>
            {economyConfig.enabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 border border-purple-500/30 px-3 py-1 text-xs font-black text-purple-500">
                🔮 {isOwner ? "999,999 (👑 Owner)" : `${balance} Orbs`}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* ── Center Content: Live Preview Stage + Searchable Companion Catalog ── */}
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pr-1">
          {/* Top Preview Mirror & Evolution Stage Switcher */}
          <div className="relative rounded-3xl border border-border/70 bg-gradient-to-b from-card via-card to-muted/30 p-5 flex flex-col items-center text-center space-y-3 shadow-xs">
            <button
              type="button"
              onClick={() => void toggleFavorite(selectedModel.id)}
              className={`absolute top-4 right-4 rounded-full p-2 border transition ${
                isSelectedFavorite
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                  : "bg-background/80 border-border/70 text-muted-foreground hover:text-rose-500"
              }`}
              title={isSelectedFavorite ? "Remove from Favorites" : "Save to Favorites"}
              aria-label={isSelectedFavorite ? "Remove from Favorites" : "Save to Favorites"}
            >
              <Heart className={`size-4 ${isSelectedFavorite ? "fill-current" : ""}`} />
            </button>

            {/* Live Companion Rendering */}
            <div className="size-44 sm:size-48 rounded-2xl bg-background/80 shadow-inner flex items-center justify-center p-2 relative overflow-hidden">
              <StudyiconRenderer
                modelId={selectedModel.id}
                pose={previewSituation.pose}
                forceTier={previewSituation.tier > 0 ? previewSituation.tier : undefined}
                size="desk"
                className="w-full h-full object-contain"
              />
            </div>

            {/* Companion Name, Category & Tagline */}
            <div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span className="font-display text-base font-black text-foreground">
                  {selectedModel.name}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                  {selectedModel.category}
                </span>
                {selectedModel.isGrowth && (
                  <span className="rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2 py-0.5 text-[10px] font-bold">
                    🥚 Evolves as you study
                  </span>
                )}
                {isEquipped && (
                  <span className="rounded-full bg-emerald-500/15 text-emerald-500 px-2 py-0.5 text-[10px] font-black uppercase">
                    Equipped ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                {selectedModel.description}
              </p>
            </div>

            {/* 12-Stage Daily Evolution Preview Scrubber */}
            <div className="space-y-1.5 w-full flex flex-col items-center">
              <div className="flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl bg-background border border-border/60 max-w-xl">
                {STUDYICON_SITUATIONS.map((sit) => (
                  <button
                    key={sit.id}
                    type="button"
                    onClick={() => setSituationId(sit.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                      situationId === sit.id
                        ? "bg-brand text-brand-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                    title={sit.label}
                  >
                    {sit.emoji} {sit.shortLabel}
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-medium text-muted-foreground">
                <span className="font-bold text-foreground">{previewSituation.label}:</span>{" "}
                {previewSituation.description}
              </p>
            </div>

            {/* Equip / Unlock CTA Button */}
            <div className="pt-1 w-full max-w-xs">
              {isEquipped ? (
                <Button disabled size="sm" className="w-full rounded-xl font-bold text-xs">
                  <CheckCircle2 className="size-4 mr-1 text-emerald-500" />
                  Currently Equipped
                </Button>
              ) : isUnlocked ? (
                <Button
                  size="sm"
                  onClick={() => handleEquip(selectedModel)}
                  disabled={isEquipping}
                  className="w-full rounded-xl font-bold text-xs bg-brand text-brand-foreground hover:opacity-90 shadow-sm"
                >
                  {isEquipping ? "Equipping..." : `Equip ${selectedModel.name}`}
                </Button>
              ) : selectedModel.proOnly ? (
                <Button
                  asChild
                  size="sm"
                  className="w-full rounded-xl font-bold text-xs bg-pink-600 hover:bg-pink-700 text-white"
                >
                  <Link to="/premium">
                    <Crown className="size-3.5 mr-1" /> Unlock with Pro Pass
                  </Link>
                </Button>
              ) : economyConfig.enabled ? (
                <Button
                  size="sm"
                  onClick={() => handleUnlockAndEquip(selectedModel)}
                  className="w-full rounded-xl font-bold text-xs bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                >
                  Unlock & Equip for 🔮 {selectedCost} Orbs
                </Button>
              ) : (
                <Button
                  disabled
                  size="sm"
                  variant="secondary"
                  className="w-full rounded-xl font-bold text-xs"
                >
                  <Lock className="size-3.5 mr-1" /> Unlock Currently Unavailable
                </Button>
              )}
            </div>
          </div>

          {/* Search & Category Filter Bar */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Companion Catalog ({filteredModels.length} of {STUDYICON_MODELS.length})
              </span>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search companions or tags..."
                  className="w-full rounded-xl border border-border bg-card pl-8 pr-7 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="Clear search"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_CHIPS.map((chip) => {
                const label =
                  chip.id === "all"
                    ? `${chip.label} (${STUDYICON_MODELS.length})`
                    : chip.id === "favorites"
                    ? `${chip.label} (${favorites.length})`
                    : chip.label;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setActiveFilter(chip.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition ${
                      activeFilter === chip.id
                        ? "border-brand bg-brand/15 text-brand"
                        : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Catalog Grid of Filtered Companions */}
            {filteredModels.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                No companions matched your filter. Try clearing search or switching categories.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {filteredModels.map((model) => {
                  const effectiveCost = getEffectiveBazaarPrice(
                    `studyicon_${model.id}`,
                    model.orbCost,
                    economyConfig
                  );
                  const isSelected = selectedId === model.id;
                  const isFav = favoriteSet.has(model.id);
                  const unlocked =
                    effectiveCost === 0 ||
                    hasItem(`studyicon_${model.id}`) ||
                    (model.proOnly && isPro) ||
                    isOwner;

                  return (
                    <div
                      key={model.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedId(model.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(model.id);
                        }
                      }}
                      className={`group relative cursor-pointer rounded-2xl border p-2.5 flex flex-col items-center gap-1.5 text-center transition-all ${
                        isSelected
                          ? "border-brand bg-brand/10 ring-2 ring-brand/30 shadow-sm"
                          : "border-border/70 bg-card hover:border-brand/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleFavorite(model.id);
                        }}
                        className={`absolute top-2 right-2 rounded-full p-1 transition ${
                          isFav
                            ? "text-rose-500"
                            : "text-muted-foreground/50 opacity-0 group-hover:opacity-100 hover:text-rose-500"
                        }`}
                        title={isFav ? "Remove favorite" : "Add to favorites"}
                        aria-label={isFav ? `Unfavorite ${model.name}` : `Favorite ${model.name}`}
                      >
                        <Heart className={`size-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>

                      {/* Mini Companion Sprite Preview */}
                      <div className="size-16 rounded-xl bg-background/90 p-1 flex items-center justify-center border border-border/50">
                        <StudyiconRenderer modelId={model.id} pose="studying" size="avatar" />
                      </div>

                      <div className="min-w-0 w-full">
                        <p className="font-display text-xs font-bold text-foreground truncate">
                          {model.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {model.tagline}
                        </p>
                      </div>

                      {/* Cost / Badge */}
                      <div className="mt-auto pt-0.5 flex items-center gap-1 flex-wrap justify-center">
                        {effectiveCost === 0 ? (
                          <span className="rounded-full bg-emerald-500/15 text-emerald-500 px-2 py-0.5 text-[10px] font-bold">
                            Free
                          </span>
                        ) : model.proOnly ? (
                          <span className="rounded-full bg-pink-500/15 text-pink-500 px-2 py-0.5 text-[10px] font-black flex items-center gap-1">
                            <Crown className="size-2.5" /> PRO VIP
                          </span>
                        ) : unlocked ? (
                          <span className="rounded-full bg-emerald-500/15 text-emerald-500 px-2 py-0.5 text-[10px] font-bold">
                            Unlocked ✓
                          </span>
                        ) : economyConfig.enabled ? (
                          <span className="rounded-full bg-purple-500/15 text-purple-500 px-2 py-0.5 text-[10px] font-bold font-mono">
                            🔮 {effectiveCost}
                          </span>
                        ) : (
                          <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px] font-bold flex items-center gap-1">
                            <Lock className="size-2.5" /> Locked
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Footer ───────────────────────────────────────── */}
        <div className="shrink-0 border-t border-border pt-2.5 pb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Seated in your Study Circle's Hall</span>
          <span>11 progressive flames & emotions (0m → 10h+)</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
