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
  AvatarRenderer,
} from "@/components/avatar/AvatarRenderer";
import {
  AVATAR_CATALOG,
  DEFAULT_AVATAR,
  type AvatarConfig,
  type Pose as AvatarPose,
} from "@/components/avatar/AvatarTypes";
import {
  DEFAULT_ECONOMY_CONFIG,
  type SparkEconomyConfig,
  type SparkOrbsState,
  adminFetchStudentOrbs,
  adminAdjustStudentOrbs,
  adminResetStudentOrbs,
  adminUnlockItemForStudent,
  useSparkOrbs,
} from "@/lib/spark-orbs";
import { useUser } from "@/lib/auth";

export function AvatarAndEconomyStudio() {
  const qc = useQueryClient();
  const { user } = useUser();
  const { setUnlimitedOwnerOrbs } = useSparkOrbs(user?.id);
  const [subTab, setSubTab] = useState<"features" | "economy" | "avatar-tester" | "students">(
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
      const { error } = await supabase.from("app_config").upsert(
        {
          key: "spark_economy_config",
          value: cfg as any,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (error) throw error;
      return cfg;
    },
    onSuccess: (saved) => {
      toast.success("Economy & Avatar configuration saved! Changes live across app.");
      qc.setQueryData(["app-config-economy"], saved);
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to save configuration");
    },
  });

  // ─── Avatar Live Tester State ─────────────────────────────────────
  const [testAvatar, setTestAvatar] = useState<AvatarConfig>({ ...DEFAULT_AVATAR });
  const [testPose, setTestPose] = useState<AvatarPose>("studying");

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
            <Button
              variant="outline"
              size="sm"
              onClick={setUnlimitedOwnerOrbs}
              className="font-bold gap-1 text-xs text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10 shadow-sm"
            >
              👑 Refill My Orbs (999,999 🔮)
            </Button>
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
            { id: "economy", label: "Spark Orbs Rates 🪙", icon: Coins },
            { id: "avatar-tester", label: "Avatar Wardrobe Tester 🎨", icon: Palette },
            { id: "students", label: "Student Balances & Grants 🎁", icon: Gift },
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
              <span className="font-semibold text-emerald-500">Active</span>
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
          <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm md:col-span-2">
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
        </div>
      )}

      {/* ─── TAB 2: Spark Orbs Rates & Economy ───────────────────── */}
      {subTab === "economy" && (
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
                min={10}
                max={1000}
                className="font-bold text-sm"
                value={formConfig.streak_saver_price}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, streak_saver_price: Math.max(10, Number(e.target.value) || 100) })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Equivalent to ₹20. Microtransaction attractive so students can save broken study streaks immediately.
              </p>
            </div>

            {/* Standard Pack Conversion */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Base Micro-Pack (Pouch)</span>
                <span className="text-purple-500 font-mono text-sm">₹20 = 100 🔮</span>
              </label>
              <div className="h-9 rounded-xl bg-background border border-border flex items-center px-3 text-xs font-mono font-bold text-foreground">
                100 Orbs (1 Streak Saver value)
              </div>
              <p className="text-[11px] text-muted-foreground">
                Entry-level impulse purchase tier for students via UPI / QR.
              </p>
            </div>

            {/* Value Pack */}
            <div className="space-y-2 p-4 rounded-2xl bg-muted/30 border border-border/50">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Chest of Orbs Pack</span>
                <span className="text-brand font-mono text-sm">₹59 = 330 🔮</span>
              </label>
              <div className="h-9 rounded-xl bg-background border border-border flex items-center px-3 text-xs font-mono font-bold text-foreground">
                330 Orbs (3 Streak Savers + 30 Bonus)
              </div>
              <p className="text-[11px] text-muted-foreground">
                Most popular bundle for avatars and streak reserves.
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
      )}

      {/* ─── TAB 3: Avatar Wardrobe Tester ────────────────────────── */}
      {subTab === "avatar-tester" && (
        <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Live Spark Avatar Studio & Catalog Inspector
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Inspect vector proportions, test animations and poses, and review all wardrobe items.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTestAvatar({ ...DEFAULT_AVATAR })}
                className="font-bold gap-1 text-xs"
              >
                <RotateCcw className="size-3.5" />
                Reset Defaults
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Live Interactive Mirror (4 cols) */}
            <div className="lg:col-span-4 rounded-3xl bg-muted/40 border border-border/70 p-5 flex flex-col items-center text-center space-y-4">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Interactive Mirror
              </span>

              {/* View Box Preview */}
              <div className="size-48 rounded-2xl bg-background/80 shadow-inner flex items-center justify-center p-2">
                <AvatarRenderer config={testAvatar} pose={testPose} size="desk" />
              </div>

              {/* Pose Switcher */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-background border border-border/60">
                {(["studying", "break", "sleeping"] as AvatarPose[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setTestPose(p)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition ${
                      testPose === p
                        ? "bg-brand text-brand-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Mini and Avatar Preview Row */}
              <div className="flex items-center gap-4 pt-2 border-t border-border/50 w-full justify-around">
                <div className="flex flex-col items-center gap-1">
                  <div className="size-12 rounded-full border border-border bg-background flex items-center justify-center overflow-hidden">
                    <AvatarRenderer config={testAvatar} pose={testPose} size="avatar" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">Profile Size</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="size-8 rounded-full border border-border bg-background flex items-center justify-center overflow-hidden">
                    <AvatarRenderer config={testAvatar} pose={testPose} size="mini" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">Chat Mini</span>
                </div>
              </div>
            </div>

            {/* Quick Trait Switcher (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <span className="text-xs font-bold text-foreground">Test Avatar Configurations</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {/* Hair */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Hair Style</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.hair}
                    onChange={(e) => setTestAvatar({ ...testAvatar, hair: e.target.value as any })}
                  >
                    <option value="short">Short</option>
                    <option value="curly">Curly</option>
                    <option value="ponytail">Ponytail</option>
                    <option value="spiky">Spiky</option>
                    <option value="twintails">Twintails</option>
                    <option value="undercut">Undercut</option>
                  </select>
                </div>

                {/* Outfit */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Outfit</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.outfit}
                    onChange={(e) => setTestAvatar({ ...testAvatar, outfit: e.target.value as any })}
                  >
                    <option value="hoodie">Hoodie</option>
                    <option value="blazer">School Blazer</option>
                    <option value="cardigan">Cardigan</option>
                    <option value="techwear">Techwear</option>
                    <option value="labcoat">Scientist Lab Coat</option>
                  </select>
                </div>

                {/* Desk */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Study Desk</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.desk}
                    onChange={(e) => setTestAvatar({ ...testAvatar, desk: e.target.value as any })}
                  >
                    <option value="oak">Warm Oak</option>
                    <option value="minimalist">Minimalist White</option>
                    <option value="glass">Futuristic Glass</option>
                    <option value="cyber">Cyber Gaming</option>
                  </select>
                </div>

                {/* Lamp */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Desk Lamp</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.lamp}
                    onChange={(e) => setTestAvatar({ ...testAvatar, lamp: e.target.value as any })}
                  >
                    <option value="classic">Warm Classic</option>
                    <option value="modern">Sleek Modern</option>
                    <option value="candle">Ambient Candle</option>
                    <option value="neon">Neon Glowbar</option>
                  </select>
                </div>

                {/* Prop */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Desk Prop</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.prop}
                    onChange={(e) => setTestAvatar({ ...testAvatar, prop: e.target.value as any })}
                  >
                    <option value="notebook">Open Notebook</option>
                    <option value="laptop">MacBook Laptop</option>
                    <option value="plant">Mini Succulent</option>
                    <option value="coffee">Steaming Coffee</option>
                  </select>
                </div>

                {/* Pet Companion */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">Study Pet</label>
                  <select
                    className="w-full h-8 rounded-xl bg-background border border-border px-2 text-xs font-semibold"
                    value={testAvatar.pet}
                    onChange={(e) => setTestAvatar({ ...testAvatar, pet: e.target.value as any })}
                  >
                    <option value="none">None</option>
                    <option value="cat">Sleeping Orange Cat</option>
                    <option value="dog">Golden Puppy</option>
                    <option value="owl">Wise Owl</option>
                  </select>
                </div>
              </div>

              {/* Catalog Items Quick Review */}
              <div className="pt-4 border-t border-border/60">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Wardrobe Catalog List ({AVATAR_CATALOG.length} items)
                </span>
                <div className="mt-2 max-h-48 overflow-y-auto space-y-1.5 pr-2">
                  {AVATAR_CATALOG.map((item) => (
                    <div
                      key={`${item.category}_${item.id}`}
                      className="flex items-center justify-between p-2 rounded-xl bg-muted/20 border border-border/40 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">{item.emoji}</span>
                        <span className="font-bold text-foreground">{item.label}</span>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          ({item.category})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.proOnly && (
                          <span className="px-1.5 py-0.5 rounded-full bg-pink-500/15 text-[10px] font-black text-pink-500">
                            PRO VIP
                          </span>
                        )}
                        <span className="font-mono font-bold text-purple-500">
                          {item.orbCost > 0 ? `${item.orbCost} 🔮` : "Free"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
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
