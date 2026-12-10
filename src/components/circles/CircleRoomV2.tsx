import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, Bubble } from "@/components/AppShell";
import { formatDuration, initials, timeAgo, useIsAdmin, useUser } from "@/lib/auth";
import { useLeaderboard, type Period } from "@/lib/stats";
import { LeaderList, PeriodTabs } from "@/components/Leaderboard";
import { fetchPublicProfiles, withProfiles } from "@/lib/public-profiles";
import { CircleAvatar } from "@/components/CircleAvatar";
import { CircleInvite } from "@/components/CircleInvite";
import { CircleMembership } from "@/components/CircleMembership";
import { CircleStudyHall } from "@/components/studyicon/CircleStudyHall";
import { useSparkEconomyConfig } from "@/lib/spark-orbs";
import { useChatRulesAccepted, ChatRulesModal, useChatModeration } from "@/components/CommunityModeration";
import { useLiveStudyPeers, readLocalRunningStudy } from "@/lib/live-study-presence";
import { resolveCircleVisual } from "./CirclesLobbyV2";
import { Button } from "@/components/ui/button";
import {
  Flame,
  Clock,
  Play,
  Sparkles,
  Coffee,
  MessageCircle,
  Trophy,
  Users,
  Settings,
  Share2,
  Send,
  ShieldCheck,
  Crown,
  HandMetal,
  Target,
  ArrowLeft,
  LayoutGrid,
  List,
  Smile,
  Zap,
  CheckCircle2,
  TrendingUp,
  Award,
  Medal,
} from "lucide-react";

const AI_CIRCLE_AVATARS = [
  "/assets/circles/circle_emblem_1.jpg",
  "/assets/circles/circle_emblem_2.jpg",
];

function getDefaultCircleAvatar(circleId: string) {
  let hash = 0;
  for (let i = 0; i < circleId.length; i++) hash = (hash * 31 + circleId.charCodeAt(i)) | 0;
  return AI_CIRCLE_AVATARS[Math.abs(hash) % AI_CIRCLE_AVATARS.length];
}

type Tab = "desks" | "chat" | "ranking" | "people";

interface Member {
  user_id: string;
  profiles?: {
    display_name?: string | null;
    color?: string | null;
    avatar_url?: string | null;
    focus_layout?: any;
  } | null;
}

