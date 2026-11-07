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
  UserCheck,
  UserX,
  Clock,
  BookOpen,
  Filter,
  ArrowUpDown,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration, timeAgo } from "@/lib/auth";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";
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
    <section className={box}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Crown className="size-5 text-amber-500" /> Students & God Mode Control
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage student permissions, grant Lifetime VIP, gift sparks, restore streaks, and moderate.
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
        {q.isFetching && <span className="text-amber-500 font-bold">Refreshing…</span>}
      </div>

      {/* Student List */}
      <div className="space-y-2.5">
        {rows.map((r) => {
          const isOpen = openUser === r.user_id;
          return (
            <div
              key={r.user_id}
              className={`rounded-2xl border transition-all p-3.5 ${
                isOpen ? "border-brand/40 bg-card shadow-md" : "border-border/60 bg-cream/70 hover:bg-cream"
              }`}
            >
              <div
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3"
                onClick={() => setOpenUser(isOpen ? null : r.user_id)}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-bold text-sm text-foreground">{r.display_name || "Unnamed Student"}</p>
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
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
                  <div className="rounded-xl bg-amber-500/10 px-2.5 py-1 font-bold text-amber-600 dark:text-amber-400">
                    {r.sparks || 0} ✨
                  </div>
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
  const [customSparks, setCustomSparks] = useState<number>(500);

  // Fetch full student profile & focus_layout for VIP status
  const profileQuery = useQuery({
    queryKey: ["student-full-profile", row.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, sparks, focus_layout, created_at")
        .eq("id", row.user_id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const detailQuery = useQuery({
    queryKey: ["owner-user-detail", row.user_id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_detail", { _user: row.user_id });
      if (error) throw error;
      return data as any;
    },
  });

  const fl = (profileQuery.data?.focus_layout as Record<string, any>) || {};
  const currentTier = (fl.premium_tier as string) || "free";
  const isVip = currentTier === "premium" || currentTier === "lifetime";

  // 1. VIP Grant / Revoke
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
      onUpdate();
    },
    onError: (e) => toast.error(e.message),
  });

  // 2. Sparks Adjustment
  const sparksMutation = useMutation({
    mutationFn: async (delta: number) => {
      const current = Number(profileQuery.data?.sparks || row.sparks || 0);
      const next = Math.max(0, current + delta);
      const { error } = await supabase
        .from("profiles")
        .update({ sparks: next })
        .eq("id", row.user_id);
      if (error) throw error;
      return { next, delta };
    },
    onSuccess: ({ next, delta }) => {
      toast.success(
        delta > 0
          ? `Gave +${delta} Sparks to ${row.display_name}! (Total: ${next}✨)`
          : `Deducted ${Math.abs(delta)} Sparks. (Total: ${next}✨)`
      );
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      onUpdate();
    },
    onError: (e) => toast.error(e.message),
  });

  // 3. Streak Adjustment
  const streakMutation = useMutation({
    mutationFn: async (targetDays: number) => {
      const nextFl = {
        ...fl,
        manual_streak: targetDays,
        streak_restored_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: nextFl as any })
        .eq("id", row.user_id);
      if (error) throw error;
      return targetDays;
    },
    onSuccess: (target) => {
      toast.success(`Streak set to ${target} Days for ${row.display_name}!`);
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
    },
    onError: (e) => toast.error(e.message),
  });

  // 4. Send Team Direct Message
  const sendMsg = useMutation({
    mutationFn: async () => {
      if (!msg.trim()) throw new Error("Message cannot be empty");
      const { error } = await supabase.rpc("admin_send_message", { _user: row.user_id, _text: msg.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setMsg("");
      toast.success(`Message delivered to ${row.display_name}'s inbox!`);
    },
    onError: (e) => toast.error(e.message),
  });

  // 5. Moderation Ban / Clear
  const modMutation = useMutation({
    mutationFn: async (action: "ban" | "clear") => {
      const { error } = await supabase.rpc("moderate_user", { _user: row.user_id, _action: action });
      if (error) throw error;
      return action;
    },
    onSuccess: (a) => {
      toast.success(a === "ban" ? `${row.display_name} is now BANNED` : `${row.display_name} is UNBANNED`);
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
      onUpdate();
    },
    onError: (e) => toast.error(e.message),
  });

  // 6. Role (Moderator toggle)
  const roleMutation = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.rpc("admin_set_role", { _user: row.user_id, _role: "moderator", _on: on });
      if (error) throw error;
      return on;
    },
    onSuccess: (on) => {
      toast.success(on ? `Promoted ${row.display_name} to Moderator` : `Removed moderator privileges`);
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const isBanned = detailQuery.data?.banned ?? false;

  return (
    <div className="mt-4 space-y-4 border-t border-border pt-4 text-xs">
      {/* Student Meta Pill Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-1 font-bold ${
            isVip
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {isVip ? `👑 ${currentTier.toUpperCase()} VIP` : "Free Tier"}
        </span>

        {isBanned && (
          <span className="rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30 px-2.5 py-1 font-bold">
            🚫 BANNED
          </span>
        )}

        <span className="text-muted-foreground">User ID: <code className="text-[10px] bg-muted px-1 py-0.5 rounded">{row.user_id}</code></span>
        {detailQuery.data?.joined && (
          <span className="text-muted-foreground">Joined: {new Date(detailQuery.data.joined).toLocaleDateString()}</span>
        )}
      </div>

      {/* GOD MODE CONTROL GRID */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* VIP / Membership Privilege Box */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
            <Crown className="size-4" /> VIP & Premium Master
          </div>
          <p className="text-[11px] text-muted-foreground">
            Bypass all payment gates and grant instant access to Materials and Mock Tests.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button
              size="sm"
              variant={currentTier === "lifetime" ? "default" : "secondary"}
              className="h-7 text-[11px]"
              disabled={vipMutation.isPending}
              onClick={() => vipMutation.mutate("lifetime")}
            >
              Lifetime VIP
            </Button>
            <Button
              size="sm"
              variant={currentTier === "premium" ? "default" : "secondary"}
              className="h-7 text-[11px]"
              disabled={vipMutation.isPending}
              onClick={() => vipMutation.mutate("premium")}
            >
              1-Year Pass
            </Button>
            {isVip && (
              <Button
                size="sm"
                variant="destructive"
                className="h-7 text-[11px]"
                disabled={vipMutation.isPending}
                onClick={() => vipMutation.mutate("free")}
              >
                Revoke VIP
              </Button>
            )}
          </div>
        </div>

        {/* Sparks Gifting Box */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-brand">
            <Sparkles className="size-4" /> Sparks Economy Master
          </div>
          <p className="text-[11px] text-muted-foreground">
            Current balance: <b>{profileQuery.data?.sparks ?? row.sparks ?? 0} ✨</b>. Gift or deduct anytime.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              disabled={sparksMutation.isPending}
              onClick={() => sparksMutation.mutate(100)}
            >
              +100 ✨
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              disabled={sparksMutation.isPending}
              onClick={() => sparksMutation.mutate(500)}
            >
              +500 ✨
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              disabled={sparksMutation.isPending}
              onClick={() => sparksMutation.mutate(1000)}
            >
              +1,000 ✨
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              disabled={sparksMutation.isPending}
              onClick={() => sparksMutation.mutate(5000)}
            >
              +5,000 ✨
            </Button>
          </div>
        </div>
      </div>

      {/* Streak Restorer & Staff Role */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-orange-500">
            <Flame className="size-4" /> Streak Master
          </div>
          <p className="text-[11px] text-muted-foreground">
            Restore broken streak for top performers or reward study marathons.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-[11px]"
              disabled={streakMutation.isPending}
              onClick={() => streakMutation.mutate(7)}
            >
              Set 7 Days 🔥
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-[11px]"
              disabled={streakMutation.isPending}
              onClick={() => streakMutation.mutate(30)}
            >
              Set 30 Days 🔥
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-[11px]"
              disabled={streakMutation.isPending}
              onClick={() => streakMutation.mutate(100)}
            >
              Set 100 Days 🔥
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <Shield className="size-4 text-brand" /> Staff & Security
          </div>
          <p className="text-[11px] text-muted-foreground">
            Promote to Community Moderator or ban from Study Spark.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px]"
              disabled={roleMutation.isPending}
              onClick={() => roleMutation.mutate(true)}
            >
              + Moderator
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-[11px]"
              disabled={roleMutation.isPending}
              onClick={() => roleMutation.mutate(false)}
            >
              − Demote
            </Button>

            {!isBanned ? (
              <Button
                size="sm"
                variant="destructive"
                className="h-7 text-[11px]"
                disabled={modMutation.isPending}
                onClick={async () => {
                  if (await confirm(`Ban ${row.display_name} from Study Spark?`)) {
                    modMutation.mutate("ban");
                  }
                }}
              >
                Ban Student
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-[11px]"
                disabled={modMutation.isPending}
                onClick={() => modMutation.mutate("clear")}
              >
                Unban Student
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Direct Owner Inbox Message */}
      <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
        <p className="font-bold text-[11px] text-foreground flex items-center gap-1.5">
          <Send className="size-3.5 text-brand" /> Direct Owner Message to Student
        </p>
        <div className="flex gap-2">
          <input
            className={`${field} flex-1 text-xs`}
            placeholder={`Send official Study Spark message to ${row.display_name}…`}
            maxLength={600}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!msg.trim() || sendMsg.isPending}
            onClick={() => sendMsg.mutate()}
            className="text-xs"
          >
            Send Message
          </Button>
        </div>
      </div>
    </div>
  );
}
