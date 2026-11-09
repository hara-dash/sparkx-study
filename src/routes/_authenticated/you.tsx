import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, Bubble } from "@/components/AppShell";
import { formatDuration, initials, useIsAdmin, useUser } from "@/lib/auth";
import {
  levelEmoji,
  levelFor,
  levels,
  sparksFromSeconds,
  streakFromDates,
  useMyStats,
  streakMilestones,
  useLeaderboard,
} from "@/lib/stats";
import { Achievement } from "@/components/Achievement";
import { SendNotification } from "@/components/Notifications";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import {
  Award,
  Flame,
  Settings,
  Sparkles,
  Crown,
  Share2,
  Camera,
  Pencil,
  Clock,
  Target,
  BarChart3,
  Brain,
  Headphones,
  BookOpen,
  Users,
  ChevronRight,
  ArrowRight,
  Zap,
  Check,
  Shield,
} from "lucide-react";
import { GamificationPanel } from "@/components/GamificationPanel";
import { useUserLevel } from "@/lib/gamification";
import { SparkAIRestore } from "@/components/SparkAI";
import { StudyInsights } from "@/components/StudyInsights";
import { StreakVault } from "@/components/StreakVault";
import { uploadAvatar } from "@/lib/media";
import { Block, BlockGroup } from "@/lib/studio";
import { shareCard } from "@/lib/share-card";
import { useIsPremium } from "@/components/PremiumGate";

export const Route = createFileRoute("/_authenticated/you")({
  validateSearch: (search: Record<string, unknown>): { settings?: boolean } =>
    search["settings"] === true || search["settings"] === "true" ? { settings: true } : {},
  head: () => ({
    meta: [
      { title: "Your profile, sparks & streak — Study Spark" },
      {
        name: "description",
        content: "Your study hub, sparks, streak vault, badges, and detailed learning analytics.",
      },
    ],
  }),
  component: YouPage,
});

const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

type TabKey = "analytics" | "streak" | "badges" | "insights";

