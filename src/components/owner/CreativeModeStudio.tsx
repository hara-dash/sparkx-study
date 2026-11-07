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
  Play,
  Volume2,
  CheckCircle2,
  Shield,
  Layers,
  ArrowUpRight,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, formatDuration } from "@/lib/auth";
import { levelFor } from "@/lib/stats";
import { Button } from "@/components/ui/button";

const cyberCard =
  "rounded-3xl bg-slate-900/85 backdrop-blur-xl border border-slate-700/70 p-5 shadow-2xl space-y-4 text-white relative overflow-hidden";
const field =
  "min-w-0 rounded-xl border border-slate-700 bg-slate-950/80 p-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";

// Web Audio API Sound Synthesizer for reward testing
function playCreativeFanfare(type: "levelup" | "spark" | "streak") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === "levelup") {
      // Fanfare: C5 -> E5 -> G5 -> C6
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
      // Flame swoosh + high ping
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
      // Spark coin sound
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
        .select("id, display_name, sparks, focus_layout, created_at")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch Owner's Study Total Seconds
  const mySessions = useQuery({
    queryKey: ["creative-my-sessions", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("seconds")
        .eq("user_id", user!.id);
      if (error) throw error;
      const totalSec = (data ?? []).reduce((acc, curr) => acc + (curr.seconds || 0), 0);
      return totalSec;
    },
  });

  // 3. Fetch Owner's Badges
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

  const sparks = myProfile.data?.sparks ?? 0;
  const levelInfo = levelFor(sparks);
  const totalSeconds = mySessions.data ?? 0;
  const totalHours = (totalSeconds / 3600).toFixed(1);
  const fl = (myProfile.data?.focus_layout as Record<string, any>) || {};
  const currentStreak = fl.manual_streak ?? 0;
  const vipTier = (fl.premium_tier as string) || "free";

  // --------------------------------------------------------------------------
  // CREATIVE MUTATIONS
  // --------------------------------------------------------------------------

  // A. Add Study Hours directly
  const addStudyTime = useMutation({
    mutationFn: async (hours: number) => {
      if (!user) return;
      const secondsToAdd = Math.round(hours * 3600);
      const now = new Date();
      const started = new Date(now.getTime() - secondsToAdd * 1000);

      const { error } = await supabase.from("study_sessions").insert({
        user_id: user.id,
        seconds: secondsToAdd,
        started_at: started.toISOString(),
        ended_at: now.toISOString(),
        subject: "Creative Mode Simulation",
        mode: "focus",
        is_active: false,
        flagged: false,
      });
      if (error) throw error;

      // Also award matching sparks (10 sparks / hr)
      const sparksBonus = Math.floor(hours * 10);
      if (sparksBonus > 0) {
        await supabase
          .from("profiles")
          .update({ sparks: sparks + sparksBonus })
          .eq("id", user.id);
      }
      return { hours, sparksBonus };
    },
    onSuccess: ({ hours, sparksBonus }) => {
      playCreativeFanfare("spark");
      toast.success(`⚡ Added +${hours} Hours of study time (+${sparksBonus} ✨)!`);
      void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
      void qc.invalidateQueries({ queryKey: ["creative-my-sessions"] });
      void qc.invalidateQueries({ queryKey: ["my-stats"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // B. Overwrite Sparks Balance
  const setSparksBalance = useMutation({
    mutationFn: async (newSparks: number) => {
      if (!user) return;
      const { error } = await supabase
        .from("profiles")
        .update({ sparks: Math.max(0, newSparks) })
        .eq("id", user.id);
      if (error) throw error;
      return newSparks;
    },
    onSuccess: (val) => {
      playCreativeFanfare("spark");
      toast.success(`✨ Sparks set to ${val.toLocaleString()}!`);
      void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
      void qc.invalidateQueries({ queryKey: ["my-stats"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // C. Set Streak Count
  const setStreakValue = useMutation({
    mutationFn: async (days: number) => {
      if (!user) return;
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
      return days;
    },
    onSuccess: (days) => {
      playCreativeFanfare("streak");
      toast.success(`🔥 Streak updated to ${days} Days!`);
      void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
      void qc.invalidateQueries({ queryKey: ["my-streak"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // D. Unlock All Badges
  const unlockAllBadges = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const all = myBadges.data?.all ?? [];
      const already = myBadges.data?.unlockedSet ?? new Set();

      const toInsert = all
        .filter((b) => !already.has(b.id))
        .map((b) => ({
          user_id: user.id,
          badge_id: b.id,
          unlocked_at: new Date().toISOString(),
        }));

      if (toInsert.length > 0) {
        const { error } = await supabase.from("user_badges").insert(toInsert);
        if (error) throw error;
      }
      return toInsert.length;
    },
    onSuccess: (count) => {
      playCreativeFanfare("levelup");
      toast.success(`🏆 All ${myBadges.data?.all.length ?? 0} Badges Unlocked (+${count} new)!`);
      void qc.invalidateQueries({ queryKey: ["creative-my-badges"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // E. Toggle Specific Badge
  const toggleBadge = useMutation({
    mutationFn: async ({ badgeId, unlock }: { badgeId: string; unlock: boolean }) => {
      if (!user) return;
      if (unlock) {
        const { error } = await supabase
          .from("user_badges")
          .insert({ user_id: user.id, badge_id: badgeId, unlocked_at: new Date().toISOString() });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_badges")
          .delete()
          .eq("user_id", user.id)
          .eq("badge_id", badgeId);
        if (error) throw error;
      }
      return { badgeId, unlock };
    },
    onSuccess: ({ unlock }) => {
      playCreativeFanfare("spark");
      toast.success(unlock ? "Badge Granted!" : "Badge Revoked");
      void qc.invalidateQueries({ queryKey: ["creative-my-badges"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // F. 1-CLICK MASTER PRESET: "MAX OUT GOD MODE"
  const maxOutGodMode = useMutation({
    mutationFn: async () => {
      if (!user) return;
      // 1. Give 10,000 sparks (Celestial Level 8)
      await supabase.from("profiles").update({ sparks: 10000 }).eq("id", user.id);

      // 2. Add 100 hours session
      await supabase.from("study_sessions").insert({
        user_id: user.id,
        seconds: 360000,
        started_at: new Date(Date.now() - 360000 * 1000).toISOString(),
        ended_at: new Date().toISOString(),
        subject: "God Mode Simulation",
        mode: "focus",
        is_active: false,
      });

      // 3. Set 100 day streak + Lifetime VIP
      const nextFl = {
        ...fl,
        manual_streak: 100,
        premium_tier: "lifetime",
        premium_expires_at: null,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", user.id);

      // 4. Unlock all badges
      const all = myBadges.data?.all ?? [];
      const already = myBadges.data?.unlockedSet ?? new Set();
      const toInsert = all
        .filter((b) => !already.has(b.id))
        .map((b) => ({
          user_id: user.id,
          badge_id: b.id,
          unlocked_at: new Date().toISOString(),
        }));
      if (toInsert.length > 0) {
        await supabase.from("user_badges").insert(toInsert);
      }
    },
    onSuccess: () => {
      playCreativeFanfare("levelup");
      toast.success("👑 CREATIVE GOD MODE ACTIVATED: Celestial Rank, 100h, 100-Day Streak, All Badges, Lifetime VIP!");
      void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
      void qc.invalidateQueries({ queryKey: ["creative-my-sessions"] });
      void qc.invalidateQueries({ queryKey: ["creative-my-badges"] });
      void qc.invalidateQueries({ queryKey: ["my-stats"] });
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // G. 1-CLICK MASTER PRESET: "RESET TO ROOKIE"
  const resetToRookie = useMutation({
    mutationFn: async () => {
      if (!user) return;
      // Sparks = 0
      await supabase.from("profiles").update({ sparks: 0 }).eq("id", user.id);

      // Revert focus layout
      const nextFl = {
        ...fl,
        manual_streak: 0,
        premium_tier: "free",
        premium_expires_at: null,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", user.id);

      // Remove badges
      await supabase.from("user_badges").delete().eq("user_id", user.id);

      // Remove simulation sessions
      await supabase
        .from("study_sessions")
        .delete()
        .eq("user_id", user.id)
        .in("subject", ["God Mode Simulation", "Creative Mode Simulation"]);
    },
    onSuccess: () => {
      toast.info("🌱 Reset to Rookie Student: 0h, 0 Sparks, Seed Rank, Free Tier. You can now test the beginner UX!");
      void qc.invalidateQueries({ queryKey: ["creative-my-profile"] });
      void qc.invalidateQueries({ queryKey: ["creative-my-sessions"] });
      void qc.invalidateQueries({ queryKey: ["creative-my-badges"] });
      void qc.invalidateQueries({ queryKey: ["my-stats"] });
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      {/* GLOWING GOD MODE HERO BANNER */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-500/20 via-purple-600/20 to-cyan-500/20 p-6 border border-amber-500/40 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
        <div className="absolute -right-8 -top-8 size-40 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-8 size-40 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-400 text-slate-950 px-3 py-0.5 text-xs font-black tracking-wider uppercase flex items-center gap-1 shadow-md">
                <Wand2 className="size-3.5" /> Creative Mode
              </span>
              <span className="text-xs font-semibold text-amber-300">Minecraft-Style God Controls</span>
            </div>
            <h2 className="font-display text-2xl font-black text-white mt-1.5 flex items-center gap-2">
              Instant Rewards & Stats Forge
            </h2>
            <p className="text-xs text-slate-300 max-w-xl">
              Freely overwrite your account stats, inject study time, test level-up fanfares, unlock all badges, or reset to rookie to experience the app at any progression stage.
            </p>
          </div>

          {/* Quick 1-Click Master Presets */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              disabled={maxOutGodMode.isPending}
              onClick={() => maxOutGodMode.mutate()}
              className="bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg hover:brightness-110 text-xs gap-1.5 h-9 px-4"
            >
              <Zap className="size-4 fill-slate-950" /> Max Out God Mode
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={resetToRookie.isPending}
              onClick={() => resetToRookie.mutate()}
              className="border-slate-700 bg-slate-900/80 text-slate-300 hover:text-white text-xs gap-1.5 h-9"
            >
              <RotateCcw className="size-3.5" /> Reset to Rookie
            </Button>
          </div>
        </div>
      </div>

      {/* LIVE PROGRESS METRICS DIALS */}
      <div className="grid gap-3 sm:grid-cols-4">
        {/* Sparks & Level Dial */}
        <div className="rounded-3xl bg-slate-900/80 border border-amber-500/30 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
              <Sparkles className="size-3.5" /> Sparks Balance
            </span>
            <span className="text-xl">{levelInfo.current.name.includes("Celestial") ? "🌌" : "🌳"}</span>
          </div>
          <p className="font-display text-2xl font-black text-white mt-2 tabular-nums">
            {sparks.toLocaleString()} <span className="text-amber-400 text-sm">✨</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Rank: <b className="text-amber-300">{levelInfo.current.name}</b> (Lvl {levelInfo.index + 1})
          </p>
        </div>

        {/* Study Time Dial */}
        <div className="rounded-3xl bg-slate-900/80 border border-cyan-500/30 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
              <Clock className="size-3.5" /> Total Study Time
            </span>
            <span className="text-xl">⏱️</span>
          </div>
          <p className="font-display text-2xl font-black text-white mt-2 tabular-nums">
            {totalHours} <span className="text-cyan-400 text-sm">hrs</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {formatDuration(totalSeconds)} recorded
          </p>
        </div>

        {/* Streak Dial */}
        <div className="rounded-3xl bg-slate-900/80 border border-orange-500/30 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1">
              <Flame className="size-3.5" /> Study Streak
            </span>
            <span className="text-xl">🔥</span>
          </div>
          <p className="font-display text-2xl font-black text-white mt-2 tabular-nums">
            {currentStreak} <span className="text-orange-400 text-sm">days</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {currentStreak >= 30 ? "Titan Tier" : currentStreak >= 7 ? "Week Marathon" : "Rookie"}
          </p>
        </div>

        {/* VIP Status Dial */}
        <div className="rounded-3xl bg-slate-900/80 border border-purple-500/30 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1">
              <Crown className="size-3.5" /> Membership Tier
            </span>
            <span className="text-xl">💎</span>
          </div>
          <p className="font-display text-2xl font-black text-white mt-2 uppercase tracking-wide">
            {vipTier}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {vipTier === "free" ? "Gated access" : "Zero restrictions"}
          </p>
        </div>
      </div>

      {/* CONTROLS GRID */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* 1. Fast Study Hours Generator */}
        <div className={cyberCard}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-cyan-300 flex items-center gap-2">
              <Clock className="size-4" /> Instant Study Hours Injector
            </h3>
            <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/20">
              Live DB Session
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Inject study time straight into your profile to test garden tree growth, weekly summaries, and focus charts.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(1)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-cyan-400 text-white"
            >
              +1 Hour
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(5)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-cyan-400 text-white"
            >
              +5 Hours
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(24)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-cyan-400 text-white"
            >
              +24 Hours (1 Day)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={addStudyTime.isPending}
              onClick={() => addStudyTime.mutate(100)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-cyan-400 text-white"
            >
              +100 Hours 🚀
            </Button>
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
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
              className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs"
            >
              Inject {customHours} Hours
            </Button>
          </div>
        </div>

        {/* 2. Sparks Balance Overwrite & Level Jump */}
        <div className={cyberCard}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-amber-300 flex items-center gap-2">
              <Sparkles className="size-4" /> Sparks & Level Overwriter
            </h3>
            <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20">
              Rank Leveler
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Instantly set your sparks to jump to any rank (Sprout, Blossom, Ancient Forest, Celestial).
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(300)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-amber-400 text-white"
            >
              🌱 300 (Sapling)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(1500)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-amber-400 text-white"
            >
              🌸 1,500 (Blossom)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(6000)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-amber-400 text-white"
            >
              🌳 6,000 (Forest)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={setSparksBalance.isPending}
              onClick={() => setSparksBalance.mutate(10000)}
              className="border-slate-700 bg-slate-950 text-xs hover:border-amber-400 text-white"
            >
              🌌 10,000 (Celestial)
            </Button>
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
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
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs"
            >
              Set to {customSparks.toLocaleString()} ✨
            </Button>
          </div>
        </div>

        {/* 3. Streak Forge */}
        <div className={cyberCard}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-orange-300 flex items-center gap-2">
              <Flame className="size-4" /> Streak Forge & Milestones
            </h3>
            <span className="text-[10px] bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/20">
              Streak Control
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Set your study streak to test milestone notifications, streak badges, and at-risk shields.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {[3, 7, 14, 30, 50, 100, 365].map((d) => (
              <Button
                key={d}
                size="sm"
                variant="outline"
                disabled={setStreakValue.isPending}
                onClick={() => setStreakValue.mutate(d)}
                className={`border-slate-700 bg-slate-950 text-xs text-white hover:border-orange-400 ${
                  currentStreak === d ? "ring-2 ring-orange-500 font-bold" : ""
                }`}
              >
                {d} Days 🔥
              </Button>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-800">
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
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs"
            >
              Forge {customStreak}-Day Streak
            </Button>
          </div>
        </div>

        {/* 4. Reward Sound & Celebration Simulator */}
        <div className={cyberCard}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-purple-300 flex items-center gap-2">
              <Volume2 className="size-4" /> Reward Sound & FX Tester
            </h3>
            <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">
              Audio Engine
            </span>
          </div>
          <p className="text-xs text-slate-300">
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
              className="border-slate-700 bg-slate-950 text-xs text-white hover:border-purple-400"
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
              className="border-slate-700 bg-slate-950 text-xs text-white hover:border-purple-400"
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
              className="border-slate-700 bg-slate-950 text-xs text-white hover:border-purple-400"
            >
              🪙 Play Spark Chime
            </Button>
          </div>
        </div>
      </div>

      {/* BADGE VAULT */}
      <div className={cyberCard}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-amber-300 flex items-center gap-2">
              <Award className="size-5" /> Master Badge Vault
            </h3>
            <p className="text-xs text-slate-300">
              Toggle any badge on or off for your account to review how badges look on student profiles.
            </p>
          </div>
          <Button
            size="sm"
            disabled={unlockAllBadges.isPending}
            onClick={() => unlockAllBadges.mutate()}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs gap-1.5"
          >
            <CheckCircle2 className="size-4" /> Unlock All Badges
          </Button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {(myBadges.data?.all ?? []).map((b) => {
            const isUnlocked = myBadges.data?.unlockedSet.has(b.id) ?? false;
            return (
              <div
                key={b.id}
                className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                  isUnlocked
                    ? "bg-amber-500/10 border-amber-500/40 text-white"
                    : "bg-slate-950/60 border-slate-800 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl shrink-0">{b.icon || "🏅"}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs truncate text-white">{b.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{b.description}</p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant={isUnlocked ? "secondary" : "outline"}
                  className="h-7 text-[10px] px-2.5 font-bold"
                  disabled={toggleBadge.isPending}
                  onClick={() => toggleBadge.mutate({ badgeId: b.id, unlock: !isUnlocked })}
                >
                  {isUnlocked ? "Revoke" : "Grant"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
