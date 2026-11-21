import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Flame, Play, LayoutGrid, List, Sparkles, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { formatDuration, initials, useUser } from "@/lib/auth";
import { Bubble } from "@/components/AppShell";
import { CircleDeskCard, type CircleDeskMember } from "./CircleDeskCard";
import { StudyiconRenderer } from "./StudyiconRenderer";
import { resolveStudyiconState } from "./StudyiconModels";
import { useSparkEconomyConfig } from "@/lib/spark-orbs";
import {
  useLiveStudyPeers,
  readLocalRunningStudy,
  readCachedStudyiconModel,
  onStudyStateChanged,
} from "@/lib/live-study-presence";

type Member = {
  user_id: string;
  profiles?: {
    display_name?: string | null;
    color?: string | null;
    avatar_url?: string | null;
    focus_layout?: any;
  } | null;
};

export function CircleStudyHall({
  memberIds,
  members,
  todayLeaderboard,
}: {
  memberIds: string[];
  members: Member[];
  todayLeaderboard: Array<{ userId: string; seconds: number; name: string }>;
}) {
  const { user } = useUser();
  const { config: economyConfig } = useSparkEconomyConfig();
  const livePeers = useLiveStudyPeers();
  const [viewMode, setViewMode] = useState<"desks" | "list">("desks");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    const off = onStudyStateChanged(() => setNow(Date.now()));
    return () => {
      clearInterval(id);
      off();
    };
  }, []);

  // Fetch equipped Spark Avatars for circle members (via RPC if present + profiles table fallback)
  const studyiconModelsQuery = useQuery({
    queryKey: ["circle-studyicon-models", memberIds.join(","), user?.id],
    enabled: memberIds.length > 0 && economyConfig.avatar_enabled,
    staleTime: 20_000,
    queryFn: async () => {
      const modelMap = new Map<string, string>();

      // 1. Safe SECURITY DEFINER RPC (reads only studyicon_model across members if deployed)
      try {
        const { data: rpcRows } = await supabase.rpc("get_circle_studyicons" as any, {
          _user_ids: memberIds,
        });
        if (Array.isArray(rpcRows)) {
          for (const row of rpcRows as Array<{ user_id?: string; studyicon_model?: string }>) {
            if (row.user_id && row.studyicon_model) {
              modelMap.set(row.user_id, row.studyicon_model);
            }
          }
        }
      } catch {}

      // 2. Fallback / supplement via profiles table (returns own row + any RLS-visible rows)
      try {
        const { data: profRows } = await supabase
          .from("profiles")
          .select("id, focus_layout")
          .in("id", memberIds);
        for (const row of profRows ?? []) {
          if (!row?.id || modelMap.has(row.id)) continue;
          const layout = row.focus_layout as Record<string, any> | null;
          const equipped =
            (layout?.["studyicon_model"] as string | undefined) ||
            (layout?.["avatar_config"]?.["model"] as string | undefined);
          if (equipped) modelMap.set(row.id, equipped);
        }
      } catch {}

      return modelMap;
    },
  });

  // Fetch live active sessions for circle members from database (with graceful fallback)
  const liveQuery = useQuery({
    queryKey: ["circle-live-study", memberIds.join(",")],
    enabled: memberIds.length > 0,
    refetchInterval: 15_000,
    queryFn: async () => {
      try {
        const { data, error } = await supabase.rpc("live_focus_sessions");
        if (error || !Array.isArray(data)) return [];
        const rows = data.filter((r) => memberIds.includes(r.user_id));
        const p = await fetchPublicProfiles(rows.map((r) => r.user_id));
        return rows.map((r) => ({
          ...r,
          name: p.get(r.user_id)?.display_name ?? "Student",
        }));
      } catch {
        return [];
      }
    },
  });

  const liveMap = new Map((liveQuery.data ?? []).map((r) => [r.user_id, r]));
  const todayMap = new Map((todayLeaderboard ?? []).map((r) => [r.userId, r.seconds]));
  const localRunning = readLocalRunningStudy();

  // Build list of circle desk members
  const deskMembers: CircleDeskMember[] = members.map((m) => {
    const dbLive = liveMap.get(m.user_id);
    const realtimePeer = livePeers[m.user_id];
    const isSelfRunning = Boolean(user?.id && m.user_id === user.id && localRunning?.running);
    const isStudying = Boolean(dbLive || realtimePeer || isSelfRunning);

    const startedMs = realtimePeer?.started_at
      ? realtimePeer.started_at
      : dbLive
      ? Date.parse(dbLive.started_at)
      : isSelfRunning && localRunning
      ? localRunning.started_at
      : now;

    const todaySec = todayMap.get(m.user_id) ?? 0;
    const elapsedMin = isStudying ? Math.max(0, Math.floor((now - startedMs) / 60000)) : 0;

    // Resolve equipped Spark Avatar from: Realtime peer -> RPC/profiles query -> member layout -> self local cache -> default
    const layout = (m.profiles as any)?.focus_layout;
    const selfCached = user?.id && m.user_id === user.id ? readCachedStudyiconModel(user.id) : undefined;
    const equippedModel =
      realtimePeer?.studyicon_model ||
      studyiconModelsQuery.data?.get(m.user_id) ||
      layout?.studyicon_model ||
      layout?.avatar_config?.model ||
      selfCached ||
      "mochi_cat";

    const subjectLabel =
      realtimePeer?.subject ||
      (isSelfRunning && localRunning ? localRunning.subject : undefined) ||
      dbLive?.subject;

    return {
      user_id: m.user_id,
      display_name: m.profiles?.display_name || "Student",
      avatar_url: m.profiles?.avatar_url,
      color: m.profiles?.color,
      studyicon_model: equippedModel,
      isStudying,
      subject: subjectLabel,
      sessionMinutes: elapsedMin,
      todaySeconds: todaySec,
    };
  });

  // Sort: Active studying members first, then by today's study duration
  deskMembers.sort((a, b) => {
    if (a.isStudying && !b.isStudying) return -1;
    if (!a.isStudying && b.isStudying) return 1;
    return (b.todaySeconds ?? 0) - (a.todaySeconds ?? 0);
  });

  const activeCount = deskMembers.filter((m) => m.isStudying).length;
  const avatarEnabled = economyConfig.avatar_enabled;
  const effectiveViewMode = avatarEnabled ? viewMode : "list";

  if (!economyConfig.study_hall_enabled) {
    return null;
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-card p-4 sm:p-5 shadow-sm ring-1 ring-border/60 space-y-4">
      {/* ── Header Ribbon ────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-brand/15 text-brand shadow-xs">
              <Flame className="size-4 text-brand animate-pulse" />
            </span>
            <h2 className="font-display text-base font-black text-foreground">
              {avatarEnabled ? "Circle Study Hall Desks" : "Circle Live Study Hall"}
            </h2>
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-black text-brand">
              {activeCount} Studying Now
            </span>
          </div>
          <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
            {avatarEnabled
              ? "Realtime study desks & Spark Avatars for members of this circle"
              : "Realtime study activity for members of this circle"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle: Desks vs List (only shown when Spark Avatars are active) */}
          {avatarEnabled && (
            <div className="flex items-center p-0.5 rounded-xl bg-muted border border-border/60 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("desks")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition ${
                  viewMode === "desks"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="size-3.5" /> Desks
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="size-3.5" /> List
              </button>
            </div>
          )}

          <Button
            asChild
            size="sm"
            className="rounded-xl font-bold text-xs bg-brand text-brand-foreground hover:opacity-90 shadow-sm active:scale-95"
          >
            <Link to="/focus">
              <Play className="size-3 mr-1" /> Start Study
            </Link>
          </Button>
        </div>
      </div>

      {/* ── Content: Desks Grid or List ──────────────────────── */}
      {deskMembers.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border/80 bg-muted/20 p-6 text-center">
          <p className="text-xs font-bold text-muted-foreground">
            No members in this circle yet.
          </p>
        </div>
      ) : effectiveViewMode === "desks" ? (
        /* Visual Study Desks Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {deskMembers.map((member) => (
            <CircleDeskCard key={member.user_id} member={member} />
          ))}
        </div>
      ) : (
        /* Classic List View */
        <div className="space-y-2">
          {deskMembers.map((member) => {
            const sessionClock = member.sessionMinutes
              ? member.sessionMinutes >= 60
                ? `${Math.floor(member.sessionMinutes / 60)}h ${member.sessionMinutes % 60}m`
                : `${member.sessionMinutes}m`
              : null;

            return (
              <div
                key={member.user_id}
                className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-card hover:border-brand/40 transition gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    {avatarEnabled ? (
                      <div className="size-10 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-center overflow-hidden">
                        {(() => {
                          const totalSec =
                            (member.todaySeconds ?? 0) +
                            (member.isStudying ? (member.sessionMinutes ?? 0) * 60 : 0);
                          return (
                            <StudyiconRenderer
                              modelId={member.studyicon_model}
                              pose={resolveStudyiconState(member.isStudying, totalSec).pose}
                              todaySeconds={totalSec}
                              size="mini"
                              className="w-full h-full"
                            />
                          );
                        })()}
                      </div>
                    ) : (
                      <Bubble
                        label={member.display_name}
                        color={member.color ?? "brand"}
                        src={member.avatar_url}
                        size="sm"
                      />
                    )}
                    {member.isStudying && (
                      <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card animate-pulse" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-foreground truncate">
                      {member.display_name}
                    </p>
                    <span className="text-[10px] text-muted-foreground font-semibold">
                      {member.isStudying ? `📚 ${member.subject || "Studying"}` : "☕ Away"}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {member.isStudying ? (
                    <span className="font-mono text-xs font-black text-brand flex items-center gap-1 justify-end">
                      <Flame className="size-3 fill-brand text-brand" />
                      {sessionClock}
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-muted-foreground">
                      {member.todaySeconds ? formatDuration(member.todaySeconds) : "0m"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
