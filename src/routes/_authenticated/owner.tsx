import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Crown,
  Users,
  BookOpen,
  Palette,
  Key,
  Shield,
  Activity,
  Radio,
  Sparkles,
  Award,
  DollarSign,
  Layers,
  Inbox,
  FileText,
  Sliders,
  HelpCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";

// Owner Components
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
import { OwnerRewards } from "@/components/owner/OwnerRewards";
import { OwnerStats, Moderation } from "@/components/owner/OwnerExtras";
import { FeedbackInbox } from "@/components/FeedbackInbox";

export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({
    meta: [
      { title: "Owner Command Center — Study Spark" },
      { name: "description", content: "Sovereign master control for Study Spark." },
    ],
  }),
  component: OwnerDashboard,
});

const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";

type GroupKey = "students" | "content" | "studio" | "monetise" | "security" | "system";

type TabKey =
  | "students"
  | "materials"
  | "exams"
  | "ai"
  | "broadcast"
  | "layout"
  | "control"
  | "branding"
  | "pages"
  | "fields"
  | "freemium"
  | "keys"
  | "donations"
  | "rewards"
  | "moderation"
  | "feedback"
  | "stats";

interface TabDef {
  key: TabKey;
  label: string;
  icon: any;
  desc: string;
}

const GROUPS: { key: GroupKey; label: string; icon: any; tabs: TabDef[] }[] = [
  {
    key: "students",
    label: "Students & God Mode",
    icon: Users,
    tabs: [
      { key: "students", label: "Student Master & VIP", icon: Crown, desc: "God Mode: Grant Lifetime VIP, gift sparks, restore streaks & moderate" },
    ],
  },
  {
    key: "content",
    label: "Content & Exams",
    icon: BookOpen,
    tabs: [
      { key: "materials", label: "Materials & Notes", icon: FileText, desc: "Upload study material, manage requests, toggle free/premium" },
      { key: "exams", label: "Exam Syllabus", icon: Layers, desc: "Configure exams, subjects, weightage & chapters" },
      { key: "ai", label: "Spark AI Studio", icon: Sparkles, desc: "System brain, knowledge base, daily limits & live tester" },
    ],
  },
  {
    key: "studio",
    label: "App Studio & Broadcast",
    icon: Palette,
    tabs: [
      { key: "broadcast", label: "Live Broadcast", icon: Radio, desc: "Global live marquee banner & instant push notification to inboxes" },
      { key: "layout", label: "Nav & Layout", icon: Sliders, desc: "Customize navigation bar, reorder tabs & home layout" },
      { key: "control", label: "Feature Toggles", icon: Sliders, desc: "Master kill-switches, maintenance mode & moderator team" },
      { key: "branding", label: "Studio Branding", icon: Palette, desc: "App logos, typography & color themes" },
      { key: "pages", label: "Custom Pages", icon: FileText, desc: "Create special VIP portals & standalone landing pages" },
      { key: "fields", label: "Profile Fields", icon: HelpCircle, desc: "Custom registration questions & student badges" },
    ],
  },
  {
    key: "monetise",
    label: "VIP Keys & Monetization",
    icon: DollarSign,
    tabs: [
      { key: "freemium", label: "Freemium Gate", icon: Crown, desc: "Toggle Free-for-All vs Locked Gating and test Free Tier view" },
      { key: "keys", label: "VIP Key Factory", icon: Key, desc: "Generate batch activation keys with 1-click clipboard copy" },
      { key: "donations", label: "UPI & Payments", icon: DollarSign, desc: "UPI ID, QR codes, payment links & pricing tiers" },
      { key: "rewards", label: "Sparks Economy", icon: Award, desc: "Sparks per hour earn rate & Double Sparks weekend multiplier" },
    ],
  },
  {
    key: "security",
    label: "Moderation & Inbox",
    icon: Shield,
    tabs: [
      { key: "moderation", label: "Reported Content", icon: Shield, desc: "Review and resolve flagged community posts & comments" },
      { key: "feedback", label: "Student Feedback", icon: Inbox, desc: "Read and reply directly to student feedback tickets" },
    ],
  },
  {
    key: "system",
    label: "Analytics & Health",
    icon: Activity,
    tabs: [
      { key: "stats", label: "App Health & Audit", icon: Activity, desc: "Live active students, total study hours & real-time owner audit logs" },
    ],
  },
];

