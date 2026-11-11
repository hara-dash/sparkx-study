import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Sparkles,
  Coins,
  Palette,
  Users,
  Shield,
  Save,
  RotateCcw,
  PlusCircle,
  Gift,
  CheckCircle2,
  Tv,
  Bot,
  Zap,
  TrendingUp,
  Search,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  STUDYICON_MODELS,
  STUDYICON_SITUATIONS,
  type StudyiconModel,
  type StudyiconModelId,
  type StudyiconSituation,
  DEFAULT_STUDYICON_MODEL,
  getStudyiconModel,
} from "@/components/studyicon/StudyiconModels";
import { StudyiconRenderer } from "@/components/studyicon/StudyiconRenderer";
import {
  DEFAULT_ECONOMY_CONFIG,
  type SparkEconomyConfig,
  type SparkOrbsState,
  adminFetchStudentOrbs,
  adminAdjustStudentOrbs,
  adminResetStudentOrbs,
  adminUnlockItemForStudent,
  useSparkOrbs,
  writeCachedEconomyConfig,
} from "@/lib/spark-orbs";
import { useUser } from "@/lib/auth";
import { equipStudyiconModel } from "@/lib/live-study-presence";
import { BazaarPriceEditor } from "@/components/owner/BazaarPriceEditor";
import { ReferralStudioPanel } from "@/components/owner/ReferralStudioPanel";

