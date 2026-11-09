/**
 * Spark Avatar Customizer – Interactive Wardrobe Mirror.
 *
 * Customize hair, outfits, desks, accessories and companions.
 * Uses Spark Orbs for unlocking items and respects Pro VIP tiers.
 */
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Sparkles, Check, Lock, RotateCcw, Save } from "lucide-react";
import { AvatarRenderer } from "./AvatarRenderer";
import {
  AVATAR_CATALOG,
  DEFAULT_AVATAR,
  type AvatarCatalogItem,
  type AvatarConfig,
  type Pose,
} from "./AvatarTypes";
import { useSparkOrbs } from "@/lib/spark-orbs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface AvatarCustomizerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
}

const TABS: { key: AvatarCatalogItem["category"]; label: string; emoji: string }[] = [
  { key: "face", label: "Face", emoji: "😊" },
  { key: "hair", label: "Hair", emoji: "💇" },
  { key: "hairColor", label: "Color", emoji: "🎨" },
  { key: "outfit", label: "Outfit", emoji: "🧥" },
  { key: "desk", label: "Desk", emoji: "🪵" },
  { key: "lamp", label: "Lamp", emoji: "💡" },
  { key: "accessory", label: "Gear", emoji: "🎧" },
  { key: "prop", label: "Props", emoji: "📝" },
  { key: "pet", label: "Pets", emoji: "🐾" },
];