function OwnerDashboard() {
  const isAdmin = useIsAdmin();

  // Search params support
  const searchTab = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("tab") as TabKey | null) : null;
  const initialGroup = GROUPS.find((g) => g.tabs.some((t) => t.key === searchTab))?.key ?? "students";
  const initialTab = searchTab ?? "students";

  const [group, setGroup] = useState<GroupKey>(initialGroup);
  const [tab, setTab] = useState<TabKey>(initialTab);

  // Quick Live Health Stats Ribbon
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

  const reportsCountQuery = useQuery({
    queryKey: ["owner-pending-reports-count"],
    queryFn: async () => {
      try {
        const { count } = await supabase.from("content_reports").select("*", { count: "exact", head: true }).eq("status", "pending");
        return count ?? 0;
      } catch {
        return 0;
      }
    },
  });

  if (!isAdmin) {
    return (
      <AppShell>
        <div className={`${card} m-4 text-center space-y-2`}>
          <Crown className="size-8 text-amber-500 mx-auto" />
          <p className="font-display text-lg font-bold">Owner Access Required</p>
          <p className="text-sm text-muted-foreground">This command center is exclusively restricted to the Study Spark app owner.</p>
          <Button asChild size="sm" className="mt-3">
            <Link to="/you">Return to Profile</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const activeGroupDef = GROUPS.find((g) => g.key === group)!;
  const activeTabDef = activeGroupDef.tabs.find((t) => t.key === tab) ?? activeGroupDef.tabs[0];
  const s = statsQuery.data;

  return (
    <AppShell>
      <div className="space-y-4 p-4 max-w-6xl mx-auto">
        {/* Sovereign Header */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-lg border border-amber-500/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <Crown className="size-3" /> Sovereign Master
                </span>
                <span className="text-xs text-slate-400">Study Spark OS v1.2.0</span>
              </div>
              <h1 className="font-display text-2xl font-black mt-1 text-white">Owner Command Center</h1>
              <p className="text-xs text-slate-300">
                Complete unrestricted control over students, content, monetization, and system operations.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2 text-center min-w-[70px]">
                <p className="text-[10px] uppercase font-bold text-slate-400">Students</p>
                <p className="font-display text-lg font-black text-amber-400">{s?.users_total ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2 text-center min-w-[70px]">
                <p className="text-[10px] uppercase font-bold text-slate-400">Today</p>
                <p className="font-display text-lg font-black text-teal-400">{s?.active_today ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2 text-center min-w-[70px]">
                <p className="text-[10px] uppercase font-bold text-slate-400">Reports</p>
                <p className="font-display text-lg font-black text-rose-400">{reportsCountQuery.data ?? 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Category Portals */}
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Owner sections">
          {GROUPS.map((g) => {
            const Icon = g.icon;
            const isCurrent = group === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => {
                  setGroup(g.key);
                  setTab(g.tabs[0].key);
                }}
                className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all border ${
                  isCurrent
                    ? "bg-brand text-primary-foreground border-brand shadow-sm"
                    : "bg-card text-foreground border-border hover:bg-cream"
                }`}
              >
                <Icon className="size-4" />
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-Tabs within Selected Category */}
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category tabs">
          {activeGroupDef.tabs.map((t) => {
            const Icon = t.icon;
            const isCurrent = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  isCurrent
                    ? "bg-foreground text-background font-bold shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab View */}
        <main className="space-y-4">
          {tab === "students" && <StudentsPlus />}
          {tab === "materials" && <MaterialsAdmin />}
          {tab === "exams" && <OwnerExams />}
          {tab === "ai" && <SparkAiStudio />}
          {tab === "broadcast" && <BroadcastStudio />}
          {tab === "layout" && <AppLayoutStudio />}
          {tab === "control" && <ControlCenter />}
          {tab === "branding" && <StudioBranding />}
          {tab === "pages" && <PageBuilder />}
          {tab === "fields" && <FieldsAdmin />}
          {tab === "freemium" && <FreemiumAdmin />}
          {tab === "keys" && <KeysAdmin />}
          {tab === "donations" && <DonationsAdmin />}
          {tab === "rewards" && <OwnerRewards />}
          {tab === "moderation" && <Moderation />}
          {tab === "feedback" && <FeedbackInbox />}
          {tab === "stats" && <OwnerStats />}
        </main>
      </div>
    </AppShell>
  );
}