export function CircleRoomV2({ circleId }: { circleId: string }) {
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<Tab>("desks");
  const [circleAvatar, setCircleAvatar] = useState<string>(() => {
    if (typeof window === "undefined") return getDefaultCircleAvatar(circleId);
    return localStorage.getItem(`sparkx_circle_avatar_${circleId}`) || getDefaultCircleAvatar(circleId);
  });
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Fetch Circle Metadata
  const circle = useQuery({
    queryKey: ["circle", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, is_official, is_listed, avatar_path, weekly_goal_hours, created_at")
        .eq("id", circleId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch Circle Members
  const membersQuery = useQuery({
    queryKey: ["circle-members", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("group_members")
        .select("user_id")
        .eq("group_id", circleId);
      if (error) throw error;
      return withProfiles(data ?? []);
    },
  });

  const members: Member[] = membersQuery.data ?? [];
  const memberIds = useMemo(() => members.map((m) => m.user_id), [members]);
  const isMember = useMemo(() => !!user && memberIds.includes(user.id), [user, memberIds]);
  const isOwner = !!user && circle.data?.owner_id === user.id;
  const canManage = isOwner || isAdmin;

  // Live studying query
  const liveSessionsQuery = useQuery({
    queryKey: ["circle-live", circleId, memberIds.join(",")],
    enabled: memberIds.length > 0,
    refetchInterval: 15_000,
    queryFn: async () => {
      if (memberIds.length === 0) return [];
      const cutoff = new Date(Date.now() - 45 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("study_sessions")
        .select("user_id, started_at, is_active")
        .in("user_id", memberIds)
        .gte("started_at", cutoff)
        .eq("is_active", true);
      if (error) throw error;
      return data ?? [];
    },
  });

  const livePeers = useLiveStudyPeers();
  const localStudy = readLocalRunningStudy();

  const activeMemberIds = useMemo(() => {
    const set = new Set<string>();
    (liveSessionsQuery.data ?? []).forEach((s) => set.add(s.user_id));
    Object.values(livePeers).forEach((p) => {
      if (memberIds.includes(p.user_id)) set.add(p.user_id);
    });
    if (localStudy?.running && user?.id && memberIds.includes(user.id)) {
      set.add(user.id);
    }
    return set;
  }, [liveSessionsQuery.data, livePeers, localStudy, user, memberIds]);

  // Today and Week stats for circle
  const todayLeaderboard = useLeaderboard("today", memberIds);
  const weekLeaderboard = useLeaderboard("week", memberIds);

  const todayTotalSeconds = useMemo(() => {
    return (todayLeaderboard.data ?? []).reduce((n, r) => n + r.seconds, 0);
  }, [todayLeaderboard.data]);

  const weekTotalSeconds = useMemo(() => {
    return (weekLeaderboard.data ?? []).reduce((n, r) => n + r.seconds, 0);
  }, [weekLeaderboard.data]);

  const theme = resolveCircleVisual(circle.data?.emoji);

  return (
    <AppShell>
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        {/* Back and Navigation Bar */}
        <div className="flex items-center justify-between gap-3 text-xs">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="rounded-2xl font-bold text-muted-foreground hover:text-foreground gap-1.5"
          >
            <Link to="/circles">
              <ArrowLeft className="size-3.5" />
              <span>All Circles</span>
            </Link>
          </Button>

          <div className="flex items-center gap-2">
            {canManage && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="rounded-2xl text-muted-foreground hover:text-foreground size-9 p-0"
                title="Circle Settings"
              >
                <Link to="/circle-settings/$circleId" params={{ circleId }}>
                  <Settings className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Immersive Circle Header Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#12141F] via-[#0E1018] to-[#0A0C13] p-4 sm:p-7 text-white shadow-2xl">
          <div className="absolute -top-20 -right-20 size-72 rounded-full bg-brand/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="relative shrink-0">
                <img
                  src={circleAvatar}
                  alt={circle.data?.name || "Study Circle"}
                  className="size-14 sm:size-20 rounded-2xl sm:rounded-3xl object-cover border-2 border-white/15 shadow-xl bg-black/30"
                />
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setAvatarMenuOpen((v) => !v)}
                    title="Change Circle photo"
                    className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-brand text-white border-2 border-[#0E1018] shadow-md hover:scale-105 transition"
                  >
                    <Sparkles className="size-3" />
                  </button>
                )}
                {avatarMenuOpen && canManage && (
                  <div className="absolute left-0 top-16 sm:top-22 z-50 w-48 rounded-2xl border border-white/15 bg-[#12141F]/95 backdrop-blur-md p-1.5 shadow-2xl space-y-1">
                    <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 transition">
                      <span>📷 Set your own</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const res = typeof reader.result === "string" ? reader.result : "";
                            if (res) {
                              setCircleAvatar(res);
                              localStorage.setItem(`sparkx_circle_avatar_${circleId}`, res);
                              setAvatarMenuOpen(false);
                              toast.success("Circle photo updated");
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = AI_CIRCLE_AVATARS.indexOf(circleAvatar);
                        const next = AI_CIRCLE_AVATARS[(idx + 1) % AI_CIRCLE_AVATARS.length];
                        setCircleAvatar(next);
                        localStorage.setItem(`sparkx_circle_avatar_${circleId}`, next);
                        setAvatarMenuOpen(false);
                        toast.success("Remade Circle photo with AI");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 transition"
                    >
                      <Sparkles className="size-3.5 text-brand" /> Remake with AI
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {circle.data?.name || "Study Circle"}
                  </h1>
                  {circle.data?.is_official && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/20 border border-brand/40 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                      <ShieldCheck className="size-3.5" /> Official Sparks
                    </span>
                  )}
                  {isOwner && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[11px] font-extrabold text-amber-400">
                      <Crown className="size-3" /> Owner
                    </span>
                  )}
                </div>

                <p className="text-xs text-white/70 max-w-xl leading-relaxed">
                  {circle.data?.description || "Synchronous study hall for focused students. Pull up a chair and make today count."}
                </p>

                <div className="flex items-center gap-3 pt-1 text-xs text-white/50 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5 text-white/40" />
                    <span>{members.length} {members.length === 1 ? "student" : "students"}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{activeMemberIds.size} studying now</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-amber-400 font-semibold">
                    <Clock className="size-3.5" />
                    <span>{formatDuration(todayTotalSeconds)} today</span>
                  </span>
                  {weekTotalSeconds > 0 && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-sky-400 font-semibold">
                        <Target className="size-3.5" />
                        <span>{formatDuration(weekTotalSeconds)} this week</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action: Start Focus or Join */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              {isMember ? (
                <Button
                  asChild
                  className="rounded-2xl h-11 px-6 font-display font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white shadow-lg shadow-[#FF5A36]/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Link to="/focus" search={{ circleId }}>
                    <Play className="size-3.5 fill-white" />
                    <span>Take a Desk & Study</span>
                  </Link>
                </Button>
              ) : (
                <CircleMembership
                  circleId={circleId}
                  joined={false}
                  name={circle.data?.name || "Study Circle"}
                  userId={user?.id || ""}
                />
              )}
            </div>
          </div>
        </div>

        {/* 4 Interactive Modern Tabs */}
        <div className="flex gap-1.5 sm:gap-2 overflow-x-auto rounded-2xl bg-card/80 p-1.5 border border-border/80 shadow-sm" role="tablist">
          {[
            { id: "desks", label: "Study Hall Desks", icon: LayoutGrid, count: activeMemberIds.size },
            { id: "chat", label: "Circle Lounge", icon: MessageCircle },
            { id: "ranking", label: "Hall of Fame", icon: Trophy },
            { id: "people", label: "Members", icon: Users, count: members.length },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id as Tab)}
                className={`flex-1 py-2.5 px-3 rounded-xl font-display font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                  active
                    ? "bg-foreground text-background border-foreground shadow-sm"
                    : "text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.label.split(" ")[0]}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      active ? "bg-background text-foreground" : "bg-brand/15 text-brand"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Virtual Study Hall & Live Desks */}
        {tab === "desks" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-lg text-foreground flex items-center gap-2">
                  <Flame className="size-5 text-brand" />
                  <span>Interactive Library Study Hall</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Synchronous study seats. Watch classmates focus in real time and send high-fives.
                </p>
              </div>

              {isMember && (
                <Button
                  asChild
                  size="sm"
                  className="rounded-xl font-bold text-xs bg-brand text-white hover:bg-brand/90"
                >
                  <Link to="/focus" search={{ circleId }}>
                    <Play className="size-3.5 mr-1" /> Sit Down & Focus
                  </Link>
                </Button>
              )}
            </div>

            {/* Embed the rich CircleStudyHall component */}
            <CircleStudyHall
              memberIds={memberIds}
              members={members}
              todayLeaderboard={todayLeaderboard.data ?? []}
            />
          </div>
        )}

        {/* Tab 2: Circle Lounge & Chat */}
        {tab === "chat" && (
          <CircleChatSection circleId={circleId} isMember={isMember} userId={user?.id} circleName={circle.data?.name} />
        )}

        {/* Tab 3: Leaderboard & 3D Podium */}
        {tab === "ranking" && (
          <CircleRankingSection memberIds={memberIds} meId={user?.id} />
        )}

        {/* Tab 4: Members & Roles */}
        {tab === "people" && (
          <CircleMembersSection
            circleId={circleId}
            name={circle.data?.name ?? ""}
            members={members}
            ownerId={circle.data?.owner_id ?? undefined}
            userId={user?.id}
            isMember={isMember}
            canManage={canManage}
          />
        )}
      </div>
    </AppShell>
  );
}

// Subcomponent: Circle Chat Section
function CircleChatSection({ circleId, isMember, userId, circleName }: { circleId: string; isMember: boolean; userId?: string; circleName?: string }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const { accepted: rulesAccepted, loading: rulesLoading, accept: markRulesAccepted } = useChatRulesAccepted(userId);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const messagesQuery = useQuery({
    queryKey: ["messages", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, body, created_at, user_id")
        .eq("group_id", circleId)
        .order("created_at", { ascending: true })
        .limit(80);
      if (error) throw error;
      return withProfiles(data ?? []);
    },
  });

  const postMessage = useMutation({
    mutationFn: async (text: string) => {
      if (!userId || !text.trim()) return;
      const { error } = await supabase.from("messages").insert({
        group_id: circleId,
        user_id: userId,
        body: text.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["messages", circleId] });
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to post message"),
  });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (!rulesAccepted) {
      setShowRulesModal(true);
      return;
    }
    void postMessage.mutateAsync(draft);
  };

  const handleQuickPrompt = (prompt: string) => {
    if (!rulesAccepted) {
      setShowRulesModal(true);
      return;
    }
    void postMessage.mutateAsync(prompt);
  };

  const messages = messagesQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-border/80 bg-card p-5 space-y-4">
        {/* Messages Stream */}
        <div className="h-[420px] overflow-y-auto space-y-3.5 pr-2 scrollbar-thin">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 text-muted-foreground">
              <MessageCircle className="size-10 stroke-1 text-muted-foreground/60" />
              <h4 className="font-display font-bold text-base text-foreground">Quiet Study Lounge</h4>
              <p className="text-xs max-w-sm">
                No chatter yet. Break the ice! Share what subject or chapter you're tackling today.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.user_id === userId;
              return (
                <div key={m.id} className={`flex gap-3 items-start ${isMe ? "flex-row-reverse" : ""}`}>
                  <Bubble
                    label={m.profiles?.display_name}
                    color={m.profiles?.color ?? "brand"}
                    src={m.profiles?.avatar_url ?? undefined}
                    size="sm"
                  />
                  <div className={`space-y-1 max-w-[78%] ${isMe ? "items-end text-right" : ""}`}>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-bold text-foreground">{m.profiles?.display_name || "Student"}</span>
                      <span>•</span>
                      <span>{timeAgo(m.created_at)}</span>
                    </div>
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                        isMe
                          ? "bg-brand text-white rounded-tr-sm shadow-md"
                          : "bg-muted/50 text-foreground rounded-tl-sm border border-border/60"
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Study Conversation Prompts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
          <span className="text-muted-foreground font-bold shrink-0">Quick post:</span>
          {[
            "Starting a 45m deep focus round! ⚡",
            "Taking a quick 5m tea break! ☕",
            "Finished chapter revision! 🎯",
            "Let's conquer this session! 🔥",
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleQuickPrompt(prompt)}
              className="shrink-0 px-3 py-1 rounded-full bg-muted/40 hover:bg-brand/15 hover:text-brand border border-border/60 hover:border-brand/30 text-muted-foreground transition cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message Input Bar */}
        {isMember ? (
          <form onSubmit={send} className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Post a study question, motivation or tip…"
              className="flex-1 rounded-2xl bg-muted/30 border border-border px-4 py-3 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand"
            />
            <Button
              type="submit"
              disabled={postMessage.isPending || !draft.trim()}
              className="rounded-2xl px-5 font-bold text-xs bg-brand text-white hover:bg-brand/90 gap-1.5 cursor-pointer"
            >
              <Send className="size-3.5" />
              <span>Send</span>
            </Button>
          </form>
        ) : (
          <div className="p-3 rounded-2xl bg-muted/30 border border-border text-center text-xs text-muted-foreground">
            Join this circle to participate in chat discussions and share progress.
          </div>
        )}
      </div>

      {showRulesModal && (
        <ChatRulesModal
          onAccept={async () => {
            await markRulesAccepted();
            setShowRulesModal(false);
            if (draft.trim()) void postMessage.mutateAsync(draft);
          }}
          onDecline={() => setShowRulesModal(false)}
        />
      )}
    </div>
  );
}

// Subcomponent: Circle Ranking Section with 3D Olympic Podium
function CircleRankingSection({ memberIds, meId }: { memberIds: string[]; meId?: string }) {
  const [period, setPeriod] = useState<Period>("today");
  const leaderboard = useLeaderboard(period, memberIds);
  const rows = leaderboard.data ?? [];

  const topThree = rows.slice(0, 3);
  const runnerUps = rows.slice(3);

  return (
    <div className="space-y-6">
      {/* Timeframe Switcher */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display font-black text-lg text-foreground flex items-center gap-2">
          <Trophy className="size-5 text-amber-500" />
          <span>Circle Hall of Fame</span>
        </h3>
        <PeriodTabs value={period} onChange={setPeriod} />
      </div>

      {/* 3D Olympic Podium for Top 3 Performers */}
      {rows.length >= 3 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-8 pb-4 max-w-lg mx-auto">
          {/* Silver - 2nd */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              <Bubble label={topThree[1].name} color="accent" size="lg" />
              <div className="absolute -top-3 -right-2 size-6 rounded-full bg-slate-300 border-2 border-card flex items-center justify-center text-xs font-black text-slate-800 shadow">
                2
              </div>
            </div>
            <p className="font-display font-bold text-xs text-foreground truncate max-w-[100px] text-center">
              {topThree[1].name}
            </p>
            <p className="font-mono text-[11px] font-extrabold text-muted-foreground mt-0.5">
              {formatDuration(topThree[1].seconds)}
            </p>
            <div className="w-full h-24 rounded-t-2xl bg-gradient-to-t from-slate-400/20 to-slate-300/10 border-t-2 border-slate-300/40 flex items-center justify-center font-display font-black text-slate-400 text-lg shadow-sm mt-2">
              🥈 2nd
            </div>
          </div>

          {/* Gold - 1st (Elevated) */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              <Crown className="size-6 text-amber-400 absolute -top-6 left-1/2 -translate-x-1/2 animate-bounce" />
              <div className="p-1 rounded-full bg-gradient-to-tr from-amber-400 to-amber-200">
                <Bubble label={topThree[0].name} color="brand" size="lg" />
              </div>
              <div className="absolute -top-3 -right-2 size-6 rounded-full bg-amber-400 border-2 border-card flex items-center justify-center text-xs font-black text-amber-950 shadow">
                1
              </div>
            </div>
            <p className="font-display font-black text-sm text-foreground truncate max-w-[120px] text-center">
              {topThree[0].name}
            </p>
            <p className="font-mono text-xs font-extrabold text-amber-500 mt-0.5">
              {formatDuration(topThree[0].seconds)}
            </p>
            <div className="w-full h-32 rounded-t-2xl bg-gradient-to-t from-amber-500/25 to-amber-300/15 border-t-2 border-amber-400/60 flex items-center justify-center font-display font-black text-amber-400 text-xl shadow-md mt-2">
              🥇 1st
            </div>
          </div>

          {/* Bronze - 3rd */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              <Bubble label={topThree[2].name} color="mint" size="lg" />
              <div className="absolute -top-3 -right-2 size-6 rounded-full bg-amber-700 border-2 border-card flex items-center justify-center text-xs font-black text-white shadow">
                3
              </div>
            </div>
            <p className="font-display font-bold text-xs text-foreground truncate max-w-[100px] text-center">
              {topThree[2].name}
            </p>
            <p className="font-mono text-[11px] font-extrabold text-muted-foreground mt-0.5">
              {formatDuration(topThree[2].seconds)}
            </p>
            <div className="w-full h-18 rounded-t-2xl bg-gradient-to-t from-amber-700/20 to-amber-600/10 border-t-2 border-amber-700/40 flex items-center justify-center font-display font-black text-amber-700 text-base shadow-sm mt-2">
              🥉 3rd
            </div>
          </div>
        </div>
      )}

      {/* Full Ranked Table */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          Full Circle Standings ({period})
        </h4>
        <LeaderList rows={rows} meId={meId} />
      </div>
    </div>
  );
}

// Subcomponent: Circle Members Section
function CircleMembersSection({
  circleId,
  name,
  members,
  ownerId,
  userId,
  isMember,
  canManage,
}: {
  circleId: string;
  name: string;
  members: Member[];
  ownerId?: string;
  userId?: string;
  isMember: boolean;
  canManage: boolean;
}) {
  const [showInvite, setShowInvite] = useState(false);
  const ids = members.map((m) => m.user_id);
  const today = useLeaderboard("today", ids);
  const secs = new Map((today.data ?? []).map((r) => [r.userId, r.seconds]));
  const sorted = [...members].sort((a, b) => (secs.get(b.user_id) ?? 0) - (secs.get(a.user_id) ?? 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-muted-foreground" />
          <h3 className="font-display font-bold text-sm text-foreground">
            Members
          </h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {members.length}
          </span>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowInvite((v) => !v)}
            className="rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition"
          >
            {showInvite ? "Hide invite" : "Invite link / QR"}
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/70 divide-y divide-border/40 overflow-hidden">
        {sorted.map((m) => {
          const isTheOwner = m.user_id === ownerId;
          const isMe = m.user_id === userId;
          const todaySecs = secs.get(m.user_id) ?? 0;

          return (
            <div key={m.user_id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/30 transition">
              <div className="flex items-center gap-3 min-w-0">
                <Bubble
                  label={m.profiles?.display_name}
                  color={m.profiles?.color ?? "brand"}
                  src={m.profiles?.avatar_url ?? undefined}
                  size="sm"
                />
                <div className="min-w-0 flex items-center gap-2">
                  <p className="font-medium text-sm text-foreground truncate">
                    {m.profiles?.display_name || "Student"}
                  </p>
                  {isTheOwner && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 text-amber-500 px-1.5 py-0.5 text-[10px] font-bold">
                      <Crown className="size-2.5" /> Owner
                    </span>
                  )}
                  {isMe && (
                    <span className="rounded-full bg-brand/10 text-brand px-1.5 py-0.5 text-[10px] font-bold">
                      You
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {formatDuration(todaySecs)}
              </span>
            </div>
          );
        })}
      </div>

      {canManage && showInvite && (
        <div className="rounded-2xl border border-border/60 bg-card/70 p-4">
          <CircleInvite circleId={circleId} />
        </div>
      )}
    </div>
  );
}
