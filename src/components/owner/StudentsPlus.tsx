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
  Mail,
  Copy,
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
  email?: string | null;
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

  // Query emails from /api/admin-users, admin_get_user_emails RPC, and profiles fallback
  const emailQuery = useQuery({
    queryKey: ["owner-user-emails"],
    queryFn: async () => {
      const emailMap: Record<string, string> = {};

      // 1. Fetch from /api/admin-users endpoint
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) {
          const res = await fetch("/api/admin-users", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const json = await res.json();
            if (json.users && typeof json.users === "object") {
              Object.assign(emailMap, json.users);
            }
          }
        }
      } catch (e) {
        console.warn("[StudentsPlus] /api/admin-users lookup warning:", e);
      }

      // 2. Fetch from admin_get_user_emails RPC if available
      try {
        const { data: rpcEmails } = await (supabase.rpc as any)("admin_get_user_emails");
        if (Array.isArray(rpcEmails)) {
          for (const item of rpcEmails) {
            if (item?.user_id && item?.email && !emailMap[item.user_id]) {
              emailMap[item.user_id] = item.email;
            }
          }
        }
      } catch {
        // RPC might not be deployed yet
      }

      // 3. Fallback: Query profiles for any recorded account_email in focus_layout
      try {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, focus_layout");
        if (Array.isArray(profiles)) {
          for (const p of profiles) {
            if (!p?.id || emailMap[p.id]) continue;
            const fl = p.focus_layout as Record<string, any> | null;
            const email = fl?.account_email || fl?.email || fl?._email;
            if (typeof email === "string" && email.includes("@")) {
              emailMap[p.id] = email;
            }
          }
        }
      } catch {
        // safe to ignore
      }

      return emailMap;
    },
    staleTime: 60_000,
  });

  const emailMap = emailQuery.data || {};

  // Global VIP Grants query from app_config for fast, 100% reliable VIP status
  const vipGrantsQuery = useQuery({
    queryKey: ["app-config-vip-grants"],
    queryFn: async () => {
      try {
        const { data } = await supabase
          .from("app_config")
          .select("key, value")
          .eq("key", "vip_grants")
          .maybeSingle();
        return (data?.value && typeof data.value === "object" ? data.value : {}) as Record<
          string,
          { tier: "lifetime" | "premium"; expiresAt: string | null; grantedAt?: string; display_name?: string }
        >;
      } catch {
        return {};
      }
    },
    staleTime: 5_000,
  });

  const vipGrants = vipGrantsQuery.data || {};

  // Quick 1-click VIP mutation directly from the student row
  const quickVipMutation = useMutation({
    onMutate: async ({ userId, displayName, tier }: { userId: string; displayName: string; tier: "lifetime" | "premium" | "free" }) => {
      await qc.cancelQueries({ queryKey: ["app-config-vip-grants"] });
      const previous = qc.getQueryData<Record<string, any>>(["app-config-vip-grants"]);
      qc.setQueryData<Record<string, any>>(["app-config-vip-grants"], (old) => {
        const copy = { ...(old || {}) };
        if (tier === "free") {
          delete copy[userId];
        } else {
          copy[userId] = {
            tier,
            expiresAt: tier === "premium" ? new Date(Date.now() + 365 * DAY).toISOString() : null,
            grantedAt: new Date().toISOString(),
            display_name: displayName,
          };
        }
        return copy;
      });
      return { previous };
    },
    mutationFn: async ({ userId, displayName, tier }: { userId: string; displayName: string; tier: "lifetime" | "premium" | "free" }) => {
      const expiresAt = tier === "premium" ? new Date(Date.now() + 365 * DAY).toISOString() : null;

      // 1. Direct app_config upsert
      const { data: currentCfg } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("key", "vip_grants")
        .maybeSingle();

      const map = (currentCfg?.value && typeof currentCfg.value === "object"
        ? { ...currentCfg.value }
        : {}) as Record<string, any>;

      if (tier === "free") {
        delete map[userId];
      } else {
        map[userId] = {
          tier,
          expiresAt,
          grantedAt: new Date().toISOString(),
          display_name: displayName,
        };
      }

      const { error: upsertErr } = await supabase.from("app_config").upsert(
        { key: "vip_grants", value: map, updated_at: new Date().toISOString() },
        { onConflict: "key" }
      );
      if (upsertErr) throw upsertErr;

      // 2. Server admin endpoint with service_role to update profile focus_layout
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) {
          await fetch("/api/admin-users", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              action: tier === "free" ? "revoke_vip" : "set_vip",
              userId,
              tier,
              days: 365,
            }),
          });
        }
      } catch {}

      return { userId, displayName, tier };
    },
    onSuccess: ({ displayName, tier }) => {
      toast.success(
        tier === "free"
          ? `${displayName} reverted to Free Tier (VIP Revoked)`
          : `🎉 VIP (${tier.toUpperCase()}) Granted to ${displayName}!`
      );
      void qc.invalidateQueries({ queryKey: ["app-config-vip-grants"] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
    },
    onError: (err: any, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(["app-config-vip-grants"], context.previous);
      }
      toast.error(err?.message || "Failed to update VIP status");
    },
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "today" | "inactive" | "active">("all");
  const [sort, setSort] = useState<"today" | "week" | "total" | "sparks" | "recent">("today");
  const [openUser, setOpenUser] = useState<string | null>(null);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    const list = (q.data ?? [])
      .map((r) => ({
        ...r,
        email: emailMap[r.user_id] || r.email || null,
      }))
      .filter((r) => {
        const matchSearch =
          !s ||
          (r.display_name || "").toLowerCase().includes(s) ||
          (r.exam_choice || "").toLowerCase().includes(s) ||
          (r.email || "").toLowerCase().includes(s) ||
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
  }, [q.data, emailMap, search, filter, sort]);

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const text = [
      "User ID,Name,Email,Exam,Last Studied,Today Seconds,Week Seconds,Total Seconds,Sparks",
      ...rows.map((r) =>
        [r.user_id, r.display_name, r.email ?? "", r.exam_choice, r.last_studied ?? "", r.today_seconds, r.week_seconds, r.total_seconds, r.sparks]
          .map(esc)
          .join(",")
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8;" }));
    a.download = `study-spark-students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast.success("CSV export downloaded with emails");
  }

  function exportJson() {
    const jsonStr = JSON.stringify(rows, null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([jsonStr], { type: "application/json" }));
    a.download = `study-spark-students-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast.success("JSON export downloaded with emails");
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
            placeholder="Search student, email, exam or ID..."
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
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-bold text-sm text-foreground">{r.display_name || "Unnamed Student"}</p>
                    <span className="rounded-full bg-brand/10 border border-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand">
                      {r.exam_choice || "General"}
                    </span>
                    {vipGrants[r.user_id] && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        <Crown className="size-3 text-amber-500 shrink-0" />
                        <span>{vipGrants[r.user_id].tier === "lifetime" ? "VIP Lifetime" : "VIP Pro"}</span>
                      </span>
                    )}
                    {r.email && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                        <Mail className="size-3 text-sky-500 shrink-0" />
                        <span className="max-w-[210px] sm:max-w-xs truncate">{r.email}</span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                    <span>{r.last_studied ? `Active ${timeAgo(r.last_studied)} ago` : "Not studied yet"}</span>
                    {r.email && (
                      <div className="flex items-center gap-2.5">
                        <a
                          href={`mailto:${r.email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                          title={`Compose email to ${r.email}`}
                        >
                          <Send className="size-3" />
                          <span>Email</span>
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(r.email!);
                            toast.success(`Copied ${r.email} to clipboard!`);
                          }}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium transition-colors"
                          title="Copy email address"
                        >
                          <Copy className="size-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right text-xs tabular-nums shrink-0">
                  <div>
                    <p className="font-extrabold text-foreground">Today {formatDuration(Number(r.today_seconds))}</p>
                    <p className="text-muted-foreground">Week {formatDuration(Number(r.week_seconds))}</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 font-black text-amber-600 dark:text-amber-400">
                    {r.sparks || 0} ✨
                  </div>

                  {/* 1-Click Quick VIP Action Button on Student Row */}
                  {vipGrants[r.user_id] ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={quickVipMutation.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        quickVipMutation.mutate({ userId: r.user_id, displayName: r.display_name, tier: "free" });
                      }}
                      className="h-7 text-[11px] font-extrabold text-rose-600 dark:text-rose-400 border-rose-500/40 hover:bg-rose-500/10 px-2.5 rounded-xl cursor-pointer"
                      title="1-Click Revoke VIP"
                    >
                      Revoke VIP
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={quickVipMutation.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        quickVipMutation.mutate({ userId: r.user_id, displayName: r.display_name, tier: "premium" });
                      }}
                      className="h-7 text-[11px] font-extrabold text-amber-600 dark:text-amber-400 border-amber-500/40 hover:bg-amber-500/10 px-2.5 rounded-xl cursor-pointer"
                      title="1-Click Grant 1-Year VIP"
                    >
                      <Crown className="size-3 mr-1 text-amber-500" /> +VIP
                    </Button>
                  )}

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

  // 1. Fetch Profile (safe column selection, avoiding non-existent columns)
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

  // Global VIP Grants lookup for instant sync
  const vipGrantsQuery = useQuery({
    queryKey: ["app-config-vip-grants"],
    queryFn: async () => {
      try {
        const { data } = await supabase
          .from("app_config")
          .select("key, value")
          .eq("key", "vip_grants")
          .maybeSingle();
        return (data?.value && typeof data.value === "object" ? data.value : {}) as Record<
          string,
          { tier: "lifetime" | "premium"; expiresAt: string | null; grantedAt?: string; display_name?: string }
        >;
      } catch {
        return {};
      }
    },
    staleTime: 5_000,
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

  const vipGrants = vipGrantsQuery.data || {};
  const userGrant = vipGrants[row.user_id];
  const profData = profileQuery.data as any;
  const fl = (profData?.focus_layout as Record<string, any>) || {};
  const isGranted = Boolean(userGrant && (userGrant.tier === "premium" || userGrant.tier === "lifetime"));
  const isKeyActive = Boolean(
    !userGrant &&
    fl.premium_tier === "premium" &&
    fl.premium_key_id &&
    !fl.vip_revoked_at &&
    (!fl.premium_expires_at || new Date(fl.premium_expires_at).getTime() > Date.now())
  );
  const isVip = isGranted || isKeyActive;
  const currentTier: "lifetime" | "premium" | "free" = isGranted ? userGrant!.tier : isKeyActive ? "premium" : "free";
  const isBanned = detailQuery.data?.banned ?? false;

  // A. VIP Mutation (guaranteed dual-layer: app_config.vip_grants + server admin endpoint + profile focus_layout)
  const vipMutation = useMutation({
    onMutate: async (tier: "lifetime" | "premium" | "free") => {
      await qc.cancelQueries({ queryKey: ["app-config-vip-grants"] });
      const previous = qc.getQueryData<Record<string, any>>(["app-config-vip-grants"]);
      qc.setQueryData<Record<string, any>>(["app-config-vip-grants"], (old) => {
        const copy = { ...(old || {}) };
        if (tier === "free") {
          delete copy[row.user_id];
        } else {
          copy[row.user_id] = {
            tier,
            expiresAt: tier === "premium" ? new Date(Date.now() + 365 * DAY).toISOString() : null,
            grantedAt: new Date().toISOString(),
            display_name: row.display_name,
          };
        }
        return copy;
      });
      return { previous };
    },
    onError: (err: any, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(["app-config-vip-grants"], context.previous);
      }
      toast.error(err?.message || "Failed to update VIP status");
    },
    mutationFn: async (tier: "lifetime" | "premium" | "free") => {
      const expiresAt = tier === "premium" ? new Date(Date.now() + 365 * DAY).toISOString() : null;

      // 1. Authoritative: Update app_config.vip_grants directly
      try {
        const { data: currentCfg } = await supabase
          .from("app_config")
          .select("key, value")
          .eq("key", "vip_grants")
          .maybeSingle();

        const currentMap = (currentCfg?.value && typeof currentCfg.value === "object"
          ? { ...currentCfg.value }
          : {}) as Record<string, any>;

        if (tier === "free") {
          delete currentMap[row.user_id];
        } else {
          currentMap[row.user_id] = {
            tier,
            expiresAt,
            grantedAt: new Date().toISOString(),
            display_name: row.display_name,
          };
        }

        const { error: upsertErr } = await supabase.from("app_config").upsert(
          {
            key: "vip_grants",
            value: currentMap,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

        if (upsertErr) throw upsertErr;
      } catch (appCfgErr) {
        console.warn("[StudentsPlus] app_config direct update error:", appCfgErr);
        throw appCfgErr;
      }

      // 2. Also invoke /api/admin-users server endpoint with auth token
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) {
          await fetch("/api/admin-users", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              action: tier === "free" ? "revoke_vip" : "set_vip",
              userId: row.user_id,
              tier,
              days: 365,
            }),
          });
        }
      } catch (err) {
        console.warn("[StudentsPlus] Admin API notice:", err);
      }

      // 3. Best-effort update to student's focus_layout
      try {
        const nextFl: Record<string, any> = { ...fl };
        if (tier === "free") {
          nextFl.premium_tier = "free";
          nextFl.premium_expires_at = null;
          delete nextFl.premium_key_id;
          delete nextFl.premium_key_hash;
        } else {
          nextFl.premium_tier = tier;
          nextFl.premium_expires_at = expiresAt;
        }
        nextFl.vip_updated_at = new Date().toISOString();
        await supabase
          .from("profiles")
          .update({ focus_layout: nextFl as any })
          .eq("id", row.user_id);
      } catch {}

      return tier;
    },
    onSuccess: (tier) => {
      toast.success(
        tier === "free"
          ? `${row.display_name} reverted to Free Tier (VIP Revoked)`
          : `🎉 ${tier.toUpperCase()} VIP Granted to ${row.display_name}!`
      );
      void qc.invalidateQueries({ queryKey: ["app-config-vip-grants"] });
      void qc.invalidateQueries({ queryKey: ["student-full-profile", row.user_id] });
      void qc.invalidateQueries({ queryKey: ["owner-users"] });
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
      onUpdate();
    },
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

  const effectiveEmail = row.email || (fl.account_email as string) || (fl.email as string) || null;

  return (
    <div className="mt-3.5 pt-3.5 border-t border-border space-y-4">
      {/* Student Contact & Direct Outreach Box */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/40 p-3 rounded-2xl border border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="rounded-xl bg-sky-500/15 border border-sky-500/30 p-2 text-sky-600 dark:text-sky-400 shrink-0">
            <Mail className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Student Email:</span>
              {effectiveEmail ? (
                <span className="font-bold text-xs text-foreground truncate select-all">{effectiveEmail}</span>
              ) : (
                <span className="text-xs text-muted-foreground italic">No email on record</span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground font-mono truncate">User ID: {row.user_id}</p>
          </div>
        </div>

        {effectiveEmail && (
          <div className="flex items-center gap-2">
            <a
              href={`mailto:${effectiveEmail}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-brand-foreground hover:opacity-90 shadow-sm transition-opacity"
            >
              <Send className="size-3.5" /> Send Direct Email
            </a>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-medium"
              onClick={() => {
                navigator.clipboard.writeText(effectiveEmail);
                toast.success(`Copied ${effectiveEmail} to clipboard!`);
              }}
            >
              <Copy className="size-3.5 mr-1" /> Copy Email
            </Button>
          </div>
        )}
      </div>

      {/* Quick Action Pills: VIP Management & Moderation */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-card p-3 rounded-2xl border border-border">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">VIP Tier:</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
              isVip ? "bg-amber-500/20 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"
            }`}
          >
            {currentTier === "lifetime" ? "👑 Lifetime VIP" : currentTier === "premium" ? "⭐ 1-Year VIP" : "Free"}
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

          {/* Revoke / Reject VIP button: always accessible when student is VIP or to force-reset */}
          {isVip ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={vipMutation.isPending}
              onClick={() => vipMutation.mutate("free")}
              className="h-7 text-xs font-bold"
              title="Immediately remove VIP privileges and revert student to standard Free Tier"
            >
              ✕ Reject / Revoke VIP
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              disabled={vipMutation.isPending}
              onClick={() => vipMutation.mutate("free")}
              className="h-7 text-xs text-muted-foreground hover:text-foreground"
              title="Ensure account is set to standard free tier"
            >
              Reset to Free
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