export function AvatarCustomizerModal({
  open,
  onOpenChange,
  userId,
  isPro,
}: AvatarCustomizerModalProps) {
  const { balance, spendOrbs, hasItem } = useSparkOrbs(userId);
  const [config, setConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [savedConfig, setSavedConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [testPose, setTestPose] = useState<Pose>("studying");
  const [activeTab, setActiveTab] = useState<AvatarCatalogItem["category"]>("face");
  const [saving, setSaving] = useState(false);

  // Load avatar on open
  useEffect(() => {
    if (!open || !userId) return;
    async function load() {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", userId!)
          .single();
        const fl = (data?.focus_layout as Record<string, any>) || {};
        const loaded = fl.avatar_config || fl.studicon || DEFAULT_AVATAR;
        setConfig(loaded);
        setSavedConfig(loaded);
      } catch {
        setConfig(DEFAULT_AVATAR);
        setSavedConfig(DEFAULT_AVATAR);
      }
    }
    void load();
  }, [open, userId]);

  const handleSelectTrait = (item: AvatarCatalogItem) => {
    // Check if locked
    const isUnlocked = item.orbCost === 0 || hasItem(item.id) || (item.proOnly && isPro);

    if (!isUnlocked) {
      if (item.proOnly && !isPro) {
        toast.error("This item requires SparkX Pro VIP!");
        return;
      }
      return;
    }

    // Extract value: e.g. "face_classic" -> "classic", "hc_natural_dark" -> "natural_dark"
    const prefix = item.id.split("_")[0];
    const val = item.id.replace(`${prefix}_`, "");

    setConfig((prev) => ({
      ...prev,
      [item.category]: val,
    }));
  };

  const handleUnlockItem = async (item: AvatarCatalogItem) => {
    if (item.proOnly && !isPro) {
      toast.error("This is an exclusive SparkX Pro VIP item!");
      return;
    }
    const success = await spendOrbs(item.orbCost, `Unlocked ${item.label}`, item.id);
    if (success) {
      handleSelectTrait(item);
    }
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      const fl = (profile?.focus_layout as Record<string, any>) || {};
      const updatedLayout = {
        ...fl,
        avatar_config: config,
        // Keep studicon key as fallback for backwards compatibility
        studicon: config,
      };

      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: updatedLayout as never })
        .eq("id", userId);

      if (error) throw error;
      setSavedConfig(config);
      toast.success("Avatar saved & equipped!");
      onOpenChange(false);
    } catch {
      toast.error("Failed to save avatar");
    } finally {
      setSaving(false);
    }
  };

  const currentTabItems = AVATAR_CATALOG.filter((i) => i.category === activeTab);
  const hasChanges = JSON.stringify(config) !== JSON.stringify(savedConfig);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl overflow-hidden p-0 rounded-3xl bg-card border-border shadow-2xl">
        <DialogHeader className="p-5 pb-3 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="font-display text-xl font-bold flex items-center gap-2">
              <Sparkles className="size-5 text-brand" /> Spark Avatar Studio
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Personalize your study desk character for Study Hall, Circles & Chats.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-purple-500/15 border border-purple-500/30 px-3 py-1 text-xs font-black text-purple-400">
            <span>🔮 {balance.toLocaleString()} Orbs</span>
          </div>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row h-[520px]">
          {/* Left Panel: Avatar Live Preview Mirror */}
          <div className="sm:w-64 p-5 bg-muted/20 border-b sm:border-b-0 sm:border-r border-border/60 flex flex-col items-center justify-between">
            <div className="w-full flex justify-center py-2">
              <div className="size-48 rounded-2xl bg-gradient-to-b from-brand/5 via-background to-card p-2 border border-border/60 shadow-inner flex items-center justify-center">
                <AvatarRenderer
                  config={config}
                  pose={testPose}
                  size="desk"
                  className="w-full h-full"
                />
              </div>
            </div>

            {/* Test Pose Switcher */}
            <div className="w-full space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block text-center">
                Test Pose
              </span>
              <div className="grid grid-cols-3 gap-1 bg-muted/50 p-1 rounded-xl">
                {(["studying", "break", "sleeping"] as Pose[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setTestPose(p)}
                    className={`py-1 text-[11px] font-bold rounded-lg capitalize transition ${
                      testPose === p
                        ? "bg-card text-foreground shadow-xs font-black"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p === "studying" ? "✍️ Study" : p === "break" ? "☕ Break" : "💤 Sleep"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Wardrobe Trait Selector */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Category Tabs */}
            <div className="flex gap-1 p-3 overflow-x-auto border-b border-border/60 scrollbar-none bg-muted/10">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                    activeTab === tab.key
                      ? "bg-brand text-white shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{tab.emoji}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Items Grid */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {currentTabItems.map((item) => {
                const prefix = item.id.split("_")[0];
                const val = item.id.replace(`${prefix}_`, "");
                const isSelected = config[item.category] === val;
                const isUnlocked = item.orbCost === 0 || hasItem(item.id) || (item.proOnly && isPro);

                return (
                  <div
                    key={item.id}
                    onClick={() => isUnlocked && handleSelectTrait(item)}
                    className={`relative rounded-2xl p-3 border text-center transition flex flex-col items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? "border-brand bg-brand/5 ring-2 ring-brand/30"
                        : "border-border/70 bg-card hover:border-brand/40 hover:bg-muted/30"
                    }`}
                  >
                    <div className="text-3xl mt-1">{item.emoji}</div>
                    <div className="min-w-0 w-full">
                      <p className="text-xs font-bold text-foreground truncate">{item.label}</p>
                    </div>

                    {/* Status Badge & Actions */}
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-brand bg-brand/10 px-2 py-0.5 rounded-full">
                        <Check className="size-3" /> Equipped
                      </span>
                    ) : isUnlocked ? (
                      <span className="text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {item.orbCost === 0 ? "Free" : "Unlocked"}
                      </span>
                    ) : item.proOnly && !isPro ? (
                      <Link
                        to="/premium"
                        className="inline-flex items-center gap-1 text-[10px] font-black text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Crown className="size-3" /> Pro VIP
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleUnlockItem(item);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-black text-purple-400 bg-purple-500/15 hover:bg-purple-500/25 px-2.5 py-0.5 rounded-full transition"
                      >
                        <Lock className="size-2.5" /> 🔮 {item.orbCost}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-border/60 bg-muted/10 flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfig(DEFAULT_AVATAR)}
                className="text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5 mr-1" /> Reset Default
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl font-bold"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!hasChanges || saving}
                  onClick={handleSave}
                  className="rounded-xl font-bold bg-brand text-white shadow-md active:scale-95"
                >
                  <Save className="size-3.5 mr-1" />
                  {saving ? "Saving…" : "Save & Equip"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
