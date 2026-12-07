import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Zap, Sparkles, Compass } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { startMimoWalkthrough } from "@/components/AppWalkthrough";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";
import { useSaveConfig } from "@/lib/save-config";
import { useCirclesUiVersion } from "@/lib/app-config";

// Owner Components
import { CreativeModeStudio } from "@/components/owner/CreativeModeStudio";
import { StudentsPlus } from "@/components/owner/StudentsPlus";
import { MaterialsAdmin } from "@/components/owner/MaterialsAdmin";
import { OwnerExams } from "@/components/owner/OwnerExams";
import { SparkAiStudio } from "@/components/owner/SparkAiStudio";
import { BroadcastStudio } from "@/components/owner/BroadcastStudio";
import { ControlCenter } from "@/components/owner/ControlCenter";
import { AppLayoutStudio } from "@/components/owner/AppLayoutStudio";
import { StudioBranding } from "@/components/owner/StudioBranding";
import { PageBuilder } from "@/components/owner/PageBuilder";
import { FieldsAdmin } from "@/components/owner/FieldsAdmin";
import { FreemiumAdmin, KeysAdmin, DonationsAdmin } from "@/components/owner/OwnerNewTabs";
import { CommercialPricingStudio } from "@/components/owner/CommercialPricingStudio";
import { StreakMilestonesStudio } from "@/components/owner/StreakMilestonesStudio";
import { GoogleIntegrationStudio } from "@/components/owner/GoogleIntegrationStudio";
import { AvatarAndEconomyStudio } from "@/components/owner/AvatarAndEconomyStudio";
import { OwnerRewards } from "@/components/owner/OwnerRewards";
import { OwnerStats, Moderation } from "@/components/owner/OwnerExtras";
import { FeedbackInbox } from "@/components/FeedbackInbox";
import { LandingPageStudio } from "@/components/owner/LandingPageStudio";
import { TimerStudio } from "@/components/owner/TimerStudio";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/owner")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Owner dashboard — Study SparkX" },
      { name: "description", content: "Manage circles, Spark AI knowledge, student stats and rewards." },
      { property: "og:title", content: "Owner dashboard — Study SparkX" },
      { property: "og:description", content: "Manage circles, Spark AI knowledge, student stats and rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerDashboard,
});

const card = "rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";

type GroupKey = "creative" | "students" | "content" | "studio" | "monetise" | "system";

type TabKey =
  | "creative"
  | "timer"
  | "landing"
  | "users"
  | "circles"
  | "feedback"
  | "moderation"
  | "materials"
  | "exams"
  | "ai"
  | "layout"
  | "announcements"
  | "control"
  | "branding"
  | "pages"
  | "fields"
  | "pricing"
  | "streaks"
  | "google"
  | "avatars"
  | "freemium"
  | "keys"
  | "donations"
  | "rewards"
  | "stats";

const TAB_LABELS: Record<TabKey, string> = {
  creative: "Creative Mode Forge ⚡",
  timer: "Timer Redesign Lab ⏱️✨",
  landing: "Landing Page 🚀",
  users: "Students & Stats",
  circles: "Circles",
  feedback: "Feedback",
  moderation: "Moderation",
  materials: "Materials & Notes",
  exams: "Exams",
  ai: "Spark AI",
  layout: "Edit App & Layout",
  announcements: "Announcements",
  control: "Control",
  branding: "Branding",
  pages: "Pages",
  fields: "Fields",
  pricing: "Pro Pass, Gifts & Pricing 💳🎁",
  streaks: "Streak Prizes & Savers 🛡️",
  google: "Google & One-Tap Auth 📅⚡",
  avatars: "Avatars & Economy 🔮",
  freemium: "Freemium",
  keys: "Keys",
  donations: "Donations & Pay",
  rewards: "Sparks Economy",
  stats: "Stats",
};

const GROUPS: { key: GroupKey; label: string; tabs: [TabKey, ...TabKey[]] }[] = [
  { key: "creative", label: "Creative Mode ⚡", tabs: ["creative", "timer"] },
  { key: "students", label: "Students", tabs: ["users", "circles", "feedback", "moderation"] },
  { key: "content", label: "Content", tabs: ["materials", "exams", "ai"] },
  { key: "studio", label: "Studio", tabs: ["landing", "google", "layout", "announcements", "control", "branding", "pages", "fields"] },
  { key: "monetise", label: "Monetise & Perks", tabs: ["pricing", "streaks", "avatars", "keys", "freemium", "donations", "rewards"] },
  { key: "system", label: "System", tabs: ["stats"] },
];

