import { StreakVault } from "@/components/StreakVault";
import { AmbientSettings } from "@/components/AmbientSettings";
import { shareCard } from "@/lib/share-card";
import { SplashMessage } from "@/components/SplashMessage";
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
import { Award, Flame, Settings, Sparkles } from "lucide-react";
import { GamificationPanel } from "@/components/GamificationPanel";
import { useUserLevel } from "@/lib/gamification";
import { SparkAIRestore } from "@/components/SparkAI";
import { FocusLayoutSettings } from "@/components/FocusLayoutSettings";
import { StudyInsights } from "@/components/StudyInsights";
import { uploadAvatar } from "@/lib/media";
import { Block, BlockGroup } from "@/lib/studio";
import { CustomFields } from "@/components/CustomFields";
import { PrivacySettings } from "@/components/PrivacySettings";

export const Route = createFileRoute("/_authenticated/you")({
  validateSearch: (search: Record<string, unknown>): { settings?: boolean } => (search["settings"] === true || search["settings"] === "true" ? { settings: true } : {}),
  head: () => ({
    meta: [
      { title: "Your profile, sparks & streak — Study Spark" },
      {
        name: "description",
        content: "Your sparks, study streak, level, weekly hours and profile settings.",
      },
      { property: "og:title", content: "Your profile, sparks & streak — Study Spark" },
      { property: "og:description", content: "Your sparks, study streak, level and weekly hours." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: YouPage,
});

const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

async function resizeImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
    img.src = url;
  });
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image editor unavailable");
  const s = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
  URL.revokeObjectURL(url);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function YouPage() {
  const isOwnerUser = useIsAdmin();
  const search = Route.useSearch();
  const { user } = useUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { dark, toggle } = useTheme();
  const [tool, setTool] = useState<null | "photo" | "name" | "email" | "password" | "goal">(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [period, setPeriod] = useState<"daily" | "weekly">("daily");
  const [panel, setPanel] = useState<null | "sparks" | "streak" | "badges">(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (search.settings) { navigate({ to: "/settings", replace: true }); } }, [search.settings, navigate]);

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

  useEffect(() => {
    if (profile.data?.display_name) setName(profile.data.display_name);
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
  const manualSparks = typeof fl["manual_sparks"] === "number" ? fl["manual_sparks"] : null;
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
  const manualStreak = typeof fl["manual_streak"] === "number" && fl["manual_streak"] > 0 ? fl["manual_streak"] : null;
  const computedStreak = myStats.data?.current ?? stats.data?.streak ?? 0;
  const streak = manualStreak !== null ? Math.max(manualStreak, computedStreak) : computedStreak;
  const bestStreak = Math.max(myStats.data?.best ?? 0, streak);
  const saverReady = !!myStats.data?.saverReady;
  const savedDays = myStats.data?.savedDays ?? 0;
  const [streakInfo, setStreakInfo] = useState(false);
  const reached = streakMilestones.filter((n) => streak >= n).at(-1);
  const nextStreak = streakMilestones.find((n) => n > streak);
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
      setTool(null);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["public-profiles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  const updateAuth = useMutation({
    mutationFn: async (patch: { email?: string; password?: string; current_password?: string }) => {
      const { error } = await supabase.auth.updateUser(patch);
      if (error) throw error;
      return patch;
    },
    onSuccess: (patch) => {
      toast.success(
        patch.email
          ? "Email change requested — check both inboxes if asked to confirm"
          : "Password changed",
      );
      setEmail("");
      setPassword("");
      setTool(null);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
  });

  async function onPick(file: File | undefined) {
    if (!file || !user) return;
    try {
      const path = await uploadAvatar(file,user.id);
      saveProfile.mutate({ avatar_url: path });
    } catch {
      toast.error("Could not read that image");
    }
  }

  const [bye, setBye] = useState(false);
  async function signOut() {
    setBye(true);
    await new Promise((r) => setTimeout(r, 1800));
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const max = Math.max(1, ...(stats.data?.days.map((d) => d.seconds) ?? [1]));
  const displayName = profile.data?.display_name ?? "Student";

  return (
    <AppShell>
      {bye && <SplashMessage text={`See you soon${displayName ? `, ${displayName.split(" ")[0]}` : ""}`} />}
      {/* Hero */}
      <BlockGroup>
      <Block id="you.profile" page="you">
      <div className="relative overflow-hidden rounded-[28px] bg-ink p-5 text-cream">
        <div className="absolute -right-10 -top-10 size-36 rounded-full bg-brand/30" />
        {/* Sleek App Settings Icon */}
        <Link
          to="/settings"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/10 text-cream/80 hover:bg-white/25 hover:text-white transition active:scale-90 backdrop-blur-md shadow-sm border border-white/10 z-10"
          title="Settings & Preferences"
          aria-label="Settings"
        >
          <Settings className="size-4" />
        </Link>
        <div className="relative flex items-center gap-4">
          <Bubble
            label={initials(displayName)}
            color={profile.data?.color ?? "brand"}
            size="lg"
            src={profile.data?.avatar_url}
          />
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold">{displayName}</h1>
            <p className="truncate text-[11px] font-semibold text-cream/55">{user?.email}</p>
            <p className="mt-1 inline-block rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
              {lvl.current.name}
            </p>
          </div>
        </div>
        <p className="relative mt-4 text-xs font-bold text-cream/65">
          {rank > 0 ? `Global rank #${rank}` : "Complete a session to join the leaderboard"}
        </p>
      </div>
      </Block>
      </BlockGroup>

      <div className="grid grid-cols-3 gap-3 md:gap-6" role="group" aria-label="Profile sections">
        <ProfileAction
          icon={<Sparkles className="size-6" />}
          label="Sparks"
          value={`${sparks.toLocaleString()} ✦`}
          active={panel === "sparks"}
          onClick={() => setPanel(panel === "sparks" ? null : "sparks")}
        />
        <ProfileAction
          icon={<Flame className="size-6" />}
          label="Streak"
          value={`${streak} days`}
          active={panel === "streak"}
          onClick={() => setPanel(panel === "streak" ? null : "streak")}
        />
        <ProfileAction
          icon={<Award className="size-6" />}
          label="Badges"
          value={`Level ${lvl.index + 1}`}
          active={panel === "badges"}
          onClick={() => setPanel(panel === "badges" ? null : "badges")}
        />
      </div>

      {panel === "sparks" && (
        <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-cream shadow-xl ring-1 ring-brand/30">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <h2 className="font-display text-xl">Your sparks</h2>
            <span className="text-xs text-cream/60">10 sparks per hour</span>
          </div>
          <div className="relative mt-3 flex gap-1 rounded-full bg-cream/10 p-1" role="group" aria-label="Statistics period">
            {(["daily", "weekly"] as const).map((p) => (
              <button
                key={p}
                aria-pressed={period === p}
                className={`flex-1 rounded-full py-1.5 text-xs font-extrabold transition ${period === p ? "bg-brand text-brand-foreground" : "text-cream/70"}`}
                onClick={() => setPeriod(p)}
              >
                {p === "daily" ? "Today" : "This week"}
              </button>
            ))}
          </div>
          <div className="relative mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <SparkRing value={periodSparks} target={target} emoji={levelEmoji[lvl.current.name] ?? "🌰"} />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-cream/50">Rank {lvl.index + 1} of {levels.length}</p>
              <p className="font-display text-2xl font-bold">{lvl.current.name}</p>
              <p className="mt-1 text-sm text-cream/70">
                {lvl.next ? `${lvl.next.min - sparks} sparks to ${lvl.next.name}` : "Celestial reached 🌌"}
              </p>
              <p className="mt-2 text-xs text-cream/60">
                {formatDuration(periodSeconds)} studied · {Math.max(0, target - periodSparks)} to target ({targetHours}h){" "}
                <button className="font-bold text-brand underline" onClick={() => setTool(tool === "goal" ? null : "goal")}>
                  Edit goal
                </button>
              </p>
            </div>
          </div>
          {tool === "goal" && (
            <div className="relative mt-3 rounded-2xl bg-card p-3 text-foreground">
              <GoalEditor
                daily={dailyHours}
                weekly={weeklyHours}
                onSave={(d, w) =>
                  !saveProfile.isPending &&
                  saveProfile.mutate({ daily_target_hours: d, weekly_target_hours: w })
                }
              />
            </div>
          )}
          <div className="relative mt-5 grid grid-cols-7 gap-1">
            {levels.map((l) => (
              <div
                key={l.name}
                title={`${l.name} · ${l.min} sparks`}
                className={`rounded-xl p-1 text-center transition ${periodSparks >= l.min ? "bg-brand/25 ring-1 ring-brand" : "opacity-35"}`}
              >
                <p className="text-lg leading-none">{levelEmoji[l.name]}</p>
                <p className="mt-1 text-[8px] font-bold leading-tight">{l.name}</p>
              </div>
            ))}
          </div>
          {periodSparks >= 100 && (
            <div className="mt-4">
              <Achievement
                achievementKey={`level:${lvl.current.name}`}
                kind="level"
                value={Math.min(6, Math.floor(periodSparks / 100))}
                label={`${lvl.current.name} · ${sparks} sparks`}
                name={displayName}
              />
            </div>
          )}
          <div className="mt-5 border-t border-cream/15 pt-4">
            <h2 className="font-display text-base">Last seven days</h2>
            <div className="mt-4 flex h-24 items-end justify-between gap-1.5">
              {(stats.data?.days ?? []).map((d, i) => (
                <div
                  key={i}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <div
                    className="w-full rounded-full bg-brand"
                    style={{ height: `${Math.max(4, (d.seconds / max) * 100)}%` }}
                  />
                  <span className="text-[9px] font-bold text-cream/60">{d.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-cream/60">
              All time · {formatDuration(stats.data?.total ?? 0)} · {sparks} sparks ·{" "}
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
      {panel === "streak" && (
        <StreakVault displayName={displayName} />
      )}

      {panel === "badges" && (
        <section className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <GamificationPanel name={displayName} />
        </section>
      )}

      <SparkAIRestore />

      {isOwnerUser && (
        <Link
          to="/owner"
          className="flex items-center justify-between rounded-3xl bg-ink p-4 text-cream shadow-sm"
        >
          <span className="font-display">👑 Owner dashboard</span>
          <span className="text-sm opacity-80">Students · Circles · Spark AI →</span>
        </Link>
      )}

      {/* Edit profile */}

      <button
        onClick={signOut}
        className="w-full rounded-2xl bg-card py-3.5 text-sm font-extrabold text-ink/60 transition active:scale-95"
      >
        Sign out
      </button>
      <SendNotification />
    </AppShell>
  );
}

function ProfileAction({
  icon,
  label,
  value,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant={active ? "default" : "outline"}
      aria-pressed={active}
      onClick={onClick}
      className="h-auto min-w-0 flex-col gap-1.5 rounded-full px-2 py-4 shadow-sm"
    >
      {icon}
      <span className="text-xs font-extrabold">{label}</span>
      <span
        className={`max-w-full truncate text-[10px] font-semibold ${active ? "text-primary-foreground/75" : "text-muted-foreground"}`}
      >
        {value}
      </span>
    </Button>
  );
}

function Row(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  onSave: () => void;
}) {
  return (
    <div className="mt-3 flex gap-2">
      <input
        type={props.type ?? "text"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        className="min-w-0 flex-1 rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35"
      />
      <button
        onClick={props.onSave}
        className="rounded-2xl bg-brand px-4 py-3 text-sm font-extrabold text-brand-foreground transition active:scale-95"
      >
        Save
      </button>
    </div>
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
      className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl bg-card p-3"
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
          className="mt-1 w-full rounded-xl bg-cream px-3 py-2 text-sm"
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
          className="mt-1 w-full rounded-xl bg-cream px-3 py-2 text-sm"
        />
      </label>
      <Button type="submit">Save</Button>
    </form>
  );
}


function SparkRing({ value, target, emoji }: { value: number; target: number; emoji: string }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / target);
  return (
    <div className="relative grid size-36 shrink-0 place-items-center" role="progressbar" aria-valuenow={Math.min(value, target)} aria-valuemin={0} aria-valuemax={target} aria-label="Spark target">
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90 drop-shadow-[0_0_12px_var(--brand)]">
        <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="10" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--brand)" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-all duration-700" />
      </svg>
      <div className="text-center">
        <p className="text-2xl leading-none">{emoji}</p>
        <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-[10px] text-cream/60">/ {target} ✦</p>
      </div>
    </div>
  );
}
