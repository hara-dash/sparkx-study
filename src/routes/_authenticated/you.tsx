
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
  ChevronRight,
  Zap,
} from "lucide-react";
import { GamificationPanel } from "@/components/GamificationPanel";
import { useUserLevel } from "@/lib/gamification";
import { SparkAIRestore } from "@/components/SparkAI";
import { StreakVault } from "@/components/StreakVault";
import { uploadAvatar } from "@/lib/media";
import { Block, BlockGroup } from "@/lib/studio";
import { shareCard } from "@/lib/share-card";
import { useIsPremium } from "@/components/PremiumGate";
import { useCommercialPricing, getEarlyBirdPrice } from "@/lib/razorpay";
import { StudyiconPickerModal } from "@/components/studyicon/StudyiconPickerModal";
import { StudyiconRenderer } from "@/components/studyicon/StudyiconRenderer";
import { readCachedStudyiconModel } from "@/lib/live-study-presence";
import { SparkBazaarModal } from "@/components/bazaar/SparkBazaarModal";
import { useSparkOrbs, useSparkEconomyConfig } from "@/lib/spark-orbs";
import { ReferAndEarnCard } from "@/components/ReferAndEarnCard";

function CompleteProfileCard({
  profile,
  userId,
  onComplete,
}: {
  profile: any;
  userId: string;
  onComplete: () => void;
}) {
  const [completed, setCompleted] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof sessionStorage === "undefined") return false;
    return sessionStorage.getItem(`spark_dismiss_complete_profile_${userId}`) === "1";
  });
  const [selectedExam, setSelectedExam] = useState(profile?.exam_choice && profile.exam_choice !== "other" ? profile.exam_choice : "jee");
  const [dailyGoal, setDailyGoal] = useState<number>(profile?.daily_target_hours || 4);
  const [targetDate, setTargetDate] = useState<string>(profile?.custom_exam_date || "");
  const [saving, setSaving] = useState(false);

  const fl = (profile?.focus_layout && typeof profile.focus_layout === "object") ? profile.focus_layout : {};
  const isLocallyCompleted = typeof localStorage !== "undefined" && localStorage.getItem(`spark_profile_completed_${userId}`) === "true";
  const isLocallySkipped = typeof localStorage !== "undefined" && localStorage.getItem(`spark_skipped_onboarding_${userId}`) === "true";
  
  // Show ONLY if user explicitly skipped onboarding, and has NOT yet completed profile setup
  const isExplicitlySkipped = fl.skipped_onboarding === true || isLocallySkipped;
  const isAlreadyCompleted = isLocallyCompleted || fl.profile_completed === true;

  if (!isExplicitlySkipped || isAlreadyCompleted || completed || dismissed) {
    return null;
  }

  const exams = [
    { id: "jee", label: "JEE Main & Adv" },
    { id: "neet", label: "NEET UG" },
    { id: "cuet", label: "CUET" },
    { id: "upsc", label: "UPSC CSE" },
    { id: "gate", label: "GATE" },
    { id: "nda", label: "NDA / Defense" },
    { id: "boards", label: "Class 10/12 Boards" },
  ];

  async function handleComplete() {
    setSaving(true);
    try {
      const nextFl = (profile?.focus_layout && typeof profile.focus_layout === "object")
        ? { ...profile.focus_layout, profile_completed: true, skipped_onboarding: false }
        : { profile_completed: true, skipped_onboarding: false };

      const { error } = await supabase.from("profiles").update({
        exam_choice: selectedExam,
        daily_target_hours: dailyGoal,
        custom_exam_date: targetDate || null,
        onboarded_at: profile?.onboarded_at || new Date().toISOString(),
        focus_layout: nextFl,
      }).eq("id", userId);

      if (error) throw error;

      // Mark locally as completed permanently so it hides instantly and stays hidden
      setCompleted(true);
      try {
        localStorage.setItem(`spark_profile_completed_${userId}`, "true");
        localStorage.removeItem(`spark_skipped_onboarding_${userId}`);
      } catch {}

      toast.success("Profile setup complete! Exam Hub and ranker tools unlocked 🎯");
      onComplete();
    } catch (err: any) {
      toast.error(err?.message || "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(`spark_dismiss_complete_profile_${userId}`, "1");
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-brand/40 bg-gradient-to-br from-brand/10 via-card to-card p-4 sm:p-6 shadow-lg space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-xl bg-brand text-brand-foreground text-sm font-black shadow-sm">
              🎯
            </span>
            <h3 className="font-display text-base sm:text-lg font-black text-foreground">
              Complete Your Profile
            </h3>
            <span className="rounded-full bg-brand/20 border border-brand/30 px-2 py-0.5 text-[10px] font-black text-brand">
              Action Required
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            You skipped initial onboarding. Set your target exam & study hours to unlock tailored PYQs, CBT mocks, and streak rewards.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
          title="Dismiss for this session"
        >
          ✕
        </button>
      </div>

      {/* Target Exam Selection */}
      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-wider text-foreground">
          1. Choose Your Target Exam
        </label>
        <div className="flex flex-wrap gap-1.5">
          {exams.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExam(ex.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                selectedExam === ex.id
                  ? "bg-brand text-brand-foreground shadow-sm scale-102 ring-2 ring-brand/30"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Daily Target Hours */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-black">
          <span className="uppercase tracking-wider text-foreground">2. Daily Study Target</span>
          <span className="text-brand font-black">{dailyGoal} Hours / Day</span>
        </div>
        <div className="flex items-center gap-2">
          {[2, 4, 6, 8, 10, 12].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setDailyGoal(h)}
              className={`flex-1 rounded-xl py-1.5 text-xs font-black transition cursor-pointer ${
                dailyGoal === h
                  ? "bg-brand text-brand-foreground shadow-xs ring-2 ring-brand/30"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
        <Button
          size="sm"
          variant="ghost"
          onClick={handleDismiss}
          className="rounded-xl text-xs font-bold text-muted-foreground"
        >
          Remind Me Later
        </Button>
        <Button
          size="sm"
          onClick={handleComplete}
          disabled={saving}
          className="rounded-xl bg-brand hover:bg-brand/90 text-brand-foreground font-black text-xs px-5 shadow-sm"
        >
          {saving ? "Saving Setup..." : "Save Profile & Finish Setup 🚀"}
        </Button>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/you")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { settings?: boolean } =>
    search["settings"] === true || search["settings"] === "true" ? { settings: true } : {},
  head: () => ({
    meta: [
      { title: "Your profile, sparks & streak — Study SparkX" },
      {
        name: "description",
        content: "Your sparks, study streak, level, study targets and profile.",
      },
      { property: "og:title", content: "Your profile, sparks & streak — Study SparkX" },
      { property: "og:description", content: "Your sparks, study streak, level, study targets and profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: YouPage,
});

const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

function YouPage() {
  const isOwnerUser = useIsAdmin();
  const search = Route.useSearch();
  const { user } = useUser();
  const authedContext = (Route.useRouteContext?.() || {}) as { user?: any };
  const effectiveUser = user || authedContext?.user;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { dark, toggle } = useTheme();

  const isPremiumQuery = useIsPremium();
  const isPremium = !!isPremiumQuery.data;

  const { data: commercialPricing } = useCommercialPricing();
  const earlyBirdPrice = getEarlyBirdPrice(commercialPricing);

  const [panel, setPanel] = useState<null | "sparks" | "streak" | "badges">(null);
  useEffect(() => {
    const handler = (e: Event) => {
      const next = (e as CustomEvent<null | "sparks" | "streak" | "badges">).detail;
      setPanel(next);
    };
    window.addEventListener("sparkx:tour-open-you-panel", handler);
    return () => window.removeEventListener("sparkx:tour-open-you-panel", handler);
  }, []);
  const [period, setPeriod] = useState<"daily" | "weekly">("daily");
  const [tool, setTool] = useState<null | "goal">(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [bazaarModalOpen, setBazaarModalOpen] = useState(false);
  const { balance: orbBalance, isOwner } = useSparkOrbs(effectiveUser?.id);
  const { config: economyConfig } = useSparkEconomyConfig();
  const avatarEnabled = economyConfig.avatar_enabled;
  const orbsEnabled = economyConfig.enabled;
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (search.settings) {
      navigate({ to: "/settings", replace: true });
    }
  }, [search.settings, navigate]);

  const profile = useQuery({
    queryKey: ["profile", effectiveUser?.id],
    enabled: !!effectiveUser?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, color, avatar_url, daily_target_hours, weekly_target_hours, focus_layout, exam_choice, onboarded_at, custom_exam_name, custom_exam_date")
        .eq("id", effectiveUser!.id)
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
    queryKey: ["my-stats", effectiveUser?.id],
    enabled: !!effectiveUser?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("seconds, ended_at")
        .eq("is_active", false)
        .eq("user_id", effectiveUser!.id);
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
      for (const row of (data ?? [])) {
        const secs = Number(row?.seconds) || 0;
        total += secs;
        if (row?.ended_at && new Date(row.ended_at).toDateString() === todayDate) {
          today += secs;
        }
        if (row?.ended_at) {
          const idx = Math.floor(
            (new Date(row.ended_at).setHours(0, 0, 0, 0) - since.getTime()) / 86400000,
          );
          if (idx >= 0 && idx < 7) {
            days[idx]!.seconds += secs;
            week += secs;
          }
        }
      }
      return {
        days,
        total,
        today,
        week,
        sessions: (data ?? []).length,
        streak: streakFromDates((data ?? []).filter((d) => d.ended_at).map((d) => d.ended_at)),
      };
    },
  });

  const global = useLeaderboard("all");
  const rank = (global.data?.findIndex((r) => r.userId === effectiveUser?.id) ?? -1) + 1;

  const userLevel = useUserLevel(effectiveUser?.id);
  const fl = (profile.data?.focus_layout as Record<string, any>) || {};
  const dbSparks = userLevel.data?.sparks;
  const manualSparks = typeof fl.manual_sparks === "number" ? fl.manual_sparks : null;
  const sessionSparks = sparksFromSeconds(stats.data?.total ?? 0);
  const sparks = Math.max(manualSparks ?? 0, dbSparks ?? 0, sessionSparks);

  const periodSeconds = period === "daily" ? (stats.data?.today ?? 0) : (stats.data?.week ?? 0);

  if (!effectiveUser) {
    return (
      <AppShell>
        <div className="min-h-[60vh] grid place-items-center p-6 text-muted-foreground text-sm font-semibold">
          <div className="flex flex-col items-center gap-3">
            <span className="animate-spin text-2xl text-brand">✨</span>
            <p>Loading your spark profile…</p>
          </div>
        </div>
      </AppShell>
    );
  }
  const calculatedPeriodSparks = sparksFromSeconds(periodSeconds);
  const periodSparks = calculatedPeriodSparks > 0 ? calculatedPeriodSparks : sparks;
  const dailyHours = Number(profile.data?.daily_target_hours ?? 10);
  const weeklyHours = Number(profile.data?.weekly_target_hours ?? 60);
  const targetHours = period === "daily" ? dailyHours : weeklyHours;
  const target = Math.max(1, Math.round(targetHours * 10));
  const lvl = levelFor(sparks);
  const myStats = useMyStats(effectiveUser?.id);
  const manualStreak = typeof fl.manual_streak === "number" && fl.manual_streak > 0 ? fl.manual_streak : null;
  const computedStreak = myStats.data?.current ?? stats.data?.streak ?? 0;
  const streak = manualStreak !== null ? Math.max(manualStreak, computedStreak) : computedStreak;

  const sparkMilestone = [100, 250, 500, 1000, 2500, 5000, 10000].filter((m) => sparks >= m).at(-1);

  const saveProfile = useMutation({
    mutationFn: async (patch: {
      display_name?: string;
      avatar_url?: string | null;
      daily_target_hours?: number;
      weekly_target_hours?: number;
    }) => {
      if (!effectiveUser) return;
      await supabase.rpc("ensure_profile");
      const { error } = await supabase.from("profiles").update(patch).eq("id", effectiveUser.id);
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
    if (!file || !effectiveUser) return;
    try {
      toast.loading("Uploading avatar...");
      const path = await uploadAvatar(file, effectiveUser.id);
      await saveProfile.mutateAsync({ avatar_url: path });
      toast.dismiss();
      toast.success("Avatar updated!");
    } catch (err) {
      toast.dismiss();
      toast.error(err instanceof Error ? err.message : "Could not upload avatar photo");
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
        title: "Study Spark Pass",
        big: `${sparks.toLocaleString()} ✦`,
        lines: [
          displayName,
          `🔥 ${streak} Day Streak`,
          `🏆 ${lvl.current.name} (Lvl ${lvl.index + 1})`,
          `⏱️ ${formatDuration(stats.data?.total ?? 0)} Studied`,
        ],
      });
      toast.success("Study card shared!");
    } catch {
      toast.error("Could not share study card");
    }
  };

  const max = Math.max(1, ...(stats.data?.days.map((d) => d.seconds) ?? [1]));

  return (
    <AppShell>
      <input
        type="file"
        ref={fileRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      {/* Upgraded Profile Hero Card */}
      <BlockGroup>
        <Block id="you.profile" page="you">
          <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-xl border border-white/10">
            {/* Subtle Ambient Backlight */}
            <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-brand/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-8 size-36 rounded-full bg-accent/20 blur-2xl" />

            {/* Quick Actions (Share & Settings) */}
            <div className="absolute right-4 top-4 flex items-center gap-2 z-10">
              <button
                onClick={handleShareCard}
                className="grid size-9 place-items-center rounded-full bg-white/10 text-cream/80 hover:bg-white/25 hover:text-white transition active:scale-90 backdrop-blur-md border border-white/10"
                title="Share Study Card"
                aria-label="Share"
              >
                <Share2 className="size-4" />
              </button>
              <Link
                to="/settings"
                className="grid size-9 place-items-center rounded-full bg-white/10 text-cream/80 hover:bg-white/25 hover:text-white transition active:scale-90 backdrop-blur-md border border-white/10"
                title="Settings & Preferences"
                aria-label="Settings"
              >
                <Settings className="size-4" />
              </Link>
            </div>

            {/* Avatar & Identity */}
            <div className="relative flex items-center gap-4">
              <div
                onClick={() => fileRef.current?.click()}
                className="group relative size-20 shrink-0 cursor-pointer rounded-full ring-2 ring-brand/40 hover:ring-brand transition shadow-md"
                title="Click to change avatar photo"
              >
                <Bubble
                  label={displayName}
                  color={profile.data?.color ?? "brand"}
                  size="lg"
                  src={profile.data?.avatar_url || (effectiveUser?.user_metadata?.["avatar_url"] as string | undefined)}
                  className="size-full"
                />
                <div className="absolute inset-0 grid place-items-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="size-5 text-white" />
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-brand text-brand-foreground shadow ring-2 ring-neutral-900">
                  <Camera className="size-3" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Display name"
                      className="h-8 rounded-lg bg-white/15 px-2.5 text-sm font-bold text-white outline-none ring-1 ring-brand focus:ring-2 max-w-[180px]"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveName();
                        if (e.key === "Escape") setIsEditingName(false);
                      }}
                    />
                    <Button
                      size="sm"
                      className="h-8 rounded-lg bg-brand text-brand-foreground text-xs font-bold px-2.5"
                      onClick={handleSaveName}
                      disabled={saveProfile.isPending}
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg text-cream/70 hover:text-white text-xs px-2"
                      onClick={() => setIsEditingName(false)}
                    >
                      ✕
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="truncate font-display text-xl font-bold tracking-tight text-white">
                      {displayName}
                    </h1>
                    <button
                      onClick={() => {
                        setNameInput(displayName);
                        setIsEditingName(true);
                      }}
                      className="rounded p-1 text-cream/40 hover:bg-white/10 hover:text-white transition"
                      title="Edit display name"
                    >
                      <Pencil className="size-3" />
                    </button>
                  </div>
                )}

                <p className="truncate text-[11px] font-semibold text-cream/55">{effectiveUser?.email}</p>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-accent-foreground shadow-xs">
                    {levelEmoji[lvl.current.name] ?? "✨"} {lvl.current.name}
                  </span>

                  {isPremium ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                      <Crown className="size-3" /> Pro
                    </span>
                  ) : (
                    <Link
                      to="/premium"
                      className="inline-flex items-center gap-1 rounded-full bg-brand/20 border border-brand/40 px-2.5 py-0.5 text-[10px] font-extrabold text-brand hover:bg-brand/30 transition"
                    >
                      <Zap className="size-2.5" /> SparkX Pro · ₹{earlyBirdPrice} →
                    </Link>
                  )}
                </div>
              </div>
            </div>

            <p className="relative mt-4 text-xs font-semibold text-cream/65">
              {rank > 0 ? `Global rank #${rank}` : "Complete a session to join the leaderboard"}
            </p>
          </div>
        </Block>
      </BlockGroup>

      {/* Complete Profile banner for users who skipped onboarding */}
      {effectiveUser && (
        <CompleteProfileCard
          profile={profile.data}
          userId={effectiveUser.id}
          onComplete={() => {
            queryClient.invalidateQueries({ queryKey: ["profile"] });
            queryClient.invalidateQueries({ queryKey: ["exam-profile"] });
            queryClient.invalidateQueries({ queryKey: ["onboarded"] });
          }}
        />
      )}

      {/* ─── Spark Avatar & Spark Orbs Showcase ─── */}
      {(avatarEnabled || orbsEnabled) && (
        <div data-tour="you-avatar-orbs" className={`grid grid-cols-1 ${avatarEnabled && orbsEnabled ? "sm:grid-cols-2" : ""} gap-3.5`}>
          {/* Left: Studyicon Model */}
          {avatarEnabled && (
            <div className="relative overflow-hidden rounded-3xl bg-card border border-border/70 p-4 shadow-sm flex items-center justify-between gap-3">
              <div className="size-20 shrink-0 flex items-center justify-center">
                <StudyiconRenderer
                  modelId={(fl as any).studyicon_model || (fl as any).avatar_config?.model || readCachedStudyiconModel(effectiveUser?.id) || "mochi_cat"}
                  pose="studying"
                  todaySeconds={stats.data?.today ?? 0}
                  size="avatar"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-brand" />
                  <span className="font-display text-xs font-black uppercase tracking-wider text-foreground">
                    Spark Avatar
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground font-semibold mt-0.5 truncate">
                  Shown in Circle Study Hall & Desks
                </p>
                <button
                  type="button"
                  onClick={() => setAvatarModalOpen(true)}
                  className="mt-2 inline-flex items-center gap-1 rounded-xl bg-brand/10 hover:bg-brand/20 text-brand px-3 py-1 text-xs font-bold transition active:scale-95"
                >
                  ✨ Choose Model
                </button>
              </div>
            </div>
          )}

          {/* Right: Spark Orbs & Bazaar */}
          {orbsEnabled && (
            <div className="relative overflow-hidden rounded-3xl bg-card border border-border/70 p-4 shadow-sm flex items-center justify-between gap-3">
              <div className="size-16 grid place-items-center rounded-2xl bg-purple-500/10 text-purple-500 shrink-0">
                <span className="text-3xl">🔮</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xs font-black uppercase tracking-wider text-purple-500">
                    Spark Orbs Vault
                  </span>
                  {isPremium && (
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-500 border border-amber-400/30">
                      2x
                    </span>
                  )}
                </div>
                <p className="font-display text-lg font-black text-foreground mt-0.5">
                  {isOwner ? "999,999" : orbBalance.toLocaleString()}{" "}
                  <span className="text-xs font-bold text-muted-foreground">
                    {isOwner ? "Orbs (👑 Owner)" : "Orbs"}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setBazaarModalOpen(true)}
                  className="mt-1 inline-flex items-center gap-1 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-500 px-3 py-1 text-xs font-bold transition active:scale-95"
                >
                  🛒 Open Bazaar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* The 3 Iconic Action Buttons (Refined, Tactile & Aesthetic) */}
      <div data-tour="you-stats-trio" className="grid grid-cols-3 gap-3 md:gap-4" role="group" aria-label="Profile sections">
        <ProfileAction
          dataTour="you-card-sparks"
          icon={<Sparkles className="size-5" />}
          label="Sparks"
          value={`${sparks.toLocaleString()} ✦`}
          active={panel === "sparks"}
          onClick={() => setPanel(panel === "sparks" ? null : "sparks")}
        />
        <ProfileAction
          dataTour="you-card-streak"
          icon={<Flame className="size-5" />}
          label="Streak"
          value={`${streak} days`}
          active={panel === "streak"}
          onClick={() => setPanel(panel === "streak" ? null : "streak")}
        />
        <ProfileAction
          dataTour="you-card-badges"
          icon={<Award className="size-5" />}
          label="Level & Badges"
          value={`Rank ${lvl.index + 1} · ${lvl.current.name}`}
          active={panel === "badges"}
          onClick={() => setPanel(panel === "badges" ? null : "badges")}
        />
      </div>

      {/* Panel 1: Sparks & Study Target */}
      {panel === "sparks" && (
        <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-cream shadow-xl ring-1 ring-brand/30 animate-in fade-in duration-200">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-accent/25 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Your sparks</h2>
            <span className="text-xs text-cream/60">10 sparks per hour</span>
          </div>

          <div className="relative mt-3 flex gap-1 rounded-full bg-cream/10 p-1" role="group" aria-label="Statistics period">
            {(["daily", "weekly"] as const).map((p) => (
              <button
                key={p}
                aria-pressed={period === p}
                className={`flex-1 rounded-full py-1.5 text-xs font-extrabold transition ${
                  period === p ? "bg-brand text-brand-foreground shadow-xs" : "text-cream/70 hover:text-white"
                }`}
                onClick={() => setPeriod(p)}
              >
                {p === "daily" ? "Today" : "This week"}
              </button>
            ))}
          </div>

          <div className="relative mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <SparkRing value={periodSparks} target={target} emoji="✦" />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-cream/50">
                Study Target
              </p>
              <p className="font-display text-2xl font-bold text-white mt-0.5">
                {period === "daily" ? "Today's Target" : "Weekly Target"}
              </p>
              <p className="mt-1 text-sm text-cream/70">
                {formatDuration(periodSeconds)} studied · {Math.max(0, target - periodSparks)} sparks to goal ({targetHours}h)
              </p>
              <p className="mt-2 text-xs text-cream/60">
                Target: {targetHours}h ({target} sparks){" "}
                <button
                  className="font-bold text-brand underline underline-offset-2 ml-1"
                  onClick={() => setTool(tool === "goal" ? null : "goal")}
                >
                  {tool === "goal" ? "Close editor" : "Edit goal"}
                </button>
              </p>
            </div>
          </div>

          {tool === "goal" && (
            <div className="relative mt-3 rounded-2xl bg-card p-3.5 text-foreground shadow-md border border-border">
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

          <div className="mt-5 border-t border-cream/15 pt-4">
            <h2 className="font-display text-base font-bold">Last seven days</h2>
            <div className="mt-4 flex h-24 items-end justify-between gap-1.5">
              {(stats.data?.days ?? []).map((d, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <div
                    className="w-full rounded-full bg-brand transition-all duration-300"
                    style={{ height: `${Math.max(4, (d.seconds / max) * 100)}%` }}
                  />
                  <span className="text-[9px] font-bold text-cream/60">{d.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-cream/60">
              All time · {formatDuration(stats.data?.total ?? 0)} · {sparks.toLocaleString()} sparks ·{" "}
              {stats.data?.sessions ?? 0} sessions
            </p>
            {sparkMilestone && (
              <div className="mt-4">
                <Achievement
                  achievementKey={`sparks:${sparkMilestone}`}
                  kind="sparks"
                  value={sparkMilestone}
                  label={`${sparkMilestone} lifetime sparks`}
                  name={displayName}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Panel 2: Streak Vault */}
      {panel === "streak" && (
        <div className="animate-in fade-in duration-200">
          <StreakVault displayName={displayName} onOpenBazaar={() => setBazaarModalOpen(true)} />
        </div>
      )}

      {/* Panel 3: Level & Badges */}
      {panel === "badges" && (
        <section className="rounded-3xl bg-card p-4 sm:p-5 shadow-sm ring-1 ring-border/60 animate-in fade-in duration-200">
          <GamificationPanel name={displayName} periodSparks={periodSparks} />
        </section>
      )}

      {/* Tasteful, Minimalist SparkX Pro Card */}
      {isPremium ? (
        <div className="flex items-center justify-between rounded-2xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-xs font-semibold text-foreground">
          <div className="flex items-center gap-3">
            <Crown className="size-4 text-amber-500" />
            <div>
              <span className="font-bold text-amber-600 dark:text-amber-400">SparkX Pro Active</span>
              <span className="text-muted-foreground ml-2 hidden sm:inline">• All features unlocked</span>
            </div>
          </div>
          <Link to="/premium" className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline">
            Manage →
          </Link>
        </div>
      ) : (
        <Link
          to="/premium"
          className="group flex items-center justify-between rounded-2xl bg-card border border-border/70 px-4 py-3.5 transition hover:border-brand/50 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-8 place-items-center rounded-xl bg-brand/10 text-brand">
              <Crown className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">SparkX Pro Pass</span>
                <span className="rounded-full bg-brand/15 px-2 py-0.2 text-[10px] font-extrabold text-brand">
                  ₹{earlyBirdPrice} Early Bird
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Unlimited AI tutor, soundscapes & exclusive badges</p>
            </div>
          </div>
          <span className="text-xs font-bold text-brand group-hover:translate-x-0.5 transition flex items-center gap-0.5">
            View <ChevronRight className="size-3.5" />
          </span>
        </Link>
      )}

      {/* Spark AI Doubt Solver / History */}
      <SparkAIRestore />

      {/* Refer & Earn (Beta — auto-hidden when paused by Owner) */}
      <ReferAndEarnCard userId={effectiveUser.id} />

      {/* Owner Access (Admin Only) */}
      {isOwnerUser && (
        <Link
          to="/owner"
          className="flex items-center justify-between rounded-2xl bg-ink p-4 text-cream shadow-sm hover:ring-1 hover:ring-amber-500/40 transition"
        >
          <span className="font-display text-sm font-bold">👑 Owner dashboard</span>
          <span className="text-xs opacity-75">Pricing · Students · Spark AI →</span>
        </Link>
      )}

      <SendNotification />

      {avatarEnabled && (
        <StudyiconPickerModal
          open={avatarModalOpen}
          onOpenChange={setAvatarModalOpen}
          userId={effectiveUser.id}
          isPro={Boolean(isPremium)}
          currentModelId={(fl as any).studyicon_model}
        />
      )}
      {orbsEnabled && (
        <SparkBazaarModal
          open={bazaarModalOpen}
          onOpenChange={setBazaarModalOpen}
          userId={effectiveUser.id}
          isPro={Boolean(isPremium)}
        />
      )}
    </AppShell>
  );
}

function ProfileAction({
  dataTour,
  icon,
  label,
  value,
  active,
  onClick,
}: {
  dataTour?: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      data-tour={dataTour}
      variant={active ? "default" : "outline"}
      aria-pressed={active}
      onClick={onClick}
      className={`h-auto min-w-0 flex-col gap-1.5 rounded-2xl px-2 py-3.5 shadow-xs transition-all ${
        active ? "bg-brand text-brand-foreground ring-2 ring-brand/30 shadow-md" : "hover:bg-accent/60"
      }`}
    >
      {icon}
      <span className="text-xs font-extrabold">{label}</span>
      <span
        className={`max-w-full truncate text-[11px] font-bold ${
          active ? "text-brand-foreground/85" : "text-muted-foreground"
        }`}
      >
        {value}
      </span>
    </Button>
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

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const dn = Math.min(24, Math.max(0.5, Number(d) || 0));
        const wn = Math.min(168, Math.max(1, Number(w) || 0));
        onSave(dn, wn);
      }}
    >
      <label className="flex-1 text-xs font-bold">
        Daily hours
        <input
          type="number"
          step="0.5"
          min="0.5"
          max="24"
          value={d}
          onChange={(e) => setD(e.target.value)}
          className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-bold"
        />
      </label>
      <label className="flex-1 text-xs font-bold">
        Weekly hours
        <input
          type="number"
          step="1"
          min="1"
          max="168"
          value={w}
          onChange={(e) => setW(e.target.value)}
          className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-bold"
        />
      </label>
      <Button type="submit" className="rounded-xl bg-brand text-brand-foreground font-bold px-4">
        Save
      </Button>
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