export function AvatarAndEconomyStudio() {
  const qc = useQueryClient();
  const { user } = useUser();
  const {
    rawBalance,
    normalOrbsMode,
    setUnlimitedOwnerOrbs,
    setOwnerTestOrbs,
  } = useSparkOrbs(user?.id);
  const [customTestOrbs, setCustomTestOrbs] = useState<number>(0);
  const [subTab, setSubTab] = useState<"features" | "economy" | "referrals" | "avatar-tester" | "students">(
    "features"
  );

  // ─── Load Config from app_config ─────────────────────────────────
  const configQuery = useQuery({
    queryKey: ["app-config-economy"],
    queryFn: async (): Promise<SparkEconomyConfig> => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "spark_economy_config")
        .maybeSingle();

      if (error || !data) return DEFAULT_ECONOMY_CONFIG;
      return { ...DEFAULT_ECONOMY_CONFIG, ...(data.value as Record<string, unknown>) };
    },
  });

  const [formConfig, setFormConfig] = useState<SparkEconomyConfig>(DEFAULT_ECONOMY_CONFIG);

  // Sync state once fetched
  const [hasInitialized, setHasInitialized] = useState(false);
  if (configQuery.data && !hasInitialized) {
    setFormConfig(configQuery.data);
    setHasInitialized(true);
  }

  const saveConfig = useMutation({
    mutationFn: async (cfg: SparkEconomyConfig) => {
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from("app_config").upsert(
        {
          key: "spark_economy_config",
          value: cfg as any,
          updated_at: nowIso,
        },
        { onConflict: "key" }
      );
      if (error) throw error;

      // Keep legacy app_config.flags in sync so either Owner panel stays consistent
      const { data: flagsRow } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "flags")
        .maybeSingle();
      const existingFlags =
        flagsRow?.value && typeof flagsRow.value === "object" && !Array.isArray(flagsRow.value)
          ? (flagsRow.value as Record<string, unknown>)
          : {};
      await supabase.from("app_config").upsert(
        {
          key: "flags",
          value: {
            ...existingFlags,
            yptFocusRoom: cfg.study_hall_enabled,
            studiconAvatar: cfg.avatar_enabled,
            sparkOrbs: cfg.enabled,
            ghostRival: cfg.ghost_rival_enabled,
          },
          updated_at: nowIso,
        },
        { onConflict: "key" }
      );

      writeCachedEconomyConfig(cfg);
      return cfg;
    },
    onSuccess: (saved) => {
      toast.success("Economy & Avatar configuration saved! Changes live across app.");
      qc.setQueryData(["app-config-economy"], saved);
      void qc.invalidateQueries({ queryKey: ["app-config-economy"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to save configuration");
    },
  });

  // ─── Studyicon Live Tester State ─────────────────────────────────
  const [testModelId, setTestModelId] = useState<StudyiconModelId>(DEFAULT_STUDYICON_MODEL);
  const [testSituationId, setTestSituationId] = useState<StudyiconSituation["id"]>("studying_2");
  const [isEquippingToOwner, setIsEquippingToOwner] = useState(false);

  const testSituation =
    STUDYICON_SITUATIONS.find((s) => s.id === testSituationId) ?? STUDYICON_SITUATIONS[2]!;

  const handleEquipToOwner = async (modelId: StudyiconModelId, modelName: string) => {
    if (!user?.id) return;
    setIsEquippingToOwner(true);
    try {
      await equipStudyiconModel(user.id, modelId, qc);
      toast.success(`Equipped ${modelName} to your profile! Active in your circle study hall.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to equip model");
    } finally {
      setIsEquippingToOwner(false);
    }
  };

  // ─── Student Balance Manager State ────────────────────────────────
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<{ id: string; name: string } | null>(null);
  const [studentOrbs, setStudentOrbs] = useState<SparkOrbsState | null>(null);
  const [grantAmount, setGrantAmount] = useState<number>(100);
  const [grantReason, setGrantReason] = useState<string>("Owner community bonus");
  const [isSearching, setIsSearching] = useState(false);

  // Search students query
  const searchStudents = async () => {
    if (!studentSearch.trim()) return;
    setIsSearching(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name")
        .or(`display_name.ilike.%${studentSearch.trim()}%,id.eq.${studentSearch.trim()}`)
        .limit(8);

      if (error) throw error;
      if (!data || data.length === 0) {
        toast.info("No students found matching query");
        return;
      }
      const first = data[0];
      setSelectedStudent({ id: first.id, name: first.display_name || "Unnamed Student" });
      const orbs = await adminFetchStudentOrbs(first.id);
      setStudentOrbs(orbs);
      toast.success(`Loaded profile for ${first.display_name || first.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to search student");
    } finally {
      setIsSearching(false);
    }
  };

  const handleGrant = async () => {
    if (!selectedStudent) return;
    try {
      const updated = await adminAdjustStudentOrbs(selectedStudent.id, grantAmount, grantReason);
      setStudentOrbs(updated);
      toast.success(`Successfully granted +${grantAmount} Spark Orbs to ${selectedStudent.name}!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to grant Orbs");
    }
  };

  const handleReset = async () => {
    if (!selectedStudent) return;
    if (!confirm(`Are you sure you want to reset all Orbs for ${selectedStudent.name}?`)) return;
    try {
      const reset = await adminResetStudentOrbs(selectedStudent.id);
      setStudentOrbs(reset);
      toast.success(`Reset Orbs balance for ${selectedStudent.name}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to reset Orbs");
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── Top Studio Banner ─────────────────────────────────── */}
      <div className="rounded-3xl border border-purple-500/20 bg-gradient-to-r from-purple-500/10 via-brand/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-purple-500/20 grid place-items-center text-2xl shadow-inner">
              🔮
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-black tracking-tight text-foreground">
                  Spark Avatars & Economy Studio
                </h2>
                <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-black text-purple-600 dark:text-purple-400">
                  OWNER CONTROL
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tune virtual currency rates, toggle beta features, inspect avatar traits, and manage student balances.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {formConfig.enabled && (
              normalOrbsMode ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={setUnlimitedOwnerOrbs}
                  className="font-bold gap-1 text-xs text-amber-600 dark:text-amber-400 border-amber-500/40 hover:bg-amber-500/10 shadow-sm"
                >
                  👑 Exit Normal Test ({rawBalance} 🔮) → Unlimited
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void setOwnerTestOrbs(0, false)}
                    className="font-bold gap-1 text-xs text-foreground border-border hover:bg-muted shadow-sm"
                  >
                    🧪 Make My Orbs 0 (Test Mode)
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={setUnlimitedOwnerOrbs}
                    className="font-bold gap-1 text-xs text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10 shadow-sm"
                  >
                    👑 Refill 999,999 🔮
                  </Button>
                </>
              )
            )}
            <Button
              onClick={() => saveConfig.mutate(formConfig)}
              disabled={saveConfig.isPending}
              className="font-bold gap-1.5 shadow-md"
            >
              <Save className="size-4" />
              {saveConfig.isPending ? "Saving..." : "Save All Changes"}
            </Button>
          </div>
        </div>

        {/* Sub Navigation */}
        <div className="flex items-center gap-2 mt-6 overflow-x-auto pb-1 border-b border-border/50">
          {[
            { id: "features", label: "Feature Flags ⚡", icon: Zap },
            { id: "economy", label: "Orbs, Test Lab & Bazaar Prices 🪙", icon: Coins },
            { id: "referrals", label: "Refer & Earn (Beta) 🎁", icon: Gift },
            { id: "avatar-tester", label: "Spark Avatar Studio 🎨", icon: Palette },
            { id: "students", label: "Student Balances & Grants 🎒", icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  active
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── TAB 1: Feature Flags ───────────────────────────────── */}
      {subTab === "features" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Spark Study Hall */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-blue-500/10 grid place-items-center text-xl">
                  🏛️
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Spark Study Hall (Desks Grid)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Live visual room with individual desks, animated student avatars, and focus timers.
                  </p>
                </div>
              </div>
              <Switch
                checked={formConfig.study_hall_enabled}
                onCheckedChange={(c) => setFormConfig({ ...formConfig, study_hall_enabled: c })}
              />
            </div>
            <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Max visible desks per room</span>
              <Input
                type="number"
                className="w-24 h-8 text-xs font-bold text-right"
                value={formConfig.study_hall_max_desks}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, study_hall_max_desks: Number(e.target.value) || 24 })
                }
              />
            </div>
          </div>

          {/* Spark Avatars */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-purple-500/10 grid place-items-center text-xl">
                  ✨
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Spark Avatar System
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Customizable chibi student avatars across profile, Study Hall desks, and study chats.
                  </p>
                </div>
              </div>
              <Switch
                checked={formConfig.avatar_enabled}
                onCheckedChange={(c) => setFormConfig({ ...formConfig, avatar_enabled: c })}
              />
            </div>
            <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Avatar Customizer in Profile</span>
              <span className={`font-semibold ${formConfig.avatar_enabled ? "text-emerald-500" : "text-rose-500"}`}>
                {formConfig.avatar_enabled ? "Active" : "Paused App-Wide"}
              </span>
            </div>
          </div>

          {/* Spark Orbs & Economy */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500/10 grid place-items-center text-xl">
                  🪙
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Spark Orbs Virtual Currency
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Allows students to earn Orbs by focusing and spend them in the Bazaar on Streak Savers & Traits.
                  </p>
                </div>
              </div>
              <Switch
                checked={formConfig.enabled}
                onCheckedChange={(c) => setFormConfig({ ...formConfig, enabled: c })}
              />
            </div>
            <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Bazaar Store Access</span>
              <span className="font-semibold text-foreground">{formConfig.enabled ? "Open" : "Paused"}</span>
            </div>
          </div>

          {/* Ghost Study Rival */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-pink-500/10 grid place-items-center text-xl">
                  👻
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Ghost Study Rival (Pro Feature)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Simulated AI peer with adaptive study speeds to keep students motivated and focused.
                  </p>
                </div>
              </div>
              <Switch
                checked={formConfig.ghost_rival_enabled}
                onCheckedChange={(c) => setFormConfig({ ...formConfig, ghost_rival_enabled: c })}
              />
            </div>
            <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">VIP Tier</span>
              <span className="font-semibold text-pink-500">Pro Pass Only</span>
            </div>
          </div>

          {/* AI Smart Debrief */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-emerald-500/10 grid place-items-center text-xl">
                  🧠
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    AI Smart Debrief (Pro Feature)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Generates an instant psychological & productivity critique after each focus session using Gemini.
                  </p>
                </div>
              </div>
              <Switch
                checked={formConfig.ai_debrief_enabled}
                onCheckedChange={(c) => setFormConfig({ ...formConfig, ai_debrief_enabled: c })}
              />
            </div>
          </div>

          {/* Refer & Earn (Beta) Quick Jump */}
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-brand/15 grid place-items-center text-xl">
                  🎁
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Refer &amp; Earn (Beta)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Reward both friends when invited users complete a focus session, or discontinue anytime.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSubTab("referrals")}
                className="text-xs font-bold shrink-0"
              >
                Configure →
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: Spark Orbs Test Lab, Rates & Bazaar Prices ─────── */}
      {subTab === "economy" && (
        <div className="space-y-6">
          {/* Owner Wallet Test Sandbox */}
          <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-bold text-foreground">
                    Owner Orbs Testing Lab (Normal User Simulation)
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      normalOrbsMode
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "bg-purple-500/15 text-purple-600 dark:text-purple-400"
                    }`}
                  >
                    {normalOrbsMode ? `Normal User Mode · ${rawBalance} 🔮` : "Unlimited Owner Bypass (999,999 🔮)"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set your balance to 0 Orbs (and optionally re-lock items) to experience Spark Bazaar, Avatars &amp; Referrals as a normal user without losing Owner access.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={normalOrbsMode && rawBalance === 0 ? "default" : "outline"}
                onClick={() => void setOwnerTestOrbs(0, false)}
                className="font-bold text-xs gap-1.5"
              >
                🪙 Make My Orbs 0 (Test as Normal User)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void setOwnerTestOrbs(0, true)}
                className="font-bold text-xs gap-1.5 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
              >
                🧹 Fresh User Reset (0 🔮 + Re-lock Items)
              </Button>
              <div className="flex items-center gap-1.5 ml-auto">
                <Input
                  type="number"
                  min={0}
                  max={999999}
                  value={customTestOrbs}
                  onChange={(e) => setCustomTestOrbs(Math.max(0, Number(e.target.value) || 0))}
                  className="w-24 h-8 text-xs font-mono font-bold text-right"
                  placeholder="Orbs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => void setOwnerTestOrbs(customTestOrbs, false)}
                  className="font-bold text-xs h-8"
                >
                  Set Balance
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={setUnlimitedOwnerOrbs}
                  className="font-bold text-xs h-8 bg-purple-600 hover:bg-purple-700 text-white"
                >
                  👑 Unlimited (999,999)
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="font-display text-base font-bold text-foreground">
              Spark Orbs Microtransaction Economics & Store Rules
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Spark Orbs are a purchased premium currency (not awarded automatically by studying). Standard conversion rate: 1 Streak Saver = 100 Orbs = ₹20.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {/* Streak Saver Price */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Streak Saver Price (Bazaar)</span>
                <span className="text-emerald-500 font-mono text-sm">{formConfig.streak_saver_price} 🔮</span>
              </label>
              <Input
                type="number"
                min={0}
                max={10000}
                className="font-bold text-sm"
                value={formConfig.streak_saver_price}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setFormConfig({
                    ...formConfig,
                    streak_saver_price: val,
                    bazaar_price_overrides: {
                      ...(formConfig.bazaar_price_overrides ?? {}),
                      streak_saver_shield: val,
                    },
                  });
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                Synced with Streak Saver Shield in Bazaar below.
              </p>
            </div>

            {/* Base Daily Streak Bonus */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Daily Check-in Bonus</span>
                <span className="text-amber-500 font-mono text-sm">{formConfig.streak_bonus_base} 🔮</span>
              </label>
              <Input
                type="number"
                min={5}
                max={200}
                className="font-bold text-sm"
                value={formConfig.streak_bonus_base}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, streak_bonus_base: Math.max(5, Number(e.target.value) || 25) })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Orbs granted upon opening the app and starting 1st daily session.
              </p>
            </div>

            {/* 7-Day Streak Bonus */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>7-Day Streak Milestone</span>
                <span className="text-amber-500 font-mono text-sm">{formConfig.streak_bonus_7day} 🔮</span>
              </label>
              <Input
                type="number"
                min={10}
                max={500}
                className="font-bold text-sm"
                value={formConfig.streak_bonus_7day}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, streak_bonus_7day: Math.max(10, Number(e.target.value) || 50) })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Bonus upon completing 7 continuous days of study.
              </p>
            </div>

            {/* 30-Day Streak Bonus */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>30-Day Master Milestone</span>
                <span className="text-amber-500 font-mono text-sm">{formConfig.streak_bonus_30day} 🔮</span>
              </label>
              <Input
                type="number"
                min={50}
                max={2000}
                className="font-bold text-sm"
                value={formConfig.streak_bonus_30day}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, streak_bonus_30day: Math.max(50, Number(e.target.value) || 100) })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Huge milestone reward for dedicated monthly learners.
              </p>
            </div>
          </div>
          </div>

          <BazaarPriceEditor config={formConfig} onChange={setFormConfig} />
        </div>
      )}

      {/* ─── TAB 2.5: Refer & Earn (Beta) Studio ────────────────────── */}
      {subTab === "referrals" && <ReferralStudioPanel />}

      {/* ─── TAB 3: Studyicon Mascots Studio ────────────────────────── */}
      {subTab === "avatar-tester" && (
        <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Spark Avatar Studio & Live Room Inspector
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Inspect all {STUDYICON_MODELS.length} Spark companions, preview all 11 progressive study flames &amp; poses, and verify circle focus room rendering.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {formConfig.enabled && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={setUnlimitedOwnerOrbs}
                  className="font-bold gap-1 text-xs text-purple-500 border-purple-500/40 hover:bg-purple-500/10"
                >
                  🔮 Refill Unlimited Orbs (999,999)
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTestModelId(DEFAULT_STUDYICON_MODEL)}
                className="font-bold gap-1 text-xs"
              >
                <RotateCcw className="size-3.5" />
                Reset Default
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Live Interactive Mirror (5 cols) */}
            <div className="lg:col-span-5 rounded-3xl bg-muted/40 border border-border/70 p-5 flex flex-col items-center text-center space-y-4">
              <div className="flex items-center justify-between w-full">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Interactive Mirror
                </span>
                <span className="text-xs font-black text-brand">
                  {getStudyiconModel(testModelId).name}
                </span>
              </div>

              {/* View Box Preview (Desk View) */}
              <div className="size-52 rounded-2xl bg-background/80 shadow-inner flex items-center justify-center p-2 border border-border/60">
                <StudyiconRenderer
                  modelId={testModelId}
                  pose={testSituation.pose}
                  forceTier={testSituation.tier > 0 ? testSituation.tier : undefined}
                  size="desk"
                />
              </div>

              {/* Situation & Hours Milestone Switcher */}
              <div className="space-y-1.5 w-full">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-background border border-border/60 w-full justify-center">
                  {STUDYICON_SITUATIONS.map((sit) => (
                    <button
                      key={sit.id}
                      type="button"
                      onClick={() => setTestSituationId(sit.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                        testSituationId === sit.id
                          ? "bg-brand text-brand-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {sit.emoji} {sit.shortLabel}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {testSituation.description}
                </p>
              </div>

              {/* Mini and Avatar Preview Row */}
              <div className="flex items-center gap-4 pt-2 border-t border-border/50 w-full justify-around">
                <div className="flex flex-col items-center gap-1">
                  <div className="size-14 rounded-full border border-border bg-background flex items-center justify-center overflow-hidden p-1 shadow-sm">
                    <StudyiconRenderer
                      modelId={testModelId}
                      pose={testSituation.pose}
                      forceTier={testSituation.tier > 0 ? testSituation.tier : undefined}
                      size="avatar"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">Profile Avatar</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="size-10 rounded-full border border-border bg-background flex items-center justify-center overflow-hidden p-0.5 shadow-sm">
                    <StudyiconRenderer
                      modelId={testModelId}
                      pose={testSituation.pose}
                      forceTier={testSituation.tier > 0 ? testSituation.tier : undefined}
                      size="mini"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">Chat Mini</span>
                </div>
              </div>

              {/* Equip to Owner Button */}
              <Button
                size="sm"
                disabled={isEquippingToOwner}
                onClick={() =>
                  handleEquipToOwner(testModelId, getStudyiconModel(testModelId).name)
                }
                className="w-full rounded-xl bg-foreground text-background font-bold text-xs hover:bg-foreground/90 gap-1.5"
              >
                <CheckCircle2 className="size-3.5 text-brand" />
                {isEquippingToOwner ? "Equipping..." : "👑 Equip to My Owner Profile"}
              </Button>
            </div>

            {/* Model Catalog Inspector (7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-foreground">
                  All Spark Companions ({STUDYICON_MODELS.length})
                </span>
                <span className="text-xs text-muted-foreground">
                  Tap to preview in mirror
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {STUDYICON_MODELS.map((model) => {
                  const isSelected = testModelId === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setTestModelId(model.id)}
                      className={`text-left p-3 rounded-2xl border transition flex flex-col justify-between gap-2 ${
                        isSelected
                          ? "bg-brand/10 border-brand shadow-sm ring-1 ring-brand/40"
                          : "bg-background border-border/70 hover:border-border hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="size-12 shrink-0 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-center overflow-hidden p-0.5">
                          <StudyiconRenderer
                            modelId={model.id}
                            pose={testSituation.pose}
                            forceTier={testSituation.tier > 0 ? testSituation.tier : undefined}
                            size="avatar"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display text-xs font-extrabold text-foreground truncate">
                              {model.name}
                            </span>
                            {model.orbCost === 0 ? (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[9px] font-black">
                                Free
                              </span>
                            ) : model.proOnly ? (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[9px] font-black">
                                VIP Pro
                              </span>
                            ) : (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-500 text-[9px] font-black">
                                🔮 {model.orbCost}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                            {model.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>🪵 {model.deskStyle}</span>
                        <span className="font-semibold text-foreground/80">{model.mascot}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 4: Student Balances & Grants ──────────────────────── */}
      {subTab === "students" && (
        <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="font-display text-base font-bold text-foreground">
              Student Spark Orbs & Wardrobe Inspector
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Inspect student balances, resolve student purchase tickets, grant reward Orbs, or reset balances.
            </p>
          </div>

          {/* Search Bar */}
          <div className="flex gap-2 max-w-md">
            <Input
              placeholder="Search by student display name or user ID..."
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchStudents()}
              className="text-xs"
            />
            <Button
              onClick={searchStudents}
              disabled={isSearching}
              size="sm"
              className="font-bold gap-1 shrink-0"
            >
              <Search className="size-3.5" />
              {isSearching ? "Searching..." : "Find Student"}
            </Button>
          </div>

          {/* Student Details Card */}
          {selectedStudent && (
            <div className="p-5 rounded-2xl bg-muted/30 border border-border/60 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-foreground">
                      {selectedStudent.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {selectedStudent.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">Current Balance:</span>
                      <span className="font-mono font-bold text-purple-500 text-sm">
                        {studentOrbs?.balance ?? 0} 🔮
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">Lifetime Earned:</span>
                      <span className="font-mono font-bold text-foreground text-sm">
                        {studentOrbs?.lifetime_earned ?? 0} 🔮
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleReset}
                  className="font-bold text-xs gap-1"
                >
                  <RotateCcw className="size-3.5" />
                  Reset Balance
                </Button>
              </div>

              {/* Grant Orbs Actions */}
              <div className="pt-3 border-t border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-3 space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Orbs Amount</label>
                  <Input
                    type="number"
                    value={grantAmount}
                    onChange={(e) => setGrantAmount(Number(e.target.value) || 0)}
                    className="h-8 text-xs font-bold font-mono"
                  />
                </div>
                <div className="sm:col-span-6 space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Note / Reason</label>
                  <Input
                    value={grantReason}
                    onChange={(e) => setGrantReason(e.target.value)}
                    placeholder="e.g. Compensation, competition winner..."
                    className="h-8 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Button
                    onClick={handleGrant}
                    size="sm"
                    className="w-full font-bold text-xs gap-1 h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <PlusCircle className="size-3.5" />
                    Grant Orbs
                  </Button>
                </div>
              </div>

              {/* Unlocked Wardrobe Items */}
              <div className="pt-3 border-t border-border/50">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Unlocked Wardrobe Items ({studentOrbs?.unlocked_items.length ?? 0})
                </span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(studentOrbs?.unlocked_items ?? []).length === 0 ? (
                    <span className="text-xs text-muted-foreground italic">No custom items unlocked yet</span>
                  ) : (
                    studentOrbs?.unlocked_items.map((item) => (
                      <span
                        key={item}
                        className="px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-500 font-mono text-[11px] font-bold"
                      >
                        {item}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
