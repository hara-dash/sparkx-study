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

interface FloatingHighFive {
  id: string;
  x: number;
  y: number;
  emoji: string;
}

export function CircleRoomV2({ circleId }: { circleId: string }) {
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<Tab>("desks");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [floatingParticles, setFloatingParticles] = useState<FloatingHighFive[]>([]);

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

  const goalHours = circle.data?.weekly_goal_hours || 25;
  const goalProgressPct = Math.min(100, Math.round((weekTotalSeconds / (goalHours * 3600)) * 100));

  // Trigger floating high-five particle
  const triggerHighFive = (e: React.MouseEvent, targetName: string) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const emojis = ["✋", "🔥", "⚡", "👏", "🚀", "💪"];
    const id = `${Date.now()}-${Math.random()}`;
    const newParticle: FloatingHighFive = {
      id,
      x: rect.left + rect.width / 2,
      y: rect.top,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    };
    setFloatingParticles((prev) => [...prev, newParticle]);
    setTimeout(() => {
      setFloatingParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1500);
    toast.success(`High-five sent to ${targetName}! Keep up the momentum! 🔥`);
  };

  return (
    <AppShell>
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        {/* Floating Celebration Particles */}
        <div className="fixed inset-0 pointer-events-none z-50">
          <AnimatePresence>
            {floatingParticles.map((particle) => (
              <motion.div
                key={particle.id}
                initial={{ opacity: 1, scale: 0.8, x: particle.x - 16, y: particle.y }}
                animate={{ opacity: 0, scale: 1.8, y: particle.y - 120, x: particle.x - 16 + (Math.random() * 60 - 30) }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                className="absolute text-3xl drop-shadow-md select-none"
              >
                {particle.emoji}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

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
            <CircleInvite circleId={circleId} />

            {canManage && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="rounded-2xl text-muted-foreground hover:text-foreground size-9 p-0"
              >
                <Link to="/circle-settings/$circleId" params={{ circleId }}>
                  <Settings className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Immersive Circle Header Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#12141F] via-[#0E1018] to-[#0A0C13] p-6 sm:p-7 text-white shadow-2xl">
          <div className="absolute -top-20 -right-20 size-72 rounded-full bg-brand/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="size-16 sm:size-20 rounded-3xl bg-gradient-to-br from-brand/20 to-amber-500/10 border-2 border-brand/30 flex items-center justify-center text-3xl sm:text-4xl shadow-xl shrink-0">
                {circle.data?.emoji || "⚡"}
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
                    <span>{activeMemberIds.size} studying right now</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-amber-400 font-semibold">
                    <Clock className="size-3.5" />
                    <span>{formatDuration(todayTotalSeconds)} today</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action: Start Focus or Join */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              {isMember ? (
                <Button
                  asChild
                  className="rounded-2xl h-12 px-6 font-display font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white shadow-lg shadow-[#FF5A36]/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Link to="/focus" search={{ circleId }}>
                    <Play className="size-4 fill-white" />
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

          {/* Weekly Goal Progress Bar */}
          <div className="mt-6 pt-5 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white/70 flex items-center gap-1.5">
                <Target className="size-3.5 text-brand" />
                <span>Circle Weekly Study Target</span>
              </span>
              <span className="font-mono text-white/90 font-bold">
                {formatDuration(weekTotalSeconds)} / {goalHours}h ({goalProgressPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden p-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${goalProgressPct}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-[#FF5A36] via-amber-400 to-emerald-400 rounded-full"
              />
            </div>
          </div>
        </div>

        {/* 4 Interactive Modern Tabs */}
        <div className="flex gap-2 rounded-2xl bg-card/80 p-1.5 border border-border/80 shadow-sm" role="tablist">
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
  const ids = members.map((m) => m.user_id);
  const today = useLeaderboard("today", ids);
  const secs = new Map((today.data ?? []).map((r) => [r.userId, r.seconds]));
  const sorted = [...members].sort((a, b) => (secs.get(b.user_id) ?? 0) - (secs.get(a.user_id) ?? 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-black text-lg text-foreground flex items-center gap-2">
            <Users className="size-5 text-brand" />
            <span>Circle Members Roster</span>
          </h3>
          <p className="text-xs text-muted-foreground">
            {members.length} {members.length === 1 ? "student" : "students"} studying together in this circle.
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-border/80 bg-card divide-y divide-border/60 overflow-hidden shadow-sm">
        {sorted.map((m) => {
          const isTheOwner = m.user_id === ownerId;
          const isMe = m.user_id === userId;
          const todaySecs = secs.get(m.user_id) ?? 0;

          return (
            <div key={m.user_id} className="flex items-center justify-between p-4 hover:bg-muted/20 transition">
              <div className="flex items-center gap-3 min-w-0">
                <Bubble
                  label={m.profiles?.display_name}
                  color={m.profiles?.color ?? "brand"}
                  src={m.profiles?.avatar_url ?? undefined}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-display font-bold text-sm text-foreground truncate">
                      {m.profiles?.display_name || "Student"}
                    </p>
                    {isTheOwner && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 px-2 py-0.2 text-[10px] font-black uppercase">
                        <Crown className="size-2.5" /> Owner
                      </span>
                    )}
                    {isMe && (
                      <span className="rounded-full bg-brand/15 text-brand border border-brand/30 px-2 py-0.2 text-[10px] font-black uppercase">
                        You
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                    <span>Focused today: <strong className="text-foreground">{formatDuration(todaySecs)}</strong></span>
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
