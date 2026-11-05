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
  const [panel, setPanel] = useState<null | "sparks" | "streak" | "badges" | "edit">(search.settings ? "edit" : null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (search.settings) setPanel("edit"); }, [search.settings]);

  const profile = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, color, avatar_url, daily_target_hours, weekly_target_hours")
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

  const sparks = sparksFromSeconds(stats.data?.total ?? 0);
  const periodSeconds = period === "daily" ? (stats.data?.today ?? 0) : (stats.data?.week ?? 0);
  const periodSparks = sparksFromSeconds(periodSeconds);
  const dailyHours = Number(profile.data?.daily_target_hours ?? 10);
  const weeklyHours = Number(profile.data?.weekly_target_hours ?? 60);
  const targetHours = period === "daily" ? dailyHours : weeklyHours;
  const target = Math.max(1, Math.round(targetHours * 10));
  const lvl = levelFor(sparks);
  const myStats = useMyStats(user?.id);
  const streak = myStats.data?.current ?? stats.data?.streak ?? 0;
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-6" role="group" aria-label="Profile sections">
        <ProfileAction
          icon={<Sparkles className="size-6" />}
          label="Sparks"
          value={`${periodSparks} ✦`}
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
          value="& level"
          active={panel === "badges"}
          onClick={() => setPanel(panel === "badges" ? null : "badges")}
        />
        <ProfileAction
          icon={<Settings className="size-6" />}
          label="Settings"
          value="Make it yours"
          active={panel === "edit"}
          onClick={() => setPanel(panel === "edit" ? null : "edit")}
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
        <section className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border/60">
          <div className="relative bg-gradient-to-br from-accent/40 via-accent/15 to-transparent p-5">
            <button type="button" aria-label="How streaks work" onClick={() => setStreakInfo((v) => !v)} className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-card/80 text-sm font-bold ring-1 ring-border">i</button>
            <div className="flex items-center gap-4">
              <div className="grid size-20 place-items-center rounded-full bg-card text-4xl shadow-sm ring-4 ring-accent/50">🔥</div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Current streak</p>
                <h2 className="font-display text-4xl leading-none">{streak}<span className="ml-1 text-base text-muted-foreground">days</span></h2>
                <p className="mt-1 text-xs text-muted-foreground">Best: {bestStreak} days</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className={`rounded-2xl p-3 ring-1 ${saverReady ? "bg-primary/10 ring-primary/40" : "bg-card/70 ring-border"}`}>
                <p className="text-lg">🛡️</p>
                <p className="text-xs font-bold">{saverReady ? "Streak saver ready" : "Streak saver"}</p>
                <p className="text-[11px] text-muted-foreground">{saverReady ? "1 missed day is covered" : `Unlocks at a 5-day run`}</p>
              </div>
              <div className="rounded-2xl bg-card/70 p-3 ring-1 ring-border">
                <p className="text-lg">💤</p>
                <p className="text-xs font-bold">{savedDays} day break{savedDays === 1 ? "" : "s"}</p>
                <p className="text-[11px] text-muted-foreground">Days saved by the saver</p>
              </div>
            </div>
          </div>
          {streakInfo && (
            <div className="border-t border-border bg-muted/40 p-4 text-sm">
              <p className="font-bold">🛡️ How the streak saver works</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>Study at least one session a day to grow your streak.</li>
                <li>Once you reach a 5-day streak, the streak saver turns on automatically.</li>
                <li>If you miss a single day, your streak won't break — that day is marked as a day break instead.</li>
                <li>After it's used, study 5 more days in a row to earn it again.</li>
                <li>Missing 2 days in a row still resets the streak.</li>
              </ul>
            </div>
          )}
          <div className="p-4">
          <Button size="sm" variant="secondary" className="mb-3" onClick={() => void shareCard({ title: "My week on Study Spark", big: formatDuration(stats.data?.week ?? 0), lines: [`${(stats.data?.days ?? []).filter(d => d.seconds > 0).length} study days`, `${streak} day streak`] }).catch(() => toast.error("Could not share your week"))}>Share</Button>
          <p className="text-sm text-muted-foreground">
            {nextStreak ? `${nextStreak - streak} days until your ${nextStreak}-day milestone.` : "A lasting habit is its own reward."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {streakMilestones.map((n) => (
              <span key={n} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${streak >= n ? "border-primary bg-accent/30" : "border-border text-muted-foreground"}`}>🔥 {n}</span>
            ))}
          </div>
          {reached && (
            <div className="mt-4">
              <Achievement
                achievementKey={`streak:${reached}`}
                kind="streak"
                value={reached}
                label={`${reached}-day streak`}
                name={displayName}
              />
            </div>
          )}
          </div>
        </section>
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
      {panel === "edit" && (
        <section className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <h2 className="font-display text-xl">Settings</h2>
          <h3 className="mt-4 font-display text-base">Edit profile</h3>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(
              [
                ["photo", "📷 Picture"],
                ["name", "✏️ Rename"],
                ["email", "✉️ Email"],
                ["password", "🔒 Password"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTool(tool === k ? null : k)}
                className={`rounded-2xl py-3 text-sm font-extrabold transition active:scale-95 ${
                  tool === k ? "bg-brand text-brand-foreground" : "bg-cream"
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {tool === "photo" && (
            <div className="mt-3 flex gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPick(e.target.files?.[0])}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="flex-1 rounded-2xl bg-brand py-3 text-sm font-extrabold text-brand-foreground"
              >
                {saveProfile.isPending ? "Saving…" : "Choose photo"}
              </button>
              {profile.data?.avatar_url && (
                <button
                  onClick={() => !saveProfile.isPending && saveProfile.mutate({ avatar_url: null })}
                  className="rounded-2xl bg-cream px-4 py-3 text-sm font-extrabold"
                >
                  Remove
                </button>
              )}
            </div>
          )}
          {tool === "name" && (
            <Row
              value={name}
              onChange={setName}
              placeholder="Display name"
              onSave={() =>
                !saveProfile.isPending &&
                saveProfile.mutate({ display_name: name.trim() || "Student" })
              }
            />
          )}
          {tool === "email" && (
            <Row
              value={email}
              onChange={setEmail}
              placeholder="New email"
              type="email"
              onSave={() =>
                email.trim() && !updateAuth.isPending && updateAuth.mutate({ email: email.trim() })
              }
            />
          )}
          {tool === "password" && (
            <>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                aria-label="Current password"
                className="mt-3 w-full rounded-2xl bg-cream px-4 py-3 text-sm"
              />
              <Row
                value={password}
                onChange={setPassword}
                placeholder="New password (8+ chars)"
                type="password"
                onSave={() =>
                  password.length < 8 || !currentPassword
                    ? toast.error(
                        "Enter your current password and a new password of at least 8 characters",
                      )
                    : !updateAuth.isPending &&
                      updateAuth.mutate({ password, current_password: currentPassword })
                }
              />
            </>
          )}
          {user && <FocusLayoutSettings userId={user.id} />}
          <CustomFields />
          {user && <PrivacySettings userId={user.id} />}
          <AmbientSettings />
      <section className="flex items-center justify-between rounded-3xl bg-card p-4">
        <div>
          <h2 className="font-display text-base">Dark mode</h2>
          <p className="text-[12px] font-semibold text-ink/50">Easier on the eyes at night</p>
        </div>
        <button
          onClick={toggle}
          className={`relative h-7 w-12 rounded-full transition ${dark ? "bg-brand" : "bg-cream"}`}
          aria-label="Toggle dark mode"
        >
          <span
            className={`absolute top-1 size-5 rounded-full bg-card shadow transition-all ${dark ? "left-6" : "left-1"}`}
          />
        </button>
      </section>

          <details className="mt-4 border-t border-border pt-4"><summary className="cursor-pointer font-display text-lg">Study insights</summary>{user && <div className="mt-4"><StudyInsights userId={user.id} subjects={["Physics", "Chemistry", "Maths", "Biology"]} /></div>}</details>
        </section>
      )}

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