function YouPage() {
  const isOwnerUser = useIsAdmin();
  const search = Route.useSearch();
  const { user } = useUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { dark, toggle } = useTheme();

  const isPremiumQuery = useIsPremium();
  const isPremium = !!isPremiumQuery.data;

  const [activeTab, setActiveTab] = useState<TabKey>("analytics");
  const [period, setPeriod] = useState<"daily" | "weekly">("daily");
  const [tool, setTool] = useState<null | "goal">(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [subjects] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("sprout-subjects");
      if (saved) return JSON.parse(saved);
    } catch {}
    return ["Math", "Physics", "Chemistry", "Biology", "English", "General"];
  });

  useEffect(() => {
    if (search.settings) {
      navigate({ to: "/settings", replace: true });
    }
  }, [search.settings, navigate]);

  const profile = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, color, avatar_url, daily_target_hours, weekly_target_hours, focus_layout")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const displayName = profile.data?.display_name ?? "Student";

  useEffect(() => {
    if (profile.data?.display_name) {
      setNameInput(profile.data.display_name);
    }
  }, [profile.data?.display_name]);

  const stats = useQuery({
    queryKey: ["my-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("seconds, ended_at")
        .eq("is_active", false)
        .eq("user_id", user!.id);
      if (error) throw error;
      const since = new Date();
      since.setDate(since.getDate() - 6);
      since.setHours(0, 0, 0, 0);
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(since);
        d.setDate(since.getDate() + i);
        return { label: dayLabels[d.getDay()]!, seconds: 0 };
      });
      let total = 0;
      let week = 0;
      let today = 0;
      const todayDate = new Date().toDateString();
      for (const row of data) {
        total += row.seconds;
        if (new Date(row.ended_at).toDateString() === todayDate) today += row.seconds;
        const idx = Math.floor(
          (new Date(row.ended_at).setHours(0, 0, 0, 0) - since.getTime()) / 86400000,
        );
        if (idx >= 0 && idx < 7) {
          days[idx]!.seconds += row.seconds;
          week += row.seconds;
        }
      }
      return {
        days,
        total,
        today,
        week,
        sessions: data.length,
        streak: streakFromDates(data.map((d) => d.ended_at)),
      };
    },
  });

  const global = useLeaderboard("all");
  const rank = (global.data?.findIndex((r) => r.userId === user?.id) ?? -1) + 1;

  const userLevel = useUserLevel(user?.id);
  const fl = (profile.data?.focus_layout as Record<string, any>) || {};
  const dbSparks = userLevel.data?.sparks;
  const manualSparks = typeof fl.manual_sparks === "number" ? fl.manual_sparks : null;
  const sessionSparks = sparksFromSeconds(stats.data?.total ?? 0);
  const sparks = Math.max(manualSparks ?? 0, dbSparks ?? 0, sessionSparks);

  const periodSeconds = period === "daily" ? (stats.data?.today ?? 0) : (stats.data?.week ?? 0);
  const calculatedPeriodSparks = sparksFromSeconds(periodSeconds);
  const periodSparks = calculatedPeriodSparks > 0 ? calculatedPeriodSparks : sparks;
  const dailyHours = Number(profile.data?.daily_target_hours ?? 10);
  const weeklyHours = Number(profile.data?.weekly_target_hours ?? 60);
  const targetHours = period === "daily" ? dailyHours : weeklyHours;
  const target = Math.max(1, Math.round(targetHours * 10));
  const lvl = levelFor(sparks);
  const myStats = useMyStats(user?.id);
  const manualStreak = typeof fl.manual_streak === "number" && fl.manual_streak > 0 ? fl.manual_streak : null;
  const computedStreak = myStats.data?.current ?? stats.data?.streak ?? 0;
  const streak = manualStreak !== null ? Math.max(manualStreak, computedStreak) : computedStreak;
  const bestStreak = Math.max(myStats.data?.best ?? 0, streak);
  const saverReady = !!myStats.data?.saverReady;

  const sparkMilestone = [100, 250, 500, 1000, 2500, 5000, 10000].filter((m) => sparks >= m).at(-1);

  const saveProfile = useMutation({
    mutationFn: async (patch: {
      display_name?: string;
      avatar_url?: string | null;
      daily_target_hours?: number;
      weekly_target_hours?: number;
    }) => {
      if (!user) return;
      await supabase.rpc("ensure_profile");
      const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      setIsEditingName(false);
      setTool(null);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["public-profiles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  async function onPick(file: File | undefined) {
    if (!file || !user) return;
    try {
      toast.loading("Uploading avatar...");
      const path = await uploadAvatar(file, user.id);
      await saveProfile.mutateAsync({ avatar_url: path });
      toast.dismiss();
      toast.success("Avatar updated successfully!");
    } catch {
      toast.dismiss();
      toast.error("Could not update profile photo");
    }
  }

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      toast.error("Name cannot be empty");
      return;
    }
    saveProfile.mutate({ display_name: trimmed });
  };

  const handleShareCard = async () => {
    try {
      await shareCard({
        title: "Study Spark Student Pass",
        big: `${sparks.toLocaleString()} ✦`,
        lines: [
          displayName,
          `🔥 ${streak} Day Study Streak`,
          `🏆 ${lvl.current.name} (Level ${lvl.index + 1})`,
          `⏱️ ${formatDuration(stats.data?.total ?? 0)} Studied Total`,
        ],
      });
      toast.success("Study card shared successfully!");
    } catch {
      toast.error("Could not share study card");
    }
  };

  const max = Math.max(1, ...(stats.data?.days.map((d) => d.seconds) ?? [1]));
  const premiumTier = fl.premium_tier as string | undefined;
  const premiumKeyPrefix = fl.premium_key_prefix as string | undefined;

  return (
    <AppShell>
      <input
        type="file"
        ref={fileRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      {/* Hero Student Passport Card */}
      <BlockGroup>
        <Block id="you.profile" page="you">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-ink via-ink/95 to-ink/90 p-6 sm:p-8 text-cream shadow-2xl border border-white/10">
            {/* Ambient Background Aura */}
            <div className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-brand/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-12 size-56 rounded-full bg-accent/20 blur-3xl" />

            {/* Top Right Action Icons */}
            <div className="absolute right-4 top-4 flex items-center gap-2 z-10">
              <button
                onClick={handleShareCard}
                className="grid size-9 place-items-center rounded-full bg-white/10 text-cream/80 hover:bg-white/20 hover:text-white transition active:scale-90 backdrop-blur-md border border-white/10"
                title="Share Study Card"
                aria-label="Share Card"
              >
                <Share2 className="size-4" />
              </button>
              <Link
                to="/settings"
                className="grid size-9 place-items-center rounded-full bg-white/10 text-cream/80 hover:bg-white/20 hover:text-white transition active:scale-90 backdrop-blur-md border border-white/10"
                title="Settings & Preferences"
                aria-label="Settings"
              >
                <Settings className="size-4" />
              </Link>
            </div>

            {/* Profile Info */}
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
              {/* Avatar with click-to-change camera trigger */}
              <div
                onClick={() => fileRef.current?.click()}
                className="group relative size-20 shrink-0 cursor-pointer rounded-full shadow-lg ring-2 ring-brand/40 transition hover:ring-brand"
                title="Click to change profile photo"
              >
                <Bubble
                  label={initials(displayName)}
                  color={profile.data?.color ?? "brand"}
                  size="lg"
                  src={profile.data?.avatar_url}
                />
                <div className="absolute inset-0 grid place-items-center rounded-full bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                  <Camera className="size-5 text-white" />
                </div>
                <div className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-brand text-brand-foreground shadow-md ring-2 ring-ink">
                  <Camera className="size-3" />
                </div>
              </div>

              {/* Identity & Level */}
              <div className="min-w-0 flex-1">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Enter your name"
                      className="h-9 w-full max-w-xs rounded-xl bg-white/15 px-3 text-base font-bold text-white outline-none ring-1 ring-brand focus:ring-2"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveName();
                        if (e.key === "Escape") setIsEditingName(false);
                      }}
                    />
                    <Button
                      size="sm"
                      className="h-9 rounded-xl bg-brand text-brand-foreground font-bold"
                      onClick={handleSaveName}
                      disabled={saveProfile.isPending}
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-9 rounded-xl text-cream/70 hover:text-white"
                      onClick={() => setIsEditingName(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="truncate font-display text-2xl font-bold tracking-tight text-white">
                      {displayName}
                    </h1>
                    <button
                      onClick={() => {
                        setNameInput(displayName);
                        setIsEditingName(true);
                      }}
                      className="rounded-lg p-1 text-cream/40 hover:bg-white/10 hover:text-white transition"
                      title="Edit display name"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </div>
                )}

                <p className="truncate text-xs font-semibold text-cream/60 mt-0.5">{user?.email}</p>

                {/* Level, Badges & VIP status pills */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-black text-ink shadow-sm">
                    <span>{levelEmoji[lvl.current.name] ?? "✨"}</span>
                    <span>{lvl.current.name}</span>
                    <span className="opacity-70 text-[10px]">· Lvl {lvl.index + 1}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-cream/90 backdrop-blur-sm border border-white/10">
                    <span>🏆</span>
                    <span>{rank > 0 ? `Rank #${rank}` : "Leaderboard Ready"}</span>
                  </span>

                  {isPremium ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1 text-xs font-black text-ink shadow-sm">
                      <Crown className="size-3" />
                      <span>SparkX VIP Pass</span>
                    </span>
                  ) : (
                    <Link
                      to="/premium"
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand/20 hover:bg-brand/30 border border-brand/40 px-3 py-1 text-xs font-extrabold text-brand transition active:scale-95"
                    >
                      <Zap className="size-3" />
                      <span>Upgrade to Pro — ₹49</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Block>
      </BlockGroup>

      {/* Always-Visible 4-Widget Bento Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="group" aria-label="Study Metrics">
        {/* Streak */}
        <div
          onClick={() => setActiveTab("streak")}
          className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border ${
            activeTab === "streak"
              ? "bg-amber-500/10 border-amber-500/40 shadow-lg shadow-amber-500/5 ring-1 ring-amber-500/30"
              : "bg-card hover:bg-accent/40 border-border/60 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Streak</span>
            <Flame className="size-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight font-display">
            {streak} <span className="text-xs font-semibold text-muted-foreground">days</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Best: {bestStreak}d</span>
            {saverReady && <span className="text-emerald-500 font-bold">• Shield ready</span>}
          </div>
        </div>

        {/* Sparks */}
        <div
          onClick={() => setActiveTab("analytics")}
          className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border ${
            activeTab === "analytics"
              ? "bg-brand/10 border-brand/40 shadow-lg shadow-brand/5 ring-1 ring-brand/30"
              : "bg-card hover:bg-accent/40 border-border/60 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Sparks</span>
            <Sparkles className="size-4 text-brand" />
          </div>
          <div className="text-2xl font-black tracking-tight font-display">
            {sparks.toLocaleString()} <span className="text-xs font-semibold text-muted-foreground">✦</span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground truncate">
            {lvl.next ? `${lvl.next.min - sparks} to ${lvl.next.name}` : "Celestial reached 🌌"}
          </div>
        </div>

        {/* Today's Focus */}
        <div
          onClick={() => setActiveTab("analytics")}
          className="cursor-pointer rounded-2xl p-4 transition-all duration-200 border bg-card hover:bg-accent/40 border-border/60 shadow-sm"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Today's Focus</span>
            <Clock className="size-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black tracking-tight font-display">
            {formatDuration(stats.data?.today ?? 0)}
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-cyan-500 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(((stats.data?.today ?? 0) / (dailyHours * 3600)) * 100),
                  )}%`,
                }}
              />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground">{dailyHours}h goal</span>
          </div>
        </div>

        {/* Completed Sessions */}
        <div
          onClick={() => setActiveTab("insights")}
          className={`cursor-pointer rounded-2xl p-4 transition-all duration-200 border ${
            activeTab === "insights"
              ? "bg-indigo-500/10 border-indigo-500/40 shadow-lg shadow-indigo-500/5 ring-1 ring-indigo-500/30"
              : "bg-card hover:bg-accent/40 border-border/60 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Sessions</span>
            <Target className="size-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black tracking-tight font-display">
            {stats.data?.sessions ?? 0} <span className="text-xs font-semibold text-muted-foreground">total</span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground truncate">
            {formatDuration(stats.data?.total ?? 0)} lifetime
          </div>
        </div>
      </div>

      {/* SparkX VIP Pass Card / Banner */}
      {isPremium ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500/15 via-ink to-amber-500/10 p-5 sm:p-6 text-foreground border border-amber-500/30 shadow-lg">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-amber-400/20 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-400/20 text-amber-500 ring-1 ring-amber-400/40">
                <Crown className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    SparkX VIP Membership Active
                  </h3>
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-500">
                    {premiumTier === "lifetime" ? "Lifetime Access" : "Active Plan"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {premiumKeyPrefix
                    ? `Key Reference: ${premiumKeyPrefix} • Full VIP suite active`
                    : "All premium soundscapes, AI vision models, and custom themes unlocked."}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5">
                    <Check className="size-3" /> Unlimited AI Tutor
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5">
                    <Check className="size-3" /> 8D Soundscapes
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5">
                    <Check className="size-3" /> VIP Shield & Badges
                  </span>
                </div>
              </div>
            </div>
            <Link
              to="/premium"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card border border-border px-4 py-2.5 text-xs font-bold text-foreground hover:bg-accent transition shrink-0 shadow-sm"
            >
              <span>Manage Pass</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-950/80 via-ink to-amber-950/50 p-5 sm:p-6 text-cream border border-brand/40 shadow-xl">
          <div className="pointer-events-none absolute -right-10 -bottom-10 size-48 rounded-full bg-brand/25 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand/20 text-brand ring-1 ring-brand/40">
                <Zap className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-white">
                    SparkX Access Pass — Early Bird Offer
                  </h3>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                    95% OFF
                  </span>
                </div>
                <p className="mt-1 text-xs text-cream/70 max-w-xl leading-relaxed">
                  Get full VIP access for just <strong className="text-white font-extrabold">₹49</strong> (regularly ₹999). Unlock unlimited AI doubt solving, 8D audio focus tracks, exclusive badges, and zero rate limits.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold text-brand-foreground/80">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-cream">
                    ✦ Instant Key Activation
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-cream">
                    ✦ 365 Days Access
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-cream">
                    ✦ Razorpay Secured
                  </span>
                </div>
              </div>
            </div>
            <Link
              to="/premium"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-xs font-black text-brand-foreground shadow-lg shadow-brand/20 hover:scale-[1.02] active:scale-95 transition shrink-0"
            >
              <span>Get Pass for ₹49</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Feature Hub Navigation Switcher */}
      <div className="flex items-center gap-1.5 rounded-2xl bg-muted/60 p-1.5 border border-border/60 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab("analytics")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 ${
            activeTab === "analytics"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <BarChart3 className="size-3.5 text-brand" />
          Study Analytics
        </button>
        <button
          onClick={() => setActiveTab("streak")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 ${
            activeTab === "streak"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Flame className="size-3.5 text-amber-500" />
          Streak Vault
        </button>
        <button
          onClick={() => setActiveTab("badges")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 ${
            activeTab === "badges"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Award className="size-3.5 text-purple-500" />
          Badges & Levels
        </button>
        <button
          onClick={() => setActiveTab("insights")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 ${
            activeTab === "insights"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Brain className="size-3.5 text-indigo-500" />
          Study Insights
        </button>
      </div>

      {/* Tab 1: Study Analytics */}
      {activeTab === "analytics" && (
        <section className="relative overflow-hidden rounded-3xl bg-ink p-5 sm:p-6 text-cream shadow-xl ring-1 ring-brand/30">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-accent/25 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold">Your Study Rhythm</h2>
              <p className="text-xs text-cream/60 mt-0.5">10 sparks awarded for every hour focused</p>
            </div>
            <div className="flex gap-1 rounded-full bg-cream/10 p-1" role="group" aria-label="Statistics period">
              {(["daily", "weekly"] as const).map((p) => (
                <button
                  key={p}
                  aria-pressed={period === p}
                  className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                    period === p ? "bg-brand text-brand-foreground" : "text-cream/70 hover:text-white"
                  }`}
                  onClick={() => setPeriod(p)}
                >
                  {p === "daily" ? "Today" : "This week"}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-6 flex flex-col items-center gap-6 sm:flex-row">
            <SparkRing value={periodSparks} target={target} emoji={levelEmoji[lvl.current.name] ?? "🌰"} />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-cream/50">
                Rank {lvl.index + 1} of {levels.length}
              </p>
              <p className="font-display text-2xl font-bold text-white mt-0.5">{lvl.current.name}</p>
              <p className="mt-1 text-sm text-cream/70">
                {lvl.next ? `${lvl.next.min - sparks} sparks to ${lvl.next.name}` : "Celestial reached 🌌"}
              </p>
              <p className="mt-2 text-xs text-cream/60">
                {formatDuration(periodSeconds)} studied · {Math.max(0, target - periodSparks)} to target ({targetHours}h){" "}
                <button
                  className="font-bold text-brand underline underline-offset-2 ml-1"
                  onClick={() => setTool(tool === "goal" ? null : "goal")}
                >
                  {tool === "goal" ? "Close editor" : "Edit study goal"}
                </button>
              </p>
            </div>
          </div>

          {tool === "goal" && (
            <div className="relative mt-4 rounded-2xl bg-card p-4 text-foreground shadow-lg border border-border/80">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Adjust Study Target</h4>
                <button onClick={() => setTool(null)} className="text-xs text-muted-foreground hover:text-foreground">
                  Dismiss
                </button>
              </div>
              <GoalEditor
                daily={dailyHours}
                weekly={weeklyHours}
                onSave={(d, w) => {
                  if (!saveProfile.isPending) {
                    saveProfile.mutate({ daily_target_hours: d, weekly_target_hours: w });
                  }
                }}
              />
            </div>
          )}

          {/* All Levels progression roadmap */}
          <div className="relative mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cream/50 mb-2.5">Scholar Rank Progression</h3>
            <div className="grid grid-cols-7 gap-1.5">
              {levels.map((l) => (
                <div
                  key={l.name}
                  title={`${l.name} · ${l.min} sparks`}
                  className={`rounded-xl p-2 text-center transition border ${
                    periodSparks >= l.min
                      ? "bg-brand/25 border-brand text-white shadow-sm"
                      : "border-white/5 bg-white/5 opacity-35"
                  }`}
                >
                  <p className="text-lg leading-none">{levelEmoji[l.name]}</p>
                  <p className="mt-1.5 text-[8px] font-bold leading-tight truncate">{l.name}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Last 7 Days Histogram */}
          <div className="mt-6 border-t border-cream/15 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Last 7 Days Activity</h3>
              <span className="text-xs text-cream/60">
                All time: {formatDuration(stats.data?.total ?? 0)} · {sparks.toLocaleString()} ✦
              </span>
            </div>
            <div className="mt-4 flex h-28 items-end justify-between gap-2">
              {(stats.data?.days ?? []).map((d, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-bold text-cream/70">
                    {d.seconds > 0 ? `${Math.round((d.seconds / 3600) * 10) / 10}h` : ""}
                  </span>
                  <div
                    className="w-full rounded-xl bg-brand transition-all duration-500 hover:brightness-110"
                    style={{ height: `${Math.max(6, (d.seconds / max) * 100)}%` }}
                  />
                  <span className="text-[10px] font-bold text-cream/60">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {sparkMilestone && (
            <div className="mt-5 pt-4 border-t border-cream/15">
              <Achievement
                achievementKey={`sparks:${sparkMilestone}`}
                kind="sparks"
                value={sparkMilestone}
                label={`${sparkMilestone} lifetime sparks`}
                name={displayName}
              />
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Streak Vault */}
      {activeTab === "streak" && <StreakVault displayName={displayName} />}

      {/* Tab 3: Badges & Trophies */}
      {activeTab === "badges" && (
        <section className="rounded-3xl bg-card p-5 shadow-sm border border-border/70">
          <GamificationPanel name={displayName} />
        </section>
      )}

      {/* Tab 4: Study Insights */}
      {activeTab === "insights" && (
        <section className="rounded-3xl bg-card p-5 sm:p-6 shadow-sm border border-border/70">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold">Deep Learning Insights</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Study habits, subject distribution, and peak productivity hours.
              </p>
            </div>
          </div>
          {user && <StudyInsights userId={user.id} subjects={subjects} />}
        </section>
      )}

      {/* Quick Launch Shortcuts Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/focus"
          className="group flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-brand/40 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand">
              <Headphones className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Focus Room</p>
              <p className="text-xs text-muted-foreground">Timer & Binaural Audio</p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/materials"
          className="group flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-brand/40 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <BookOpen className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Materials Desk</p>
              <p className="text-xs text-muted-foreground">Notes & Cheat Sheets</p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/circles"
          className="group flex items-center justify-between rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-brand/40 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-purple-500/10 text-purple-500">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Study Circles</p>
              <p className="text-xs text-muted-foreground">Community & Squads</p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Spark AI Doubt Solver History Card */}
      <SparkAIRestore />

      {/* Owner Access Card (Only visible to admin) */}
      {isOwnerUser && (
        <Link
          to="/owner"
          className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-ink via-ink/95 to-card p-4 text-cream shadow-md border border-amber-500/30 transition hover:border-amber-500/60"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-amber-500/20 text-amber-400">
              <Crown className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold">Owner Dashboard</span>
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                  Admin Access
                </span>
              </div>
              <p className="text-xs text-cream/65 mt-0.5">
                Commercial Pricing · Student VIPs · Circles · Spark AI Analytics
              </p>
            </div>
          </div>
          <ChevronRight className="size-5 text-cream/70 group-hover:translate-x-1 transition" />
        </Link>
      )}

      <SendNotification />
    </AppShell>
  );
}

function GoalEditor({
  daily,
  weekly,
  onSave,
}: {
  daily: number;
  weekly: number;
  onSave: (d: number, w: number) => void;
}) {
  const [d, setD] = useState(String(daily));
  const [w, setW] = useState(String(weekly));

  const dailyPresets = [2, 4, 6, 8, 10, 12];
  const weeklyPresets = [15, 30, 45, 60, 75];

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl bg-card p-2"
      onSubmit={(e) => {
        e.preventDefault();
        const dn = Math.min(24, Math.max(0.5, Number(d) || 0));
        const wn = Math.min(168, Math.max(1, Number(w) || 0));
        onSave(dn, wn);
      }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-bold text-foreground">Daily Target Hours</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={d}
              onChange={(e) => setD(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-bold text-foreground outline-none ring-1 ring-border focus:ring-brand"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {dailyPresets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setD(String(val))}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold border transition ${
                  Number(d) === val
                    ? "bg-brand text-brand-foreground border-brand"
                    : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {val}h
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-foreground">Weekly Target Hours</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              step="1"
              min="1"
              max="168"
              value={w}
              onChange={(e) => setW(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-bold text-foreground outline-none ring-1 ring-border focus:ring-brand"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {weeklyPresets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setW(String(val))}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold border transition ${
                  Number(w) === val
                    ? "bg-brand text-brand-foreground border-brand"
                    : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {val}h
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-border">
        <Button type="submit" className="rounded-xl bg-brand text-brand-foreground font-bold px-6">
          Save Targets
        </Button>
      </div>
    </form>
  );
}

function SparkRing({ value, target, emoji }: { value: number; target: number; emoji: string }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / target);
  return (
    <div
      className="relative grid size-36 shrink-0 place-items-center"
      role="progressbar"
      aria-valuenow={Math.min(value, target)}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-label="Spark target"
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90 drop-shadow-[0_0_12px_var(--brand)]">
        <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-all duration-700"
        />
      </svg>
      <div className="text-center">
        <p className="text-2xl leading-none">{emoji}</p>
        <p className="font-display text-2xl font-bold tabular-nums text-white mt-0.5">{value}</p>
        <p className="text-[10px] text-cream/60">/ {target} ✦</p>
      </div>
    </div>
  );
}
