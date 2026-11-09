import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useSparkOrbs } from "@/lib/spark-orbs";
import { toast } from "sonner";
import { Crown, RotateCcw, Save, Sparkles } from "lucide-react";
import { StudiconRenderer } from "@/components/studicon/StudiconRenderer";
import {
  type StudiconConfig,
  type Pose,
  type CatalogItem,
  DEFAULT_STUDICON,
  STUDICON_CATALOG,
  POSE_OPTIONS,
} from "@/components/studicon/StudiconTypes";

// ─── Props ──────────────────────────────────────────────────────────────
interface StudiconCustomizerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | undefined;
  isPro: boolean;
}

// ─── Tab definitions ────────────────────────────────────────────────────
type TabKey =
  | "face"
  | "hair"
  | "hairColor"
  | "outfit"
  | "desk"
  | "accessory"
  | "prop"
  | "pet";

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: "face", label: "Face", emoji: "😊" },
  { key: "hair", label: "Hair", emoji: "💇" },
  { key: "hairColor", label: "Color", emoji: "🎨" },
  { key: "outfit", label: "Outfit", emoji: "👕" },
  { key: "desk", label: "Desk", emoji: "🪵" },
  { key: "accessory", label: "Accessories", emoji: "🎧" },
  { key: "prop", label: "Props", emoji: "📝" },
  { key: "pet", label: "Companions", emoji: "🐾" },
];

/** Map catalog item ID → the config value it represents */
function catalogIdToConfigValue(item: CatalogItem): string {
  // Strip the category prefix: "face_classic" → "classic", "hc_natural_dark" → "natural_dark"
  const prefixMap: Record<string, string> = {
    face: "face_",
    hair: "hair_",
    hairColor: "hc_",
    outfit: "outfit_",
    desk: "desk_",
    accessory: "acc_",
    prop: "prop_",
    pet: "pet_",
  };
  const prefix = prefixMap[item.category] ?? "";
  return item.id.startsWith(prefix) ? item.id.slice(prefix.length) : item.id;
}

/** Get the config value currently selected for a given category */
function getConfigValueForCategory(
  config: StudiconConfig,
  category: TabKey
): string {
  return config[category];
}

