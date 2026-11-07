import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Crown,
  Wand2,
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
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";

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
import { OwnerRewards } from "@/components/owner/OwnerRewards";
import { OwnerStats, Moderation } from "@/components/owner/OwnerExtras";
import { FeedbackInbox } from "@/components/FeedbackInbox";

export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({
    meta: [
      { title: "Sovereign Command Center — Study Spark" },
      { name: "description", content: "Unrestricted master controls for Study Spark." },
    ],
  }),
  component: OwnerDashboard,
});

type GroupKey = "godmode" | "content" | "studio" | "monetise" | "security" | "system";

type TabKey =
  | "creative"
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
    key: "godmode",
    label: "Creative Mode & Users",
    icon: Wand2,
    tabs: [
      { key: "creative", label: "Creative Mode Forge", icon: Wand2, desc: "Instant self-stat overwrites, inject study hours, unlock all badges & test rewards" },
      { key: "students", label: "Student Master & Stats Editor", icon: Users, desc: "God Mode: Modify student stats, inject hours, grant Lifetime VIP, gift sparks & moderate" },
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
  const initialGroup = GROUPS.find((g) => g.tabs.some((t) => t.key === searchTab))?.key ?? "godmode";
  const initialTab = searchTab ?? "creative";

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
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 m-4 text-center space-y-3 text-white">
          <Crown className="size-10 text-amber-500 mx-auto" />
          <p className="font-display text-xl font-bold">Owner Access Required</p>
          <p className="text-xs text-slate-400">This command center is exclusively restricted to the Study Spark app owner.</p>
          <Button asChild size="sm" className="mt-3 bg-amber-500 text-slate-950 font-bold">
            <Link to="/you">Return to Profile</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const activeGroupDef = GROUPS.find((g) => g.key === group)!;
  const s = statsQuery.data;

  return (
    <AppShell>
      {/* CYBER-ROYALE WRAPPER WITH OBSIDIAN AMBIENT LIGHTING */}
      <div className="min-h-screen bg-[#070A14] text-white -m-4 p-4 sm:p-6 space-y-6">
        
        {/* TOP SOVEREIGN COMMAND BANNER */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-6 border border-amber-500/30 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-10 -top-10 size-48 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 size-48 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

          <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                  <Crown className="size-3.5" /> Creative Mode: Sovereign Operator
                </span>
                <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-ping" /> Live DB Sync
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black mt-2 text-white tracking-tight">
                Owner Command Center 👑
              </h1>
              <p className="text-xs text-slate-300 max-w-xl mt-0.5">
                Full-spectrum authority: inject study hours, test rewarding levels, modify student stats, broadcast live banners, and control platform monetization.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-4 py-2.5 text-center min-w-[80px] shadow-inner">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Students</p>
                <p className="font-display text-xl font-black text-amber-400 tabular-nums">{s?.users_total ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-4 py-2.5 text-center min-w-[80px] shadow-inner">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Today</p>
                <p className="font-display text-xl font-black text-teal-400 tabular-nums">{s?.active_today ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-4 py-2.5 text-center min-w-[80px] shadow-inner">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Reports</p>
                <p className="font-display text-xl font-black text-rose-400 tabular-nums">{reportsCountQuery.data ?? 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* PRIMARY CATEGORY BUTTONS (GLOWING PILLS) */}
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Owner sections">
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
                    ? "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20 font-black scale-[1.02]"
                    : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white"
                }`}
              >
                <Icon className={`size-4 ${isCurrent ? "text-slate-950" : "text-amber-400"}`} />
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>

        {/* SUB-TABS WITHIN SELECTED CATEGORY */}
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category tabs">
          {activeGroupDef.tabs.map((t) => {
            const Icon = t.icon;
            const isCurrent = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all border ${
                  isCurrent
                    ? "bg-slate-100 text-slate-950 border-white font-bold shadow-md"
                    : "bg-slate-900/50 text-slate-400 border-slate-800/80 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ACTIVE PORTAL COMPONENT */}
        <main className="space-y-4">
          {tab === "creative" && <CreativeModeStudio />}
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
