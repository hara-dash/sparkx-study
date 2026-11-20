import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Download,
  Crown,
  Sparkles,
  Flame,
  Shield,
  ShieldAlert,
  Send,
  Clock,
  Filter,
  ArrowUpDown,
  CheckCircle2,
  Wrench,
  Award,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration, timeAgo } from "@/lib/auth";
import { levelFor } from "@/lib/stats";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";

const card = "rounded-3xl bg-card p-4 sm:p-5 shadow-sm ring-1 ring-border/60 space-y-4";
const field = "min-w-0 rounded-xl border border-input bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-brand focus:outline-none";
const DAY = 86_400_000;

export type Row = {
  user_id: string;
  display_name: string;
  exam_choice: string;
  last_studied: string | null;
  today_seconds: number | string;
  week_seconds: number | string;
  total_seconds: number | string;
  sparks: number;
};

export function StudentsPlus() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["owner-users"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_progress");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "today" | "inactive" | "active">("all");
  const [sort, setSort] = useState<"today" | "week" | "total" | "sparks" | "recent">("today");
  const [openUser, setOpenUser] = useState<string | null>(null);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    const list = (q.data ?? []).filter((r) => {
      const matchSearch =
        !s ||
        (r.display_name || "").toLowerCase().includes(s) ||
        (r.exam_choice || "").toLowerCase().includes(s) ||
        r.user_id.toLowerCase().includes(s);

      if (!matchSearch) return false;

      if (filter === "today") return Number(r.today_seconds) > 0;
      if (filter === "inactive") return !r.last_studied || Date.now() - Date.parse(r.last_studied) > 7 * DAY;
      if (filter === "active") return !!r.last_studied && Date.now() - Date.parse(r.last_studied) <= 7 * DAY;
      return true;
    });

    const key = {
      today: (r: Row) => Number(r.today_seconds),
      week: (r: Row) => Number(r.week_seconds),
      total: (r: Row) => Number(r.total_seconds),
      sparks: (r: Row) => Number(r.sparks || 0),
      recent: (r: Row) => (r.last_studied ? Date.parse(r.last_studied) : 0),
    }[sort];

    return [...list].sort((a, b) => key(b) - key(a));
  }, [q.data, search, filter, sort]);

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const text = [
      "User ID,Name,Exam,Last Studied,Today Seconds,Week Seconds,Total Seconds,Sparks",
      ...rows.map((r) =>
        [r.user_id, r.display_name, r.exam_choice, r.last_studied ?? "", r.today_seconds, r.week_seconds, r.total_seconds, r.sparks]
          .map(esc)
          .join(",")
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8;" }));
    a.download = `study-spark-students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast.success("CSV export downloaded");
  }

  function exportJson() {
    const jsonStr = JSON.stringify(rows, null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([jsonStr], { type: "application/json" }));
    a.download = `study-spark-students-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast.success("JSON export downloaded");
  }

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="font-display text-lg font-bold flex items-center gap-2 text-foreground">
            <Crown className="size-5 text-amber-500" /> Student Master & Stats Editor
          </h2>
          <p className="text-xs text-muted-foreground">
            View, boost, inject study hours, gift sparks, toggle badges, or moderate any student account.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={exportCsv} className="gap-1 text-xs">
            <Download className="size-3.5" /> CSV
          </Button>
          <Button size="sm" variant="outline" onClick={exportJson} className="gap-1 text-xs">
            <Download className="size-3.5" /> JSON
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            className={`${field} w-full pl-9`}
            placeholder="Search student, exam or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground shrink-0" />
          <select
            className={`${field} w-full`}
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
          >
            <option value="all">All Students</option>
            <option value="today">Studied Today</option>
            <option value="active">Active this Week</option>
            <option value="inactive">Inactive &gt; 7 Days</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpDown className="size-4 text-muted-foreground shrink-0" />
          <select
            className={`${field} w-full`}
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
          >
            <option value="today">Sort by: Today Time</option>
            <option value="week">Sort by: Week Time</option>
            <option value="total">Sort by: All-Time Time</option>
            <option value="sparks">Sort by: Sparks</option>
            <option value="recent">Sort by: Last Active</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {rows.length} of {q.data?.length ?? 0} students</span>
        {q.isFetching && <span className="text-brand font-bold">Refreshing…</span>}
      </div>

      {/* Student List */}
      <div className="space-y-2.5">
        {rows.map((r) => {
          const isOpen = openUser === r.user_id;
          return (
            <div
              key={r.user_id}
              className={`rounded-2xl border transition-all p-3.5 ${
                isOpen
                  ? "border-brand/60 bg-muted/40 shadow-sm"
                  : "border-border/70 bg-cream/70 dark:bg-muted/30 hover:bg-muted/50"
              }`}
            >
              <div
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3"
                onClick={() => setOpenUser(isOpen ? null : r.user_id)}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-bold text-sm text-foreground">{r.display_name || "Unnamed Student"}</p>
                    <span className="rounded-full bg-brand/10 border border-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand">
                      {r.exam_choice || "General"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {r.last_studied ? `Active ${timeAgo(r.last_studied)} ago` : "Not studied yet"}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-right text-xs tabular-nums">
                  <div>
                    <p className="font-extrabold text-foreground">Today {formatDuration(Number(r.today_seconds))}</p>
                    <p className="text-muted-foreground">Week {formatDuration(Number(r.week_seconds))}</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 font-black text-amber-600 dark:text-amber-400">
                    {r.sparks || 0} ✨
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-xs font-bold text-brand px-2">
                    {isOpen ? "Close" : "Modify"}
                  </Button>
                </div>
              </div>

              {isOpen && <GodModeStudentDetail row={r} onUpdate={() => void qc.invalidateQueries({ queryKey: ["owner-users"] })} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function GodModeStudentDetail({ row, onUpdate }: { row: Row; onUpdate: () => void }) {
  const qc = useQueryClient();
  const confirm = useConfirmAction();
  const [msg, setMsg] = useState("");
  const [overrideHours, setOverrideHours] = useState<number>(5);
  const [overrideSparks, setOverrideSparks] = useState<number>(Number(row.sparks || 0));
  const [overrideStreak, setOverrideStreak] = useState<number>(30);
  const [showAdvanceStats, setShowAdvanceStats] = useState(false);

  // 1. Fetch Profile
  const profileQuery = useQuery({
    queryKey: ["student-full-profile", row.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, focus_layout, created_at")
        .eq("id", row.user_id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch Detail
  const detailQuery = useQuery({
    queryKey: ["owner-user-detail", row.user_id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_detail", { _user: row.user_id });
      if (error) throw error;
      return data as any;
    },
  });

  // 3. Fetch Badges for this student
  const studentBadgesQuery = useQuery({
    queryKey: ["student-badges", row.user_id],
    queryFn: async () => {
      const [{ data: allBadges }, { data: unlocked }] = await Promise.all([
        supabase.from("badges").select("id, name, icon"),
        supabase.from("user_badges").select("badge_id").eq("user_id", row.user_id),
      ]);
      const unlockedSet = new Set((unlocked ?? []).map((u) => u.badge_id));
      return { all: allBadges ?? [], unlockedSet };
    },
  });

  const fl = (profileQuery.data?.focus_layout as Record<string, any>) || {};
  const currentTier = (fl.premium_tier as string) || "free";
  const isVip = currentTier === "premium" || currentTier === "lifetime";
  const isBanned = detailQuery.data?.banned ?? false;

  // A. VIP Mutation
  const vipMutation = useMutation({
    mutationFn: async (tier: "lifetime" | "premium" | "free") => {
      const nextFl = {
        ...fl,
        premium_tier: tier,
        premium_expires_at: tier === "premium" ? new Date(Date.now() + 365 * DAY).toISOString() : null,
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", row.user_id);
      if (error) throw error;
      return tier;
    },
    onSuccess: (tier) => {
      toast.success(
        tier === "free"
          ? `${row.display_name} reverted to Free Tier`
          : `🎉 ${tier.toUpperCase()} VIP Granted to ${row.display_name}!`
      );
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // B. Inject Study Hours directly to this student
  const injectHoursMutation = useMutation({
    mutationFn: async (hours: number) => {
      const secondsToAdd = Math.round(hours * 3600);
      const now = new Date();
      const started = new Date(now.getTime() - secondsToAdd * 1000);

      // 1. Insert session
      const { error: sessErr } = await supabase.from("study_sessions").insert({
        user_id: row.user_id,
        seconds: secondsToAdd,
        started_at: started.toISOString(),
        ended_at: now.toISOString(),
        subject: "Focus Session",
        mode: "focus",
        is_active: false,
        source: "timer",
      });
      if (sessErr) console.warn("study_session insert:", sessErr);

      // 2. Add matching sparks
      const sparksBonus = Math.floor(hours * 10);
      const curSparks = Number(row.sparks || 0) + sparksBonus;

      // Update user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: row.user_id,
          sparks: curSparks,
          level: levelFor(curSparks).index + 1,
          updated_at: now.toISOString(),
        },
        { onConflict: "user_id" },
      );

      // Update focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: curSparks,
      };
      await supabase.from("profiles").update({ focus_layout: nextFl as any }).eq("id", row.user_id);

      return { hours, sparksBonus };
    },
    onSuccess: ({ hours, sparksBonus }) => {
      toast.success(`⚡ Injected +${hours}h study time (+${sparksBonus} ✨) into ${row.display_name}'s account!`);
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // C. Overwrite Sparks
  const overwriteSparksMutation = useMutation({
    mutationFn: async (val: number) => {
      const targetSparks = Math.max(0, val);
      const now = new Date().toISOString();

      // Upsert into user_levels
      await supabase.from("user_levels").upsert(
        {
          user_id: row.user_id,
          sparks: targetSparks,
          level: levelFor(targetSparks).index + 1,
          updated_at: now,
        },
        { onConflict: "user_id" },
      );

      // Update focus_layout
      const nextFl = {
        ...fl,
        manual_sparks: targetSparks,
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", row.user_id);
      if (error) throw error;
      return targetSparks;
    },
    onSuccess: (val) => {
      toast.success(`✨ Set ${row.display_name}'s sparks to ${val.toLocaleString()}!`);
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // D. Overwrite Streak
  const overwriteStreakMutation = useMutation({
    mutationFn: async (days: number) => {
      const nextFl = {
        ...fl,
        manual_streak: days,
        streak_restored_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", row.user_id);
      if (error) throw error;

      // Insert daily synthetic sessions for streak
      const sessions = [];
      const count = Math.min(days, 30);
      for (let i = 0; i < count; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        d.setHours(12, 0, 0, 0);
        sessions.push({
          user_id: row.user_id,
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
      toast.success(`🔥 Restored ${row.display_name}'s streak to ${days} Days!`);
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // E. Toggle Badge for this student
  const toggleStudentBadgeMutation = useMutation({
    mutationFn: async ({ badgeId, unlock }: { badgeId: string; unlock: boolean }) => {
      if (unlock) {
        await supabase.from("user_badges").upsert(
          {
            user_id: row.user_id,
            badge_id: badgeId,
            unlocked_at: new Date().toISOString(),
          },
          { onConflict: "user_id,badge_id" },
        );
      } else {
        await supabase
          .from("user_badges")
          .delete()
          .eq("user_id", row.user_id)
          .eq("badge_id", badgeId);
      }
      return { badgeId, unlock };
    },
    onSuccess: ({ unlock }) => {
      toast.success(unlock ? "Badge granted to student!" : "Badge revoked from student");
      void qc.invalidateQueries({ queryKey: ["student-badges", row.user_id] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // F. Direct Notification to Student
  const sendNoticeMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!text.trim()) throw new Error("Message cannot be empty");
      const { error } = await supabase.from("notifications").insert({
        title: "⚡ Message from Study Spark Owner",
        body: text.trim(),
        kind: "owner",
        link_url: "/you",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Sent private notice to ${row.display_name}!`);
      setMsg("");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // G. Ban / Unban
  const banMutation = useMutation({
    mutationFn: async (action: "ban" | "clear") => {
      const { error } = await supabase.rpc("moderate_user", { _user: row.user_id, _action: action });
      if (error) throw error;
      return action;
    },
    onSuccess: (action) => {
      toast.success(action === "ban" ? `${row.display_name} has been banned.` : `${row.display_name} unbanned.`);
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // H. Assign Moderator Role
  const roleMutation = useMutation({
    mutationFn: async (role: "moderator" | "user") => {
      const { error } = await supabase.rpc("admin_set_role", {
        _user: row.user_id,
        _role: role,
        _on: role === "moderator",
      });
      if (error) throw error;
      return role;
    },
    onSuccess: (role) => {
      toast.success(`Role updated: ${row.display_name} is now ${role}.`);
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
      onUpdate();
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="mt-3.5 pt-3.5 border-t border-border space-y-4">
      {/* Quick Action Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-card p-3 rounded-2xl border border-border">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">VIP Tier:</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
              isVip ? "bg-amber-500/20 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"
            }`}
          >
            {currentTier}
          </span>

          <Button
            size="sm"
            variant="outline"
            disabled={vipMutation.isPending}
            onClick={() => vipMutation.mutate("lifetime")}
            className="h-7 text-xs font-bold text-amber-600 dark:text-amber-400"
          >
            <Crown className="size-3 mr-1" /> Grant Lifetime VIP
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={vipMutation.isPending}
            onClick={() => vipMutation.mutate("premium")}
            className="h-7 text-xs"
          >
            1-Year Pass
          </Button>

          {isVip && (
            <Button
              size="sm"
              variant="ghost"
              disabled={vipMutation.isPending}
              onClick={() => vipMutation.mutate("free")}
              className="h-7 text-xs text-rose-500"
            >
              Revoke VIP
            </Button>
          )}
        </div>

        {/* Ban / Mod actions */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => roleMutation.mutate(detailQuery.data?.role === "moderator" ? "user" : "moderator")}
          >
            <Shield className="size-3 mr-1 text-teal-500" />
            {detailQuery.data?.role === "moderator" ? "Remove Moderator" : "Make Moderator"}
          </Button>

          <Button
            size="sm"
            variant={isBanned ? "secondary" : "destructive"}
            className="h-7 text-xs"
            disabled={banMutation.isPending}
            onClick={() => {
              if (isBanned) banMutation.mutate("clear");
              else if (typeof window !== "undefined" && window.confirm(`Are you sure you want to ban ${row.display_name}?`)) banMutation.mutate("ban");
            }}
          >
            <ShieldAlert className="size-3 mr-1" />
            {isBanned ? "Unban Account" : "Ban Account"}
          </Button>
        </div>
      </div>

      {/* GOD MODE STATS MODIFIER TOGGLE */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-xs font-bold text-foreground flex items-center gap-1.5">
            <Wrench className="size-4 text-brand" /> Modify Student Stats & Badges
          </h4>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowAdvanceStats(!showAdvanceStats)}
            className="h-6 text-[11px]"
          >
            {showAdvanceStats ? "Hide Editor" : "Open Stat Editor"}
          </Button>
        </div>

        {showAdvanceStats && (
          <div className="space-y-4 pt-2 border-t border-border">
            {/* 1. Inject Study Time */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                <Clock className="size-3.5 text-brand" /> Inject Study Hours into Student Record
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={injectHoursMutation.isPending}
                  onClick={() => injectHoursMutation.mutate(1)}
                  className="h-7 text-xs"
                >
                  +1 Hour
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={injectHoursMutation.isPending}
                  onClick={() => injectHoursMutation.mutate(5)}
                  className="h-7 text-xs"
                >
                  +5 Hours
                </Button>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={overrideHours}
                    onChange={(e) => setOverrideHours(Number(e.target.value))}
                    className="w-20 rounded-xl border border-input bg-background px-2 py-1 text-xs text-foreground"
                    placeholder="Hrs"
                  />
                  <Button
                    size="sm"
                    disabled={injectHoursMutation.isPending}
                    onClick={() => injectHoursMutation.mutate(overrideHours)}
                    className="h-7 text-xs font-bold"
                  >
                    Inject {overrideHours}h
                  </Button>
                </div>
              </div>
            </div>

            {/* 2. Overwrite Sparks */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3.5 text-amber-500" /> Overwrite Sparks Balance
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={999999}
                  value={overrideSparks}
                  onChange={(e) => setOverrideSparks(Number(e.target.value))}
                  className="w-32 rounded-xl border border-input bg-background px-2 py-1 text-xs text-foreground"
                />
                <Button
                  size="sm"
                  disabled={overwriteSparksMutation.isPending}
                  onClick={() => overwriteSparksMutation.mutate(overrideSparks)}
                  className="h-7 text-xs font-bold"
                >
                  Set Sparks
                </Button>
              </div>
            </div>

            {/* 3. Restore Streak */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                <Flame className="size-3.5 text-orange-500" /> Restore / Set Streak Count
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={overrideStreak}
                  onChange={(e) => setOverrideStreak(Number(e.target.value))}
                  className="w-24 rounded-xl border border-input bg-background px-2 py-1 text-xs text-foreground"
                  placeholder="Days"
                />
                <Button
                  size="sm"
                  disabled={overwriteStreakMutation.isPending}
                  onClick={() => overwriteStreakMutation.mutate(overrideStreak)}
                  className="h-7 text-xs font-bold"
                >
                  Set Streak Days
                </Button>
              </div>
            </div>

            {/* 4. Student Badges Toggler */}
            <div className="space-y-2 pt-2 border-t border-border">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                <Award className="size-3.5 text-amber-500" /> Manage Student Badges
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {(studentBadgesQuery.data?.all ?? []).map((b) => {
                  const has = studentBadgesQuery.data?.unlockedSet.has(b.id) ?? false;
                  return (
                    <div
                      key={b.id}
                      className={`flex items-center justify-between p-2 rounded-xl border text-xs ${
                        has ? "bg-accent/25 border-accent/80 text-foreground" : "bg-muted/30 border-border/60 text-muted-foreground"
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <span>{b.icon || "🏅"}</span> <span className="font-semibold">{b.name}</span>
                      </span>
                      <Button
                        size="sm"
                        variant={has ? "secondary" : "outline"}
                        className="h-6 text-[10px] px-2"
                        disabled={toggleStudentBadgeMutation.isPending}
                        onClick={() => toggleStudentBadgeMutation.mutate({ badgeId: b.id, unlock: !has })}
                      >
                        {has ? "Revoke" : "Grant"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Direct Push Message to Student */}
      <div className="flex gap-2 items-center">
        <input
          className={`${field} flex-1`}
          placeholder={`Send direct notification to ${row.display_name}...`}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
        />
        <Button
          size="sm"
          disabled={sendNoticeMutation.isPending || !msg.trim()}
          onClick={() => sendNoticeMutation.mutate(msg)}
          className="text-xs font-bold gap-1"
        >
          <Send className="size-3.5" /> Send
        </Button>
      </div>
    </div>
  );
}
