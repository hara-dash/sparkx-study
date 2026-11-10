import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, Crown, Lock, CheckCircle2, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import {
  STUDYICON_MODELS,
  STUDYICON_SITUATIONS,
  DEFAULT_STUDYICON_MODEL,
  normalizeModelId,
  type StudyiconModel,
  type StudyiconModelId,
  type StudyiconSituation,
} from "./StudyiconModels";
import { StudyiconRenderer } from "./StudyiconRenderer";
import { useSparkOrbs } from "@/lib/spark-orbs";

interface StudyiconPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
  currentModelId?: string;
  onModelEquipped?: (modelId: StudyiconModelId) => void;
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
  const normalizedCurrent = normalizeModelId(currentModelId);
  const [selectedId, setSelectedId] = useState<StudyiconModelId>(
    normalizedCurrent || DEFAULT_STUDYICON_MODEL
  );
  const [situationId, setSituationId] = useState<StudyiconSituation["id"]>("stage3");
  const [isEquipping, setIsEquipping] = useState(false);

  const previewSituation =
    STUDYICON_SITUATIONS.find((s) => s.id === situationId) ?? STUDYICON_SITUATIONS[2]!;

  const { balance, spendOrbs, hasItem, isOwner } = useSparkOrbs(userId);

  const selectedModel =
    STUDYICON_MODELS.find((m) => m.id === selectedId) ?? STUDYICON_MODELS[0]!;

  const isUnlocked =
    selectedModel.orbCost === 0 ||
    hasItem(`studyicon_${selectedModel.id}`) ||
    (selectedModel.proOnly && isPro) ||
    isOwner;

  const isEquipped = selectedId === normalizedCurrent;

  const handleEquip = async (model: StudyiconModel) => {
    if (!userId) return;
    setIsEquipping(true);
    try {
      // 1. Fetch current focus_layout
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      const currentLayout = (profile?.focus_layout ?? {}) as Record<string, unknown>;

      // 2. Update studyicon_model
      const updatedLayout = {
        ...currentLayout,
        studyicon_model: model.id,
      };

      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: updatedLayout })
        .eq("id", userId);

      if (error) throw error;

      toast.success(`Equipped ${model.name}! Now live in your Circle Focus Hall.`);
      onModelEquipped?.(model.id);
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["circle-live-study"] });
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

    const success = await spendOrbs(
      model.orbCost,
      `Unlock ${model.name}`,
      `studyicon_${model.id}`
    );

    if (success) {
      await handleEquip(model);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col bg-background">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground flex-wrap">
            <span className="flex items-center gap-2 text-lg font-black">
              <Sparkles className="h-5 w-5 text-brand" />
              Spark Avatar Collection
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 border border-purple-500/30 px-3 py-1 text-xs font-black text-purple-500">
              🔮 {isOwner ? "999,999 (👑 Owner)" : `${balance} Orbs`}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* ── Center Content: Live Preview Stage + Model Catalog ── */}
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pr-1">
          {/* Top Preview Mirror & Pose Switcher */}
          <div className="rounded-3xl border border-border/70 bg-gradient-to-b from-card via-card to-muted/30 p-5 flex flex-col items-center text-center space-y-3 shadow-xs">
            {/* Live Animated Collector Card Preview */}
            <div className="size-48 sm:size-56 relative">
              <StudyiconRenderer
                modelId={selectedModel.id}
                pose={previewSituation.pose}
                forceStage={previewSituation.stage}
                size="desk"
              />
            </div>

            {/* Model Name, Rarity & Current Stage Lore */}
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs"
                  style={{ backgroundColor: selectedModel.rarityColor }}
                >
                  {selectedModel.rarity}
                </span>
                <span className="font-display text-base font-black text-foreground">
                  {selectedModel.emoji} {selectedModel.name}
                </span>
                {isEquipped && (
                  <span className="rounded-full bg-emerald-500/15 text-emerald-500 px-2 py-0.5 text-[10px] font-black uppercase">
                    Equipped ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {selectedModel.description}
              </p>
            </div>

            {/* Interactive 4-Stage Visual Evolution Strip (YPT Style!) */}
            <div className="w-full space-y-2 pt-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                4-Stage Daily Study Evolution (Tap to Preview)
              </p>
              <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
                {selectedModel.stages.map((st) => {
                  const active = previewSituation.stage === st.stage && previewSituation.id !== "break";
                  const mapId: StudyiconSituation["id"] =
                    st.stage === 1
                      ? "stage1"
                      : st.stage === 2
                      ? "stage2"
                      : st.stage === 3
                      ? "stage3"
                      : "stage4";

                  return (
                    <button
                      key={st.stage}
                      type="button"
                      onClick={() => setSituationId(mapId)}
                      className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 transition ${
                        active
                          ? "border-brand bg-brand/10 ring-1 ring-brand/40 shadow-xs"
                          : "border-border/60 bg-background/60 hover:border-border"
                      }`}
                    >
                      <div className="w-full aspect-square relative">
                        <StudyiconRenderer
                          modelId={selectedModel.id}
                          pose={st.stage === 1 ? "sleeping" : "studying"}
                          forceStage={st.stage}
                          size="avatar"
                        />
                      </div>
                      <span className="text-[9px] font-black text-foreground leading-none">
                        Stg {st.stage}
                      </span>
                      <span className="text-[8px] font-semibold text-muted-foreground truncate max-w-full leading-none">
                        {st.hoursLabel.split("·")[0]?.trim()}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setSituationId("break")}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold transition border ${
                    situationId === "break"
                      ? "bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-400"
                      : "border-border/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  ☕ Preview Break State
                </button>
              </div>
            </div>

            {/* Equip / Unlock CTA Button */}
            <div className="pt-2 w-full max-w-xs">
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
                <Button asChild size="sm" className="w-full rounded-xl font-bold text-xs bg-pink-600 hover:bg-pink-700 text-white">
                  <Link to="/premium">
                    <Crown className="size-3.5 mr-1" /> Unlock with Pro Pass
                  </Link>
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => handleUnlockAndEquip(selectedModel)}
                  className="w-full rounded-xl font-bold text-xs bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                >
                  Unlock & Equip for 🔮 {selectedModel.orbCost} Orbs
                </Button>
              )}
            </div>
          </div>

          {/* Catalog Grid of Available Cards */}
          <div className="space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
              Select Focus Legend ({STUDYICON_MODELS.length} Collector Cards)
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {STUDYICON_MODELS.map((model) => {
                const isSelected = selectedId === model.id;
                const unlocked =
                  model.orbCost === 0 ||
                  hasItem(`studyicon_${model.id}`) ||
                  (model.proOnly && isPro) ||
                  isOwner;

                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setSelectedId(model.id)}
                    className={`rounded-2xl border p-2.5 flex flex-col items-center gap-2 text-center transition-all ${
                      isSelected
                        ? "border-brand bg-brand/10 ring-2 ring-brand/30 shadow-sm"
                        : "border-border/70 bg-card hover:border-brand/40"
                    }`}
                  >
                    {/* Card Portrait Preview */}
                    <div className="w-20 aspect-square relative">
                      <StudyiconRenderer modelId={model.id} pose="studying" forceStage={4} size="avatar" />
                    </div>

                    <div className="min-w-0 w-full">
                      <span
                        className="inline-block rounded px-1.5 py-0.2 text-[8px] font-black uppercase text-white mb-0.5"
                        style={{ backgroundColor: model.rarityColor }}
                      >
                        {model.rarity}
                      </span>
                      <p className="font-display text-xs font-bold text-foreground truncate">
                        {model.emoji} {model.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {model.tagline}
                      </p>
                    </div>

                    {/* Cost / Badge */}
                    <div className="mt-1">
                      {model.orbCost === 0 ? (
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
                      ) : (
                        <span className="rounded-full bg-purple-500/15 text-purple-500 px-2 py-0.5 text-[10px] font-bold font-mono">
                          🔮 {model.orbCost}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Footer ───────────────────────────────────────── */}
        <div className="shrink-0 border-t border-border pt-2.5 pb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Seated in your Study Circle's Hall</span>
          <span className="font-semibold text-foreground">Live Synced ⚡</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