// ─── Component ──────────────────────────────────────────────────────────
export function StudiconCustomizerModal({
  open,
  onOpenChange,
  userId,
  isPro,
}: StudiconCustomizerModalProps) {
  const { balance, spendOrbs, hasItem } = useSparkOrbs(userId);

  const [config, setConfig] = useState<StudiconConfig>({ ...DEFAULT_STUDICON });
  const [savedConfig, setSavedConfig] = useState<StudiconConfig>({
    ...DEFAULT_STUDICON,
  });
  const [pose, setPose] = useState<Pose>("studying");
  const [activeTab, setActiveTab] = useState<TabKey>("face");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // ── Load current config from profiles on mount ──────────────────────
  const loadConfig = useCallback(async () => {
    if (!userId) return;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      if (error) throw error;

      const layout = (data?.focus_layout ?? {}) as Record<string, unknown>;
      if (
        layout.studicon &&
        typeof layout.studicon === "object" &&
        !Array.isArray(layout.studicon)
      ) {
        const loaded = layout.studicon as StudiconConfig;
        setConfig({ ...DEFAULT_STUDICON, ...loaded });
        setSavedConfig({ ...DEFAULT_STUDICON, ...loaded });
      } else {
        setConfig({ ...DEFAULT_STUDICON });
        setSavedConfig({ ...DEFAULT_STUDICON });
      }
    } catch {
      setConfig({ ...DEFAULT_STUDICON });
      setSavedConfig({ ...DEFAULT_STUDICON });
    } finally {
      setLoaded(true);
    }
  }, [userId]);

  useEffect(() => {
    if (open && userId) {
      setLoaded(false);
      loadConfig();
    }
  }, [open, userId, loadConfig]);

  // ── Equip an item ───────────────────────────────────────────────────
  const equipItem = (item: CatalogItem) => {
    const value = catalogIdToConfigValue(item);
    setConfig((prev) => ({ ...prev, [item.category]: value }));
  };

  // ── Attempt to unlock + equip ───────────────────────────────────────
  const handleUnlock = async (item: CatalogItem) => {
    const success = await spendOrbs(item.orbCost, item.label, item.id);
    if (success) {
      equipItem(item);
    }
  };

  // ── Save config ─────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      const currentLayout = (profile?.focus_layout ?? {}) as Record<
        string,
        unknown
      >;
      const updatedLayout = { ...currentLayout, studicon: config };

      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: updatedLayout })
        .eq("id", userId);

      if (error) throw error;

      setSavedConfig({ ...config });
      toast.success("Studicon saved! Your avatar has been updated.");
      onOpenChange(false);
    } catch {
      toast.error("Failed to save your Studicon. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ── Reset to default ───────────────────────────────────────────────
  const handleReset = () => {
    setConfig({ ...DEFAULT_STUDICON });
    toast("Reset to default Studicon.");
  };

  // ── Determine item status ──────────────────────────────────────────
  function getItemStatus(item: CatalogItem): {
    equipped: boolean;
    unlocked: boolean;
    proLocked: boolean;
  } {
    const currentVal = getConfigValueForCategory(config, item.category);
    const itemVal = catalogIdToConfigValue(item);
    const equipped = currentVal === itemVal;
    const isFree = item.orbCost === 0;
    const unlocked = isFree || hasItem(item.id);
    const proLocked = item.proOnly && !isPro;

    return { equipped, unlocked, proLocked };
  }

  // ── Filter catalog by active tab ───────────────────────────────────
  const filteredItems = STUDICON_CATALOG.filter(
    (item) => item.category === activeTab
  );

  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0">
        {/* ── Header ─────────────────────────────────────── */}
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-foreground text-lg font-bold">
                Customize Your Studicon
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm mt-1">
                Build your study avatar
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1.5 bg-card border border-border rounded-full px-3 py-1.5 text-sm font-medium text-foreground">
              <span>🔮</span>
              <span>{balance.toLocaleString()}</span>
              <span className="text-muted-foreground">Orbs</span>
            </div>
          </div>
        </DialogHeader>

        {/* ── Body: Preview + Tabs ────────────────────────── */}
        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
          {/* Preview Panel */}
          <div className="sm:w-[260px] flex-shrink-0 border-b sm:border-b-0 sm:border-r border-border bg-background flex flex-col items-center justify-center gap-3 py-5 px-4">
            {loaded ? (
              <StudiconRenderer config={config} pose={pose} size="desk" />
            ) : (
              <div className="h-40 w-40 animate-pulse rounded-xl bg-card" />
            )}
            {/* Pose toggle */}
            <div className="flex gap-1.5">
              {POSE_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPose(p)}
                  className={`px-3 py-1 text-xs rounded-full capitalize transition-colors ${
                    pose === p
                      ? "bg-brand text-white"
                      : "bg-card text-muted-foreground hover:text-foreground border border-border"
                  }`}
                >
                  {p === "studying" && "📚 "}
                  {p === "break" && "☕ "}
                  {p === "sleeping" && "😴 "}
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Selector Panel */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Tab bar */}
            <div className="flex overflow-x-auto gap-0.5 px-3 pt-3 pb-1 border-b border-border bg-background scrollbar-hide">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-t-lg whitespace-nowrap transition-colors ${
                    activeTab === tab.key
                      ? "bg-card text-foreground border border-border border-b-transparent -mb-px"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{tab.emoji}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Item grid */}
            <div className="flex-1 overflow-y-auto p-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {filteredItems.map((item) => {
                  const { equipped, unlocked, proLocked } =
                    getItemStatus(item);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (proLocked) {
                          window.location.href = "/premium";
                          return;
                        }
                        if (unlocked || equipped) {
                          equipItem(item);
                        }
                        // locked items: do nothing on tap, user must click unlock
                      }}
                      className={`relative flex flex-col items-center gap-1 p-3 rounded-xl border text-center transition-all ${
                        equipped
                          ? "border-brand bg-brand/10 ring-2 ring-brand/30"
                          : proLocked
                            ? "border-border bg-card/50 opacity-75"
                            : unlocked
                              ? "border-border bg-card hover:border-brand/50 hover:bg-brand/5"
                              : "border-border bg-card"
                      }`}
                    >
                      {/* Emoji icon */}
                      <span className="text-2xl leading-none">
                        {item.emoji}
                      </span>

                      {/* Label */}
                      <span className="text-xs font-medium text-foreground leading-tight">
                        {item.label}
                      </span>

                      {/* Status badge */}
                      {equipped ? (
                        <span className="text-[10px] font-semibold text-brand bg-brand/15 rounded-full px-2 py-0.5">
                          Equipped
                        </span>
                      ) : proLocked ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-500 bg-amber-500/10 rounded-full px-2 py-0.5">
                          <Crown className="h-3 w-3" />
                          PRO
                        </span>
                      ) : item.orbCost === 0 ? (
                        <span className="text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 rounded-full px-2 py-0.5">
                          Free
                        </span>
                      ) : unlocked ? (
                        <span className="text-[10px] font-semibold text-muted-foreground bg-card rounded-full px-2 py-0.5 border border-border">
                          Unlocked
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-purple-400 bg-purple-500/10 rounded-full px-2 py-0.5">
                          🔮 {item.orbCost}
                        </span>
                      )}

                      {/* Unlock button for locked (non-pro) items */}
                      {!equipped && !unlocked && !proLocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnlock(item);
                          }}
                          className="mt-0.5 text-[10px] font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-full px-2.5 py-0.5 transition-colors"
                        >
                          Unlock 🔮{item.orbCost}
                        </button>
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground text-sm">
                  <Sparkles className="h-8 w-8 mb-2 opacity-40" />
                  <p>No items in this category yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────── */}
        <DialogFooter className="px-6 py-4 border-t border-border bg-background flex flex-row items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground bg-transparent hover:bg-card border border-border rounded-lg transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Default
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold bg-brand text-white rounded-lg hover:bg-brand/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Save & Apply"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
