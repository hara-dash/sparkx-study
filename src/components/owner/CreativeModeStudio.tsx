import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Wand2,
  Zap,
  Sparkles,
  Flame,
  Award,
  Crown,
  RotateCcw,
  Clock,
  Volume2,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, formatDuration } from "@/lib/auth";
import { levelFor } from "@/lib/stats";
import { useUserLevel } from "@/lib/gamification";
import { Button } from "@/components/ui/button";

const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 space-y-4";
const field = "min-w-0 rounded-xl border border-input bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-brand focus:outline-none";

const STANDARD_BADGE_IDS = [
  "first-hour",
  "7-day-streak",
  "30-day-streak",
  "night-owl",
  "early-bird",
  "100-hours",
  "perfect-week",
];

// Web Audio API Sound Synthesizer for reward testing
function playCreativeFanfare(type: "levelup" | "spark" | "streak") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === "levelup") {
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.12);
        gain.gain.setValueAtTime(0.25, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.5);
      });
    } else if (type === "streak") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.65);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  } catch (e) {}
}

export function CreativeModeStudio() {
  const { user } = useUser();
  const qc = useQueryClient();

  const [customHours, setCustomHours] = useState(5);
  const [customSparks, setCustomSparks] = useState(1000);
  const [customStreak, setCustomStreak] = useState(30);

  // 1. Fetch Owner's Live Profile
  const myProfile = useQuery({
    queryKey: ["creative-my-profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, focus_layout, created_at")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch Owner's User Level (sparks & level table)
  const myLevel = useUserLevel(user?.id);

  // 3. Fetch Owner's Study Total Seconds
  const mySessions = useQuery({
    queryKey: ["creative-my-sessions", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("seconds")
        .eq("is_active", false)
        .eq("user_id", user!.id);
      if (error) throw error;
      const totalSec = (data ?? []).reduce((acc, curr) => acc + (curr.seconds || 0), 0);
      return totalSec;
    },
  });

  // 4. Fetch Owner's Badges
  const myBadges = useQuery({
    queryKey: ["creative-my-badges", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [{ data: allBadges }, { data: unlocked }] = await Promise.all([
        supabase.from("badges").select("id, name, icon, description"),
        supabase.from("user_badges").select("badge_id").eq("user_id", user!.id),
      ]);
      const unlockedSet = new Set((unlocked ?? []).map((u) => u.badge_id));
      return {
        all: allBadges ?? [],
        unlockedSet,
      };
    },
  });

  const fl = (myProfile.data?.focus_layout as Record<string, any>) || {};
  const totalSeconds = mySessions.data ?? 0;
  const sessionSparks = Math.floor((totalSeconds / 3600) * 10);
  const manualSparks = typeof fl["manual_sparks"] === "number" ? fl["manual_sparks"] : null;
  const dbSparks = myLevel.data?.sparks ?? 0;
  const sparks = Math.max(manualSparks ?? 0, dbSparks, sessionSparks);

  const levelInfo = levelFor(sparks);
  const totalHours = (totalSeconds / 3600).toFixed(1);
  const currentStreak = typeof fl["manual_streak"] === "number" ? fl["manual_streak"] : 0;
  const vipTier = (fl["premium_tier"] as string) || "free";

  function invalidateAllStats() {
    void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
    void qc.invalidateQueries({ queryKey: ["creative-my-sessions"] });
    void qc.invalidateQueries({ queryKey: ["creative-my-badges"] });
    void qc.invalidateQueries({ queryKey: ["profile"] });
    void qc.invalidateQueries({ queryKey: ["my-stats"] });
    void qc.invalidateQueries({ queryKey: ["my-server-stats"] });
    void qc.invalidateQueries({ queryKey: ["user-level"] });
    void qc.invalidateQueries({ queryKey: ["user-badges"] });
    void qc.invalidateQueries({ queryKey: ["premium-status"] });
    void qc.invalidateQueries({ queryKey: ["recent-sessions"] });
  }

  // --------------------------------------------------------------------------
  // CREATIVE MUTATIONS
  // --------------------------------------------------------------------------

  // A. Add Study Hours directly
  const addStudyTime = useMutation({
    mutationFn: async (hours: number) => {
      if (!user) throw new Error("Please sign in again");
      const secondsToAdd = Math.round(hours * 3600);
      const now = new Date();
      const started = new Date(now.getTime() - secondsToAdd * 1000);

      // 1. Insert session
      const { error: sessErr } = await supabase.from("study_sessions").insert({
        user_id: user.id,
        seconds: secondsToAdd,
        started_at: started.toISOString(),
        ended_at: now.toISOString(),
        subject: "Focus Session",
        mode: "focus",
        is_active: false,
        source: "timer",
      });
      if (sessErr) console.warn("study_session insert:", sessErr);

      // 2. Award sparks (10 sparks / hr)
      const sparksBonus = Math.floor(hours * 10);
      const newSparks = sparks + sparksBonus;

      // Update user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: user.id,
          sparks: newSparks,
          level: levelFor(newSparks).index + 1,
          updated_at: now.toISOString(),
        },
        { onConflict: "user_id" },
      );

      // Update focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: newSparks,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", user.id);

      return { hours, sparksBonus };
    },
    onSuccess: ({ hours, sparksBonus }) => {
      playCreativeFanfare("spark");
      toast.success(`⚡ Added +${hours} Hours of study time (+${sparksBonus} ✨)!`);
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // B. Overwrite Sparks Balance
  const setSparksBalance = useMutation({
    mutationFn: async (newSparks: number) => {
      if (!user) throw new Error("Please sign in again");
      const val = Math.max(0, newSparks);
      const now = new Date().toISOString();

      // 1. Upsert into user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: user.id,
          sparks: val,
          level: levelFor(val).index + 1,
          updated_at: now,
        },
        { onConflict: "user_id" },
      );

      // 2. Save in focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: val,
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", user.id);
      if (error) throw error;

      return val;
    },
    onSuccess: (val) => {
      playCreativeFanfare("spark");
      toast.success(`✨ Sparks set to ${val.toLocaleString()}!`);
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // C. Set Streak Count
  const setStreakValue = useMutation({
    mutationFn: async (days: number) => {
      if (!user) throw new Error("Please sign in again");
      const nextFl = {
        ...fl,
        manual_streak: days,
        streak_restored_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", user.id);
      if (error) throw error;

      // Also inject synthetic daily sessions across the past N days so streak algorithms see it
      const sessions = [];
      const count = Math.min(days, 30);
      for (let i = 0; i < count; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        d.setHours(12, 0, 0, 0);
        sessions.push({
          user_id: user.id,
          seconds: 180,
          started_at: new Date(d.getTime() - 180000).toISOString(),
          ended_at: d.toISOString(),
          subject: "Daily Focus",
          mode: "focus",
          is_active: false,
          source: "timer",
        });
      }
      if (sessions.length > 0) {
        await supabase.from("study_sessions").insert(sessions);
      }
      return days;
    },
    onSuccess: (days) => {
      playCreativeFanfare("streak");
      toast.success(`🔥 Streak updated to ${days} Days!`);
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // D. Unlock All Badges
  const unlockAllBadges = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in again");
      const dbBadges = myBadges.data?.all ?? [];
      const allIds = Array.from(new Set([...STANDARD_BADGE_IDS, ...dbBadges.map((b) => b.id)]));
      const already = myBadges.data?.unlockedSet ?? new Set();

      const toInsert = allIds
        .filter((id) => !already.has(id))
        .map((id) => ({
          user_id: user.id,
          badge_id: id,
          unlocked_at: new Date().toISOString(),
        }));

      if (toInsert.length > 0) {
        await supabase.from("user_badges").upsert(toInsert, { onConflict: "user_id,badge_id" });
      }
      return allIds.length;
    },
    onSuccess: (count) => {
      playCreativeFanfare("levelup");
      toast.success(`🏅 Unlocked all badges for your account!`);
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // E. Toggle individual badge
  const toggleBadge = useMutation({
    mutationFn: async ({ badgeId, unlock }: { badgeId: string; unlock: boolean }) => {
      if (!user) throw new Error("Please sign in again");
      if (unlock) {
        await supabase.from("user_badges").upsert(
          {
            user_id: user.id,
            badge_id: badgeId,
            unlocked_at: new Date().toISOString(),
          },
          { onConflict: "user_id,badge_id" },
        );
      } else {
        await supabase
          .from("user_badges")
          .delete()
          .eq("user_id", user.id)
          .eq("badge_id", badgeId);
      }
      return { badgeId, unlock };
    },
    onSuccess: ({ unlock }) => {
      playCreativeFanfare(unlock ? "levelup" : "spark");
      toast.success(unlock ? "Badge unlocked!" : "Badge removed");
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // F. 1-CLICK MASTER PRESET: "MAX OUT GOD MODE"
  const maxOutGodMode = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in again");
      const now = new Date();

      // 1. Sparks = 10,000 (Celestial Rank) in user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: user.id,
          sparks: 10000,
          level: 8,
          prestige: 3,
          updated_at: now.toISOString(),
        },
        { onConflict: "user_id" },
      );

      // 2. Set 100-day streak & Lifetime VIP in focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: 10000,
        manual_streak: 100,
        premium_tier: "lifetime",
        premium_expires_at: null,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", user.id);

      // 3. Inject +100 Study Hours (360,000s)
      await supabase.from("study_sessions").insert({
        user_id: user.id,
        seconds: 360000,
        started_at: new Date(now.getTime() - 360000 * 1000).toISOString(),
        ended_at: now.toISOString(),
        subject: "God Mode Simulation",
        mode: "focus",
        is_active: false,
        source: "timer",
      });

      // 4. Inject streak history sessions
      const streakSessions = [];
      for (let i = 1; i <= 30; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        d.setHours(14, 0, 0, 0);
        streakSessions.push({
          user_id: user.id,
          seconds: 300,
          started_at: new Date(d.getTime() - 300000).toISOString(),
          ended_at: d.toISOString(),
          subject: "Streak History",
          mode: "focus",
          is_active: false,
          source: "timer",
        });
      }
      await supabase.from("study_sessions").insert(streakSessions);

      // 5. Unlock all badges
      const dbBadges = myBadges.data?.all ?? [];
      const allIds = Array.from(new Set([...STANDARD_BADGE_IDS, ...dbBadges.map((b) => b.id)]));
      const badgeInserts = allIds.map((id) => ({
        user_id: user.id,
        badge_id: id,
        unlocked_at: now.toISOString(),
      }));
      await supabase.from("user_badges").upsert(badgeInserts, { onConflict: "user_id,badge_id" });
    },
    onSuccess: () => {
      playCreativeFanfare("levelup");
      toast.success("👑 CREATIVE GOD MODE ACTIVATED: Celestial Rank, 100h, 100-Day Streak, All Badges, Lifetime VIP!");
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // G. 1-CLICK MASTER PRESET: "RESET TO ROOKIE"
  const resetToRookie = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in again");
      const now = new Date().toISOString();

      // 1. Reset user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: user.id,
          sparks: 0,
          level: 1,
          prestige: 0,
          updated_at: now,
        },
        { onConflict: "user_id" },
      );

      // 2. Reset focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: 0,
        manual_streak: 0,
        premium_tier: "free",
        premium_expires_at: null,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", user.id);

      // 3. Remove badges
      await supabase.from("user_badges").delete().eq("user_id", user.id);

      // 4. Remove simulation sessions
      await supabase
        .from("study_sessions")
        .delete()
        .eq("user_id", user.id)
        .in("subject", ["God Mode Simulation", "Creative Mode Simulation", "Streak History"]);
    },
    onSuccess: () => {
      toast.info("🌱 Reset to Rookie Student: 0h, 0 Sparks, Seed Rank, Free Tier. You can now test the beginner UX!");
      invalidateAllStats();
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {/* GOD MODE HERO BANNER */}
      <section className={`${card} bg-gradient-to-r from-amber-500/10 via-brand/10 to-accent/10 border-border/80`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-brand/15 text-brand px-3 py-0.5 text-xs font-black tracking-wider uppercase flex items-center gap-1">
                <Wand2 className="size-3.5" /> Creative Mode
              </span>
              <span className="text-xs font-semibold text-muted-foreground">Minecraft-Style God Controls</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-foreground mt-1.5 flex items-center gap-2">
              Instant Rewards & Stats Forge ⚡
            </h2>
            <p className="text-xs text-muted-foreground max-w-xl mt-1">
              Freely overwrite your account stats, inject study time, test level-up fanfares, unlock all badges, or reset to rookie to experience the app at any progression stage.
            </p>
          </div>

          {/* Quick 1-Click Master Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={maxOutGodMode.isPending}
              onClick={() => maxOutGodMode.mutate()}
              className="font-bold text-xs gap-1.5 shadow-sm"
            >
              <Zap className="size-3.5" /> Max Out God Mode
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={resetToRookie.isPending}
              onClick={() => resetToRookie.mutate()}
              className="text-xs gap-1.5"
            >
              <RotateCcw className="size-3.5" /> Reset to Rookie
            </Button>
          </div>
        </div>
      </section>

      {/* LIVE PROGRESS METRICS DIALS */}
      <div className="grid gap-3 sm:grid-cols-4">
        {/* Sparks & Level Dial */}
        <div className={`${card} p-4`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Sparkles className="size-3.5 text-amber-500" /> Sparks Balance
            </span>
            <span className="text-xl">{levelInfo.current.name.includes("Celestial") ? "🌌" : "🌳"}</span>
          </div>
          <p className="font-display text-2xl font-black text-foreground mt-2 tabular-nums">
            {sparks.toLocaleString()} <span className="text-amber-500 text-sm">✨</span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Rank: <b className="text-foreground">{levelInfo.current.name}</b> (Lvl {levelInfo.index + 1})
          </p>
        </div>

        {/* Study Time Dial */}
        <div className={`${card} p-4`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Clock className="size-3.5 text-brand" /> Total Study Time
            </span>
            <span className="text-xl">⏱️</span>
          </div>
          <p className="font-display text-2xl font-black text-foreground mt-2 tabular-nums">
            {totalHours} <span className="text-brand text-sm">hrs</span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {formatDuration(totalSeconds)} recorded
          </p>
        </div>

        {/* Streak Dial */}
        <div className={`${card} p-4`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Flame className="size-3.5 text-orange-500" /> Study Streak
            </span>
            <span className="text-xl">🔥</span>
          </div>
          <p className="font-display text-2xl font-black text-foreground mt-2 tabular-nums">
            {currentStreak} <span className="text-orange-500 text-sm">days</span>
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {currentStreak >= 30 ? "Titan Tier" : currentStreak >= 7 ? "Week Marathon" : "Rookie"}
          </p>
        </div>

        {/* VIP Status Dial */}
        <div className={`${card} p-4`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Crown className="size-3.5 text-purple-500" /> Membership Tier
            </span>
            <span className="text-xl">💎</span>
          </div>
          <p className="font-display text-2xl font-black text-foreground mt-2 uppercase tracking-wide">
            {vipTier}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {vipTier === "free" ? "Gated access" : "Lifetime / Active VIP"}
          </p>
        </div>
      </div>

      {/* CONTROLS GRID */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* 1. Fast Study Hours Generator */}
        <section className={card}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
              <Clock className="size-4 text-brand" /> Instant Study Hours Injector
            </h3>
            <span className="text-[10px] bg-brand/10 text-brand px-2 py-0.5 rounded-full font-bold">
              Live DB Session
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Inject study time straight into your profile to test garden tree growth, weekly summaries, and focus charts.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(1)}
              className="text-xs"
            >
              +1 Hour
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(5)}
              className="text-xs"
            >
              +5 Hours
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(24)}
              className="text-xs"
            >
              +24 Hours (1 Day)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(100)}
              className="text-xs font-bold"
            >
              +100 Hours 🚀
            </Button>
          </div>

          <div className="flex gap-2 pt-2 border-t border-border">
            <input
              type="number"
              min={1}
              max={500}
              value={customHours}
              onChange={(e) => setCustomHours(Number(e.target.value))}
              placeholder="Custom hours..."
              className={`${field} w-32`}
            />
            <Button
              size="sm"
              disabled={addStudyTime.isPending || !customHours}
              onClick={() => addStudyTime.mutate(customHours)}
              className="text-xs font-bold"
            >
              Inject {customHours} Hours
            </Button>
          </div>
        </section>

        {/* 2. Sparks Balance Overwrite & Level Jump */}
        <section className={card}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="size-4 text-amber-500" /> Sparks & Level Overwriter
            </h3>
            <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full font-bold">
              Rank Leveler
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Instantly set your sparks to jump to any rank (Sprout, Blossom, Ancient Forest, Celestial).
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(300)}
              className="text-xs"
            >
              🌱 300 (Sapling)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(1500)}
              className="text-xs"
            >
              🌸 1,500 (Blossom)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(6000)}
              className="text-xs"
            >
              🌳 6,000 (Forest)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(10000)}
              className="text-xs font-bold"
            >
              🌌 10,000 (Celestial)
            </Button>
          </div>

          <div className="flex gap-2 pt-2 border-t border-border">
            <input
              type="number"
              min={0}
              max={999999}
              value={customSparks}
              onChange={(e) => setCustomSparks(Number(e.target.value))}
              placeholder="Custom sparks..."
              className={`${field} w-32`}
            />
            <Button
              size="sm"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(customSparks)}
              className="text-xs font-bold"
            >
              Set to {customSparks.toLocaleString()} ✨
            </Button>
          </div>
        </section>

        {/* 3. Streak Forge */}
        <section className={card}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
              <Flame className="size-4 text-orange-500" /> Streak Forge & Milestones
            </h3>
            <span className="text-[10px] bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-full font-bold">
              Streak Control
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Set your study streak to test milestone notifications, streak badges, and at-risk shields.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {[3, 7, 14, 30, 50, 100, 365].map((d) => (
              <Button
                key={d}
                size="sm"
                variant={currentStreak === d ? "default" : "outline"}
                disabled={setStreakValue.isPending}
                onClick={() => setStreakValue.mutate(d)}
                className="text-xs"
              >
                {d} Days 🔥
              </Button>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-border">
            <input
              type="number"
              min={0}
              max={1000}
              value={customStreak}
              onChange={(e) => setCustomStreak(Number(e.target.value))}
              placeholder="Days..."
              className={`${field} w-28`}
            />
            <Button
              size="sm"
              disabled={setStreakValue.isPending}
              onClick={() => setStreakValue.mutate(customStreak)}
              className="text-xs font-bold"
            >
              Forge {customStreak}-Day Streak
            </Button>
          </div>
        </section>

        {/* 4. Reward Sound & Celebration Simulator */}
        <section className={card}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
              <Volume2 className="size-4 text-purple-500" /> Reward Sound & FX Tester
            </h3>
            <span className="text-[10px] bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full font-bold">
              Audio Engine
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Audition audio chimes and milestone fanfares synthesized for students upon completing goals.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                playCreativeFanfare("levelup");
                toast.success("🎉 LEVEL UP! Celestial Rank achieved!");
              }}
              className="text-xs"
            >
              🎵 Play Level-Up Fanfare
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                playCreativeFanfare("streak");
                toast.success("🔥 30-Day Streak Milestone Unlocked!");
              }}
              className="text-xs"
            >
              🔥 Play Streak Fanfare
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                playCreativeFanfare("spark");
                toast.success("✨ +100 Sparks Collected!");
              }}
              className="text-xs"
            >
              🪙 Play Spark Chime
            </Button>
          </div>
        </section>
      </div>

      {/* BADGE VAULT */}
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
              <Award className="size-5 text-amber-500" /> Master Badge Vault
            </h3>
            <p className="text-xs text-muted-foreground">
              Toggle any badge on or off for your account to review how badges look on student profiles.
            </p>
          </div>
          <Button
            size="sm"
            disabled={unlockAllBadges.isPending}
            onClick={() => unlockAllBadges.mutate()}
            className="text-xs font-bold gap-1.5"
          >
            <CheckCircle2 className="size-4" /> Unlock All Badges
          </Button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {STANDARD_BADGE_IDS.map((badgeId) => {
            const isUnlocked = myBadges.data?.unlockedSet.has(badgeId) ?? false;
            const badgeMeta: Record<string, { name: string; icon: string; desc: string }> = {
              "first-hour": { name: "First Hour", icon: "⏱️", desc: "Complete your first hour of study" },
              "7-day-streak": { name: "7-Day Streak", icon: "🔥", desc: "Maintain a 7-day study streak" },
              "30-day-streak": { name: "30-Day Streak", icon: "🔥🔥", desc: "Maintain a 30-day study streak" },
              "night-owl": { name: "Night Owl", icon: "🌙", desc: "Study after midnight 5 times" },
              "early-bird": { name: "Early Bird", icon: "🌅", desc: "Study before 6 AM 5 times" },
              "100-hours": { name: "100 Hours", icon: "💯", desc: "Complete 100 hours of study" },
              "perfect-week": { name: "Perfect Week", icon: "📅", desc: "Study every day for a week" },
            };
            const meta = badgeMeta[badgeId] || { name: badgeId, icon: "🏅", desc: "Achievement badge" };
            return (
              <div
                key={badgeId}
                className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                  isUnlocked
                    ? "bg-accent/25 border-accent/80 text-foreground"
                    : "bg-cream/40 dark:bg-muted/30 border-border/70 text-muted-foreground"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl shrink-0">{meta.icon}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs truncate text-foreground">{meta.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{meta.desc}</p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant={isUnlocked ? "secondary" : "outline"}
                  className="h-7 text-[10px] px-2.5 font-bold"
                  disabled={toggleBadge.isPending}
                  onClick={() => toggleBadge.mutate({ badgeId, unlock: !isUnlocked })}
                >
                  {isUnlocked ? "Revoke" : "Grant"}
                </Button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