function OwnerDashboard() {
  const isAdmin = useIsAdmin();

  // URL search params support
  const searchTab = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("tab") as TabKey | null) : null;
  const initialTab = searchTab && searchTab in TAB_LABELS ? searchTab : "creative";
  const initialGroup = (GROUPS.find((g) => g.tabs.includes(initialTab))?.key ?? "creative") as GroupKey;

  const [group, setGroup] = useState<GroupKey>(initialGroup);
  const [tab, setTab] = useState<TabKey>(initialTab);

  const statsQuery = useQuery({
    queryKey: ["owner-quick-ribbon"],
    queryFn: async () => {
      try {
        const { data } = await supabase.rpc("admin_stats");
        return data?.[0] ?? null;
      } catch {
        return null;
      }
    },
  });

  if (!isAdmin) {
    return (
      <AppShell>
        <div className={`${card} m-4 text-center space-y-3`}>
          <p className="font-display text-xl font-bold text-foreground">Owner Access Required 👑</p>
          <p className="text-sm text-muted-foreground">This command center is exclusively restricted to the Study Spark app owner.</p>
          <Button asChild size="sm" className="mt-2 font-bold">
            <Link to="/you">Return to Profile</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const s = statsQuery.data;

  return (
    <AppShell>
      <div className="space-y-4 p-4">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2 text-foreground">
              Owner dashboard 👑
            </h1>
            <p className="text-xs text-muted-foreground">
              Sovereign master controls for Study SparkX
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={() => startMimoWalkthrough()}
              className="rounded-2xl border-amber-500/40 text-xs font-bold gap-1.5 shrink-0 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-300"
            >
              <Compass className="size-3.5" />
              <span>Preview Walkthrough 🐾</span>
            </Button>
            <Button
              size="sm"
              variant={tab === "google" ? "default" : "outline"}
              onClick={() => {
                setGroup("studio");
                setTab("google");
              }}
              className="rounded-2xl border-brand/40 text-xs font-bold gap-1.5 shrink-0 bg-brand/10 hover:bg-brand/20 text-brand"
            >
              <Zap className="size-3.5" />
              <span>Google & One-Tap Auth ⚡</span>
            </Button>
            <div className="rounded-2xl bg-card border border-border px-3 py-1.5 shadow-sm">
              <span className="text-muted-foreground font-medium">Students: </span>
              <span className="font-bold text-foreground tabular-nums">{s?.users_total ?? "—"}</span>
            </div>
            <div className="rounded-2xl bg-card border border-border px-3 py-1.5 shadow-sm">
              <span className="text-muted-foreground font-medium">Active Today: </span>
              <span className="font-bold text-foreground tabular-nums">{s?.active_today ?? "—"}</span>
            </div>
          </div>
        </div>

        {/* Group Selector Buttons */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Owner sections">
          {GROUPS.map((g) => (
            <Button
              key={g.key}
              className="shrink-0 font-bold"
              size="sm"
              variant={group === g.key ? "default" : "secondary"}
              onClick={() => {
                setGroup(g.key);
                setTab(g.tabs[0]);
              }}
            >
              {g.label}
            </Button>
          ))}
        </div>

        {/* Sub-tab Selector Buttons */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Owner tabs">
          {GROUPS.find((g) => g.key === group)!.tabs.map((t) => (
            <Button
              key={t}
              className="shrink-0 font-semibold"
              size="sm"
              variant={tab === t ? "default" : "ghost"}
              onClick={() => setTab(t)}
            >
              {TAB_LABELS[t]}
            </Button>
          ))}
        </div>

        {/* Tab Content Panes */}
        {tab === "creative" && <CreativeModeStudio />}
        {tab === "timer" && <TimerStudio />}
        {tab === "users" && <StudentsPlus />}
        {tab === "circles" && <Circles />}
        {tab === "feedback" && <FeedbackInbox />}
        {tab === "moderation" && <Moderation />}
        {tab === "materials" && <MaterialsAdmin />}
        {tab === "exams" && <OwnerExams />}
        {tab === "ai" && <SparkAiStudio />}
        {tab === "landing" && <LandingPageStudio />}
        {tab === "layout" && <AppLayoutStudio />}
        {tab === "announcements" && <BroadcastStudio />}
        {tab === "control" && <ControlCenter />}
        {tab === "branding" && <StudioBranding />}
        {tab === "pages" && <PageBuilder />}
        {tab === "fields" && <FieldsAdmin />}
        {tab === "pricing" && <CommercialPricingStudio />}
        {tab === "streaks" && <StreakMilestonesStudio />}
        {tab === "google" && <GoogleIntegrationStudio />}
        {tab === "avatars" && <AvatarAndEconomyStudio />}
        {tab === "freemium" && <FreemiumAdmin />}
        {tab === "keys" && <KeysAdmin />}
        {tab === "donations" && <DonationsAdmin />}
        {tab === "rewards" && <OwnerRewards />}
        {tab === "stats" && <OwnerStats />}
      </div>
    </AppShell>
  );
}

function Circles() {
  const qc = useQueryClient();
  const currentVersion = useCirclesUiVersion();
  const save = useSaveConfig();

  const handleSelectVersion = async (version: "v2" | "classic") => {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("sparkx_circles_ui_version", version);
      }
      await save.mutateAsync({ key: "circles_ui_version", value: version });
      toast.success(version === "v2" ? "Switched to V2 Modern Circles Experience!" : "Rolled back to V1 Classic Circles Experience.");
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    } catch {
      toast.error("Failed to update circles version.");
    }
  };

  const q = useQuery({
    queryKey: ["owner-circles"],
    queryFn: async () => {
      const [{ data: groups }, { data: members }] = await Promise.all([
        supabase.from("groups").select("id,name,emoji,created_at,is_official,is_listed").order("created_at", { ascending: false }),
        supabase.from("group_members").select("group_id"),
      ]);
      const counts = new Map<string, number>();
      (members ?? []).forEach((m) => counts.set(m.group_id, (counts.get(m.group_id) ?? 0) + 1));
      return (groups ?? []).map((g) => ({ ...g, members: counts.get(g.id) ?? 0 }));
    },
  });

  async function publish(id: string, listed: boolean) {
    const { error } = await supabase.from("groups").update({ is_listed: listed }).eq("id", id);
    if (error) return void toast.error(error.message);
    toast.success(listed ? "Circle approved for discovery" : "Circle is invitation-only");
    void qc.invalidateQueries({ queryKey: ["owner-circles"] });
    void qc.invalidateQueries({ queryKey: ["circles"] });
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete circle "${name}" for everyone?`)) return;
    const { error } = await supabase.rpc("delete_circle_as_admin", { _circle_id: id });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Circle deleted");
    void qc.invalidateQueries({ queryKey: ["owner-circles"] });
  }

  return (
    <section className={`${card} space-y-4`}>
      {/* Circles UI Version Control Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-display font-bold text-sm text-foreground flex items-center gap-1.5">
              <Sparkles className="size-4 text-brand" />
              <span>Circles Experience Version</span>
            </h4>
            <p className="text-xs text-muted-foreground">
              Upgrade students to the modern interactive Study Hall or rollback to the classic view anytime.
            </p>
          </div>
          <span className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border self-start sm:self-auto ${
            currentVersion === "v2"
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
              : "bg-muted text-muted-foreground border-border"
          }`}>
            {currentVersion === "v2" ? "V2 Modern Studio" : "V1 Classic"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => void handleSelectVersion("v2")}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              currentVersion === "v2"
                ? "border-brand bg-brand/10 shadow-sm"
                : "border-border hover:border-border/80 bg-background/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-foreground">V2 Modern Studio ⚡</span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-brand/20 text-brand">Recommended</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Interactive 2D Study Hall with live student desks, animated avatars, study timer pulse, rich leaderboard podium, high-five kudos, and modern glassmorphic cards.
            </p>
          </button>

          <button
            type="button"
            onClick={() => void handleSelectVersion("classic")}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              currentVersion === "classic"
                ? "border-brand bg-brand/10 shadow-sm"
                : "border-border hover:border-border/80 bg-background/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-foreground">V1 Classic</span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Legacy Rollback</span>
            </div>
            <p className="text-xs text-muted-foreground">
              The original straightforward circle list and tabs. Select this to rollback at any time.
            </p>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-foreground">Registered Study Circles</h3>
        <span className="text-xs text-muted-foreground">{q.data?.length ?? 0} total</span>
      </div>
      {q.data?.length === 0 && <p className="text-sm text-muted-foreground">No circles yet.</p>}
      {q.data?.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/70 dark:bg-muted/40 p-3 border border-border/70">
          <p className="truncate font-bold text-foreground text-sm">
            {g.emoji} {g.name} <span className="text-xs font-normal text-muted-foreground">· {g.members} members</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {!g.is_official && (
              <Button size="sm" variant="outline" onClick={() => publish(g.id, !g.is_listed)} className="text-xs">
                {g.is_listed ? "Make private" : "Approve public"}
              </Button>
            )}
            <Button asChild size="sm" variant="secondary" className="text-xs">
              <Link to="/circle-settings/$circleId" params={{ circleId: g.id }}>Edit</Link>
            </Button>
            <Button size="sm" variant="destructive" onClick={() => remove(g.id, g.name)} className="text-xs">
              Delete
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}
