import { useState, useRef, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { useUser, initials } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import {
  useConfig,
  useDesktopNavMode,
  useMobileNavMode,
  useStreakUiVersion,
} from "@/lib/app-config";
import { useTimerTheme, type TimerThemeId } from "@/lib/timer-themes";
import {
  APP_ACCENTS,
  applyAppAccentColor,
  applyUiPreset,
  getStoredAppAccent,
  getStoredUiPreset,
  setUserDesktopNavMode,
  setUserMobileNavMode,
  setUserStreakUiVersion,
  setUserTimerTheme,
  type AppAccentId,
} from "@/lib/ui-preferences";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Bubble } from "@/components/AppShell";
import { uploadAvatar } from "@/lib/media";
import { AmbientSettings } from "@/components/AmbientSettings";
import { FocusLayoutSettings } from "@/components/FocusLayoutSettings";
import { PrivacySettings } from "@/components/PrivacySettings";
import { CustomFields } from "@/components/CustomFields";
import { startMimoWalkthrough } from "@/components/AppWalkthrough";
import {
  ArrowLeft,
  User,
  Clock,
  Bell,
  Palette,
  Shield,
  LogOut,
  Camera,
  Check,
  Volume2,
  Lock,
  Mail,
  Sparkles,
  Compass,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Settings & Preferences — Study SparkX" },
      { name: "description", content: "Customize your profile, timer, notifications, and privacy." },
    ],
  }),
  component: SettingsPage,
});

type SettingsTab = "account" | "timer" | "notifications" | "appearance" | "privacy";

export function SettingsPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useTheme();
  const { timer: timerConfig } = useConfig();
  const desktopNavMode = useDesktopNavMode();
  const mobileNavMode = useMobileNavMode();
  const streakUiVersion = useStreakUiVersion();
  const { activeThemeId, allThemes } = useTimerTheme();
  const activePreset = getStoredUiPreset();
  const [appAccent, setAppAccent] = useState<AppAccentId>(() => getStoredAppAccent());

  const [tab, setTab] = useState<SettingsTab>("account");

  // Profile data
  const profile = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, color, avatar_url, daily_target_hours, weekly_target_hours, hide_from_focus_room, is_private, focus_layout")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [name, setName] = useState("");
  const [dmHandle, setDmHandle] = useState("");
  const [savingHandle, setSavingHandle] = useState(false);
  const [dailyHours, setDailyHours] = useState(10);
  const [weeklyHours, setWeeklyHours] = useState(60);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Notification preferences in localStorage
  const [mentionPopups, setMentionPopups] = useState(() => {
    return localStorage.getItem("study_spark_mention_popups") !== "false";
  });
  const [mentionChime, setMentionChime] = useState(() => {
    return localStorage.getItem("study_spark_mention_chime") !== "false";
  });

  useEffect(() => {
    if (profile.data) {
      setName(profile.data.display_name ?? "");
      setDailyHours(profile.data.daily_target_hours ?? 10);
      setWeeklyHours(profile.data.weekly_target_hours ?? 60);
      const fl = (profile.data as { focus_layout?: Record<string, unknown> | null }).focus_layout;
      if (typeof fl?.dm_handle === "string") setDmHandle(fl.dm_handle);
    }
  }, [profile.data]);

  // Save profile updates
  const saveProfile = useMutation({
    mutationFn: async (patch: {
      display_name?: string;
      avatar_url?: string | null;
      daily_target_hours?: number;
      weekly_target_hours?: number;
      hide_from_focus_room?: boolean;
      is_private?: boolean;
    }) => {
      if (!user) return;
      await supabase.rpc("ensure_profile");
      const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Settings saved successfully!");
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["public-profiles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  // Auth credentials update
  const updateAuth = useMutation({
    mutationFn: async (patch: { email?: string; password?: string }) => {
      const { error } = await supabase.auth.updateUser(patch);
      if (error) throw error;
      return patch;
    },
    onSuccess: (patch) => {
      toast.success(
        patch.email
          ? "Confirmation email sent. Check your inbox to verify."
          : "Password updated successfully!",
      );
      setNewEmail("");
      setNewPassword("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  async function handleAvatarPick(file: File | undefined) {
    if (!file || !user) return;
    try {
      const path = await uploadAvatar(file, user.id);
      saveProfile.mutate({ avatar_url: path });
    } catch {
      toast.error("Could not upload that photo.");
    }
  }

  function toggleMentionPopups(val: boolean) {
    setMentionPopups(val);
    localStorage.setItem("study_spark_mention_popups", val ? "true" : "false");
    toast.success(val ? "Mention popups enabled." : "Mention popups disabled.");
  }

  function toggleMentionChime(val: boolean) {
    setMentionChime(val);
    localStorage.setItem("study_spark_mention_chime", val ? "true" : "false");
    toast.success(val ? "Mention audio chime enabled." : "Mention audio chime disabled.");
  }

  async function handleSignOut() {
    if (!confirm("Are you sure you want to sign out?")) return;
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const displayName = profile.data?.display_name ?? "Student";

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 w-full min-w-0 overflow-x-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button asChild variant="ghost" size="icon" className="rounded-full shrink-0">
              <Link to="/you" title="Back to profile">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-black text-ink truncate">Settings & Preferences</h1>
              <p className="text-xs text-ink/55 font-semibold truncate">
                Manage your account, timer, notifications, audio, and privacy.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            className="rounded-2xl text-xs font-bold text-destructive hover:bg-destructive/10 border-destructive/20 shrink-0"
          >
            <LogOut className="size-3.5 mr-1.5" /> <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>

        {/* Category Navigation Pills */}
        <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none touch-pan-x">
          {[
            { id: "account", label: "Account & Goals", icon: User },
            { id: "timer", label: "Focus Timer", icon: Clock },
            { id: "notifications", label: "Mentions & Alerts", icon: Bell },
            { id: "appearance", label: "Appearance & Audio", icon: Palette },
            { id: "privacy", label: "Privacy", icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as SettingsTab)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition-all ${
                  active
                    ? "bg-brand text-white shadow-sm"
                    : "bg-card text-ink/70 hover:bg-ink/5"
                }`}
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ─────────────────────────────────────────────────────────────
            TAB 1: ACCOUNT & STUDY GOALS
        ───────────────────────────────────────────────────────────── */}
        {tab === "account" && (
          <div className="space-y-4">
            {/* Avatar & Display Name */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-5">
              <p className="font-display font-black text-ink text-base">👤 Profile Details</p>

              <div className="flex items-center gap-4">
                <div className="relative group">
                  <Bubble
                    label={displayName}
                    color={profile.data?.color ?? "brand"}
                    size="lg"
                    src={profile.data?.avatar_url}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute inset-0 grid place-items-center rounded-full bg-ink/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Change profile picture"
                  >
                    <Camera className="size-5" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleAvatarPick(e.target.files?.[0])}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <label className="text-xs font-bold text-ink/60 block">Display Name</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                      className="flex-1 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2.5 text-sm font-bold text-ink outline-none focus:border-brand"
                    />
                    <Button
                      size="sm"
                      onClick={() => saveProfile.mutate({ display_name: name.trim() })}
                      disabled={saveProfile.isPending || !name.trim() || name === profile.data?.display_name}
                      className="rounded-2xl px-4 text-xs font-bold"
                    >
                      Save
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-ink/40">
                    Shown on leaderboards, circle chats, and community posts.
                  </p>

                  <label className="mt-4 text-xs font-bold text-ink/60 block">Private DM @Username Tag</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={dmHandle}
                      onChange={(e) => setDmHandle(e.target.value)}
                      placeholder="@your_tag"
                      maxLength={22}
                      className="flex-1 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2 text-sm font-bold text-ink outline-none focus:border-brand"
                    />
                    <Button
                      size="sm"
                      disabled={savingHandle || !dmHandle.trim()}
                      onClick={async () => {
                        setSavingHandle(true);
                        try {
                          const { data: sess } = await supabase.auth.getSession();
                          const token = sess.session?.access_token;
                          const res = await fetch("/api/dm-handle", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            },
                            body: JSON.stringify({ handle: dmHandle.trim() }),
                          });
                          const json = (await res.json()) as { handle?: string; error?: string };
                          if (!res.ok || !json.handle) {
                            toast.error(json.error || "Could not save @username");
                          } else {
                            setDmHandle(json.handle);
                            if (user?.id) {
                              try {
                                window.localStorage.setItem(`sparkx_my_dm_handle_${user.id}`, json.handle);
                              } catch {}
                            }
                            toast.success(`DM tag saved as @${json.handle}`);
                          }
                        } catch {
                          toast.error("Could not save @username");
                        } finally {
                          setSavingHandle(false);
                        }
                      }}
                      className="rounded-2xl px-4 text-xs font-bold"
                    >
                      {savingHandle ? "..." : "Save"}
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-ink/40">
                    Only people who know your exact @username can start a private DM with you.
                  </p>
                </div>
              </div>
            </div>

            {/* Daily & Weekly Study Targets */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-4">
              <p className="font-display font-black text-ink text-base">🎯 Study Targets</p>
              <p className="text-xs text-ink/55">
                Set how many hours you plan to study. Sparks calculation and progress rings adapt to your targets.
              </p>

              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className="text-xs font-bold text-ink/70">Daily Goal (Hours/day)</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2.5 text-sm font-bold text-ink outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">Weekly Goal (Hours/week)</label>
                  <input
                    type="number"
                    min="5"
                    max="168"
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2.5 text-sm font-bold text-ink outline-none focus:border-brand"
                  />
                </div>
              </div>

              <Button
                onClick={() =>
                  saveProfile.mutate({
                    daily_target_hours: dailyHours,
                    weekly_target_hours: weeklyHours,
                  })
                }
                disabled={saveProfile.isPending}
                className="w-full rounded-2xl py-5 font-display font-black text-xs"
              >
                Update Study Targets
              </Button>
            </div>

            {/* Interactive App Walkthrough Replay */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/assets/mascot/mimo_welcome.jpg"
                  alt="Mimo App Tour"
                  className="size-12 rounded-2xl object-cover border border-brand/30 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display font-black text-ink text-base">🐾 Mimo App Walkthrough</p>
                  <p className="mt-0.5 text-xs text-ink/55">
                    Want a quick refresher on Focus Timer, Exam Hub, Circles & 2-Tap Help?
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => startMimoWalkthrough()}
                className="rounded-2xl font-bold text-xs gap-1.5 border-brand/40 text-brand hover:bg-brand/10 shrink-0"
              >
                <Compass className="size-3.5" /> Replay App Tour
              </Button>
            </div>

            {/* Email & Password */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-4">
              <p className="font-display font-black text-ink text-base">🔐 Account Credentials</p>
              <p className="text-xs text-ink/55">Current email: <strong>{user?.email}</strong></p>

              <div className="space-y-3 pt-2">
                <div>
                  <label className="text-xs font-bold text-ink/70">New Email Address</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="new-email@example.com"
                      className="flex-1 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2 text-xs font-bold outline-none focus:border-brand"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!newEmail.includes("@") || updateAuth.isPending}
                      onClick={() => updateAuth.mutate({ email: newEmail.trim() })}
                      className="rounded-2xl text-xs font-bold"
                    >
                      Update Email
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-ink/70">New Password</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="flex-1 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-2 text-xs font-bold outline-none focus:border-brand"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={newPassword.length < 6 || updateAuth.isPending}
                      onClick={() => updateAuth.mutate({ password: newPassword })}
                      className="rounded-2xl text-xs font-bold"
                    >
                      Change Password
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Profile Fields */}
            <CustomFields />
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 2: FOCUS TIMER & POMODORO PREFERENCES
        ───────────────────────────────────────────────────────────── */}
        {tab === "timer" && (
          <div className="space-y-4">
            <FocusLayoutSettings userId={user?.id || ""} />
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 3: MENTIONS & NOTIFICATIONS
        ───────────────────────────────────────────────────────────── */}
        {tab === "notifications" && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display font-black text-ink text-base">💬 In-App Mention Popups</p>
                  <p className="mt-1 text-xs text-ink/55 leading-relaxed">
                    Receive an immediate on-screen popup alert when someone tags you with <code>@YourName</code> in a circle chat or community discussion.
                  </p>
                </div>
                <Switch checked={mentionPopups} onCheckedChange={toggleMentionPopups} />
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-ink/5 pt-4">
                <div>
                  <p className="font-display font-black text-ink text-base">🔔 Mention Audio Chime</p>
                  <p className="mt-1 text-xs text-ink/55 leading-relaxed">
                    Play a gentle audio ping whenever you are tagged in chat or comments while on the app.
                  </p>
                </div>
                <Switch checked={mentionChime} onCheckedChange={toggleMentionChime} />
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 4: APPEARANCE & AUDIO
        ───────────────────────────────────────────────────────────── */}
        {tab === "appearance" && (
          <div className="space-y-4">
            {/* App Style Presets (Minimalist vs Classic) */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-5">
              <div>
                <p className="font-display font-black text-ink text-base">✨ App Design &amp; Presets</p>
                <p className="mt-0.5 text-xs text-ink/55">
                  Switch between the sleek Minimalist look or the Classic Study SparkX layout, or customize each part below.
                </p>
              </div>

              {/* 1-Click Presets */}
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    applyUiPreset("minimalist");
                    toast.success("Switched to Minimalist preset");
                  }}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    activePreset === "minimalist" && desktopNavMode === "topbar" && activeThemeId === "neon-eclipse"
                      ? "border-brand bg-brand/10 ring-1 ring-brand/40"
                      : "border-border/70 bg-background/60 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-ink">✨ Minimalist (Modern)</span>
                    {activePreset === "minimalist" && desktopNavMode === "topbar" && activeThemeId === "neon-eclipse" && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[9px] font-black text-white">Active</span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-ink/60">
                    Floating capsule navigation bar + Neon Eclipse sleek dark timer.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    applyUiPreset("classic");
                    toast.success("Switched to Classic preset");
                  }}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    activePreset === "classic" && desktopNavMode === "bottom_bar" && activeThemeId === "classic"
                      ? "border-brand bg-brand/10 ring-1 ring-brand/40"
                      : "border-border/70 bg-background/60 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-ink">🎯 Classic Study SparkX</span>
                    {activePreset === "classic" && desktopNavMode === "bottom_bar" && activeThemeId === "classic" && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[9px] font-black text-white">Active</span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-ink/60">
                    Downside navigation bar + Classic OG pulse-ring timer.
                  </p>
                </button>
              </div>

              {/* Navigation Bar Style */}
              <div className="border-t border-ink/5 pt-4 space-y-3">
                <div>
                  <p className="text-xs font-black text-ink">Navigation Bar Style</p>
                  <p className="text-[11px] text-ink/55">Choose where navigation sits on desktop and mobile.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink/50 mb-1.5">Desktop Navigation</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "topbar", label: "Floating Bar" },
                        { id: "bottom_bar", label: "Downside Bar" },
                        { id: "classic_topbar", label: "Classic Topbar" },
                        { id: "sidebar", label: "Left Sidebar" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setUserDesktopNavMode(opt.id as any);
                            toast.success(`Desktop nav set to ${opt.label}`);
                          }}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition ${
                            desktopNavMode === opt.id
                              ? "bg-brand text-cream border-brand"
                              : "bg-background border-border text-ink/75 hover:bg-muted"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink/50 mb-1.5">Mobile Navigation</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "floating_pill", label: "Floating Capsule" },
                        { id: "bottom_bar", label: "Downside Bar" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setUserMobileNavMode(opt.id as any);
                            toast.success(`Mobile nav set to ${opt.label}`);
                          }}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition ${
                            mobileNavMode === opt.id
                              ? "bg-brand text-cream border-brand"
                              : "bg-background border-border text-ink/75 hover:bg-muted"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timer Face Selector */}
              <div className="border-t border-ink/5 pt-4 space-y-2.5">
                <div>
                  <p className="text-xs font-black text-ink">⏱️ Focus Timer Design</p>
                  <p className="text-[11px] text-ink/55">Pick any timer dial face regardless of your navigation style.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {allThemes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setUserTimerTheme(t.id as TimerThemeId);
                        toast.success(`Timer set to ${t.name}`);
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        activeThemeId === t.id
                          ? "border-brand bg-brand/10 ring-1 ring-brand/40"
                          : "border-border/70 bg-background/60 hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-ink">
                          {t.icon} {t.shortName}
                        </span>
                        <span className="text-[10px] font-bold text-brand">{t.badge}</span>
                      </div>
                      <p className="mt-1 text-[10px] text-ink/55">{t.tagline}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Streak Card Style */}
              <div className="border-t border-ink/5 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black text-ink">🔥 Streak Card Style</p>
                  <p className="text-[11px] text-ink/55">Modern animated card or Classic streak badge.</p>
                </div>
                <div className="flex gap-1.5">
                  {(["modern", "classic"] as const).map((ver) => (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => {
                        setUserStreakUiVersion(ver);
                        toast.success(`Streak card set to ${ver}`);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold capitalize border transition ${
                        streakUiVersion === ver
                          ? "bg-brand text-cream border-brand"
                          : "bg-background border-border text-ink/75 hover:bg-muted"
                      }`}
                    >
                      {ver}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Theme switcher + App Accent Color */}
            <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border/60 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display font-black text-ink text-base">🌓 Theme Mode</p>
                  <p className="mt-0.5 text-xs text-ink/55">
                    Currently in <strong>{dark ? "Dark Mode" : "Light Mode"}</strong>
                  </p>
                </div>
                <Button
                  onClick={toggleDark}
                  variant="outline"
                  className="rounded-2xl font-bold text-xs"
                >
                  Switch to {dark ? "Light Mode ☀️" : "Dark Mode 🌙"}
                </Button>
              </div>

              <div className="border-t border-ink/5 pt-4 space-y-2.5">
                <div>
                  <p className="text-xs font-black text-ink">🎨 App Accent Color</p>
                  <p className="text-[11px] text-ink/55">
                    Customize the primary color theme across Study SparkX.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.values(APP_ACCENTS).map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        applyAppAccentColor(acc.id);
                        setAppAccent(acc.id);
                        toast.success(`App color changed to ${acc.label}`);
                      }}
                      className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                        appAccent === acc.id
                          ? "border-brand bg-brand/10 ring-1 ring-brand/40 text-ink"
                          : "border-border bg-background/60 text-ink/75 hover:bg-muted"
                      }`}
                    >
                      <span
                        className="size-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: acc.hex }}
                      />
                      <span>{acc.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ambient Soundscapes */}
            <AmbientSettings />
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 5: PRIVACY
        ───────────────────────────────────────────────────────────── */}
        {tab === "privacy" && (
          <div className="space-y-4">
            <PrivacySettings userId={user?.id} />
          </div>
        )}
      </div>
    </AppShell>
  );
}
