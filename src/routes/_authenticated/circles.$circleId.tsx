import { dispatchMentions } from "@/lib/mentions";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Home, MessageCircle, Send, Settings, Trophy, Users, Flame, Clock, Play, Sparkles, Coffee } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, Bubble } from "@/components/AppShell";
import { formatDuration, initials, timeAgo, useIsAdmin, useUser } from "@/lib/auth";
import { useLeaderboard, type Period } from "@/lib/stats";
import { LeaderList, PeriodTabs } from "@/components/Leaderboard";
import { fetchPublicProfiles, withProfiles } from "@/lib/public-profiles";
import { CircleAvatar } from "@/components/CircleAvatar";
import { CircleInvite } from "@/components/CircleInvite";
import { CircleMembership } from "@/components/CircleMembership";
import { useChatRulesAccepted, ChatRulesModal, useChatModeration, WarningOverlay } from "@/components/CommunityModeration";
import { Button } from "@/components/ui/button";

const TABS = [
  { id: "home", label: "Home", Icon: Home },
  { id: "chat", label: "Chat", Icon: MessageCircle },
  { id: "ranking", label: "Ranking", Icon: Trophy },
  { id: "people", label: "People", Icon: Users },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/circles/$circleId")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab | undefined } => ({ tab: TABS.find((t) => t.id === s["tab"])?.id }),
  head: () => ({
    meta: [
      { title: "Circle — Study Spark" },
      { name: "description", content: "Chat, rankings and live study time for your study circle." },
      { property: "og:title", content: "Circle — Study Spark" },
      { property: "og:description", content: "Chat, rankings and live study time for your study circle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CircleDetail,
});

const card = "rounded-3xl bg-card p-4";

type Member = { user_id: string; profiles?: { display_name?: string | null; color?: string | null; avatar_url?: string | null } | null };

function useCircleLive(memberIds: string[]) {
  return useQuery({
    queryKey: ["circle-live", memberIds.join(",")],
    enabled: memberIds.length > 0,
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("live_focus_sessions");
      if (error) throw error;
      const rows = (data ?? []).filter((r) => memberIds.includes(r.user_id));
      const p = await fetchPublicProfiles(rows.map((r) => r.user_id));
      return rows.map((r) => ({ ...r, name: p.get(r.user_id)?.display_name ?? "Student" }));
    },
  });
}

function CircleDetail() {
  const { circleId } = Route.useParams();
  const { tab = "home" } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { user } = useUser();
  const isAdmin = useIsAdmin();

  const circle = useQuery({
    queryKey: ["circle", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, avatar_path, weekly_goal_hours, group_members(user_id)")
        .eq("id", circleId).single();
      if (error) throw error;
      return { ...data, group_members: await withProfiles(data.group_members) };
    },
  });

  const members = (circle.data?.group_members ?? []) as Member[];
  const memberIds = members.map((m) => m.user_id);
  const isMember = members.some((m) => m.user_id === user?.id);
  const canManage = isMember || isAdmin || (!!user && circle.data?.owner_id === user.id);
  const go = (t: Tab) => void navigate({ search: { tab: t }, replace: true });

  return (
    <AppShell action={<Link to="/circles" className="rounded-full bg-cream px-4 py-2 text-xs font-extrabold text-ink/60">All circles</Link>}>
      <div className="social-page space-y-4">
        <header className="flex items-center gap-3">
          <CircleAvatar name={circle.data?.name ?? "··"} color={circle.data?.emoji} path={circle.data?.avatar_path} />
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-extrabold leading-tight sm:text-3xl">{circle.data?.name ?? "Circle"}</h1>
            <p className="text-xs font-bold text-muted-foreground">{members.length} member{members.length === 1 ? "" : "s"}</p>
          </div>
          {user && circle.data && !isMember && <CircleMembership circleId={circleId} name={circle.data.name} userId={user.id} joined={false} />}
          {canManage && (
            <Link to="/circle-settings/$circleId" params={{ circleId }} aria-label="Circle settings"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink/70 transition active:scale-90">
              <Settings className="size-4" />
            </Link>
          )}
        </header>

        <nav role="tablist" aria-label="Circle pages" className="sticky top-0 z-20 -mx-4 flex gap-1 bg-cream/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:px-0">
          {TABS.map(({ id, label, Icon }) => (
            <Button key={id} role="tab" aria-selected={tab === id} variant="ghost" onClick={() => go(id)}
              className={`h-11 flex-1 gap-1.5 rounded-2xl text-xs font-extrabold sm:text-sm ${tab === id ? "bg-ink text-cream hover:bg-ink/90 hover:text-cream" : "text-muted-foreground"}`}>
              <Icon className="size-4" /> {label}
            </Button>
          ))}
        </nav>

        {tab === "home" && <HomeTab memberIds={memberIds} description={circle.data?.description ?? ""} goalHours={circle.data?.weekly_goal_hours ?? null} canManage={canManage} go={go} />}
        {tab === "chat" && <ChatTab circleId={circleId} isMember={isMember} userId={user?.id} circleName={circle.data?.name} />}
        {tab === "ranking" && <RankingTab memberIds={memberIds} meId={user?.id} />}
        {tab === "people" && <PeopleTab circleId={circleId} name={circle.data?.name ?? ""} members={members} ownerId={circle.data?.owner_id ?? undefined} userId={user?.id} isMember={isMember} canManage={canManage} />}
      </div>
    </AppShell>
  );
}


function YptStudyRoom({
  memberIds,
  members,
  todayLeaderboard,
}: {
  memberIds: string[];
  members: Member[];
  todayLeaderboard: Array<{ userId: string; seconds: number; name: string }>;
}) {
  const live = useCircleLive(memberIds);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const liveMap = new Map((live.data ?? []).map((r) => [r.user_id, r]));
  const todayMap = new Map((todayLeaderboard ?? []).map((r) => [r.userId, r.seconds]));

  // Categorize members
  const studyingMembers: Array<{
    member: Member;
    liveData: { name: string; subject: string; started_at: string };
    todaySeconds: number;
    sessionMinutes: number;
  }> = [];

  const otherMembers: Array<{
    member: Member;
    todaySeconds: number;
  }> = [];

  for (const m of members) {
    const liveSession = liveMap.get(m.user_id);
    const todaySec = todayMap.get(m.user_id) ?? 0;
    if (liveSession) {
      const elapsedMin = Math.max(0, Math.floor((now - Date.parse(liveSession.started_at)) / 60000));
      studyingMembers.push({
        member: m,
        liveData: liveSession,
        todaySeconds: todaySec,
        sessionMinutes: elapsedMin,
      });
    } else {
      otherMembers.push({
        member: m,
        todaySeconds: todaySec,
      });
    }
  }

  // Sort other members by today's study duration
  otherMembers.sort((a, b) => b.todaySeconds - a.todaySeconds);

  return (
    <section className="overflow-hidden rounded-3xl bg-card p-4 sm:p-5 shadow-sm ring-1 ring-border/60 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-brand/15 text-brand shadow-xs">
              <Flame className="size-4 text-brand animate-pulse" />
            </span>
            <h2 className="font-display text-base font-black text-ink">
              Live Focus Room (YPT Style)
            </h2>
          </div>
          <p className="text-[11px] font-semibold text-ink/50 mt-0.5">
            Realtime study progress of circle members with live progress bars
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-black text-brand">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75"></span>
              <span className="relative inline-flex size-2 rounded-full bg-brand"></span>
            </span>
            {studyingMembers.length} Studying Now
          </span>

          <Button asChild size="sm" className="rounded-2xl font-black text-xs bg-brand text-cream hover:opacity-90 shadow-sm active:scale-95 transition-transform">
            <Link to="/focus">
              <Play className="size-3 mr-1" /> Join Room
            </Link>
          </Button>
        </div>
      </div>

      {/* Studying Right Now (YPT Active Bars) */}
      <div className="space-y-2.5">
        <p className="text-[10px] font-black uppercase tracking-wider text-brand">
          🔥 Active Learners ({studyingMembers.length})
        </p>

        {studyingMembers.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border/80 bg-cream/40 p-5 text-center">
            <p className="text-xs font-bold text-ink/70">
              Nobody is studying right now.
            </p>
            <p className="text-[11px] text-ink/50 mt-0.5">
              Start your timer to lead the circle scoreboard!
            </p>
            <Button asChild size="sm" variant="outline" className="mt-3 rounded-xl font-black text-xs">
              <Link to="/focus">Start Focusing →</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {studyingMembers.map(({ member, liveData, todaySeconds, sessionMinutes }) => {
              // YPT Session progress calculation (e.g. 60m standard session block)
              const sessionPct = Math.min(100, Math.max(5, (sessionMinutes / 60) * 100));
              const hours = Math.floor(sessionMinutes / 60);
              const mins = sessionMinutes % 60;
              const clockDisplay = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

              return (
                <div
                  key={member.user_id}
                  className="group relative overflow-hidden rounded-2xl border border-brand/30 bg-gradient-to-r from-cream via-card to-cream/60 p-3.5 shadow-xs transition-all hover:border-brand"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <Bubble
                          label={initials(member.profiles?.display_name)}
                          color={member.profiles?.color ?? "brand"}
                          src={member.profiles?.avatar_url}
                          size="sm"
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-brand ring-2 ring-cream animate-pulse" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-black text-ink">
                          {member.profiles?.display_name ?? "Student"}
                        </p>
                        <span className="inline-block rounded-md bg-brand/10 px-1.5 py-0.2 text-[10px] font-black text-brand truncate max-w-[120px]">
                          📚 {liveData.subject || "Study"}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 font-mono text-sm font-black tabular-nums text-brand">
                        <Flame className="size-3.5 text-brand fill-brand" />
                        <span>{clockDisplay}</span>
                      </div>
                      <p className="text-[10px] font-semibold text-ink/50">
                        Today: {formatDuration(todaySeconds)}
                      </p>
                    </div>
                  </div>

                  {/* YPT Progress Bar */}
                  <div className="mt-2.5 space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-500"
                        style={{ width: `${sessionPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Offline Circle Members (Today Total Stats) */}
      {otherMembers.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-border/60">
          <p className="text-[10px] font-black uppercase tracking-wider text-ink/50">
            💤 Circle Members ({otherMembers.length})
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            {otherMembers.map(({ member, todaySeconds }) => {
              const studied = todaySeconds > 0;
              return (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between gap-2.5 rounded-xl bg-ink/5 p-2.5 text-xs transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Bubble
                      label={initials(member.profiles?.display_name)}
                      color={member.profiles?.color ?? "brand"}
                      src={member.profiles?.avatar_url}
                      size="sm"
                    />
                    <span className="truncate font-bold text-ink/80 text-[11px]">
                      {member.profiles?.display_name ?? "Student"}
                    </span>
                  </div>

                  <span className={`text-[10px] font-black tabular-nums shrink-0 ${
                    studied ? "text-ink" : "text-ink/40"
                  }`}>
                    {studied ? formatDuration(todaySeconds) : "No study yet"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function HomeTab({ memberIds, description, goalHours, canManage, go }: { memberIds: string[]; description: string; goalHours: number | null; canManage: boolean; go: (t: Tab) => void }) {
  const today = useLeaderboard("today", memberIds);
  const week = useLeaderboard("week", memberIds);
  const live = useCircleLive(memberIds);
  const todaySecs = (today.data ?? []).reduce((n, r) => n + r.seconds, 0);
  const weekSecs = (week.data ?? []).reduce((n, r) => n + r.seconds, 0);
  const pct = goalHours ? Math.min(100, Math.round((weekSecs / (goalHours * 3600)) * 100)) : 0;
  const top = (today.data ?? []).slice(0, 3);

  return (
    <div className="space-y-3">
      {description && <p className="line-clamp-3 break-words text-sm text-muted-foreground">{description}</p>}
      <div className="grid grid-cols-2 gap-3">
        <div className="social-composer p-5"><p className="text-[11px] font-bold text-cream/60">Today</p><p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{formatDuration(todaySecs)}</p></div>
        <div className="rounded-3xl bg-accent p-5 text-accent-foreground"><p className="text-[11px] font-bold opacity-70">This week</p><p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{formatDuration(weekSecs)}</p></div>
      </div>

      <section className={card}>
        <div className="flex items-center justify-between"><h2 className="font-display text-base">Weekly goal</h2>{goalHours ? <span className="text-xs font-extrabold tabular-nums">{pct}% of {goalHours}h</span> : null}</div>
        {goalHours ? (
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{canManage ? "Set a weekly hours goal in circle settings so everyone studies toward it together." : "No weekly goal set yet."}</p>
        )}
      </section>

      {/* YPT-Style Live Study Room as interactive set of bars */}
      <YptStudyRoom
        memberIds={memberIds}
        members={(today.data ?? []).map(r => ({ user_id: r.userId, profiles: { display_name: r.name, avatar_url: null, color: "brand" } }))}
        todayLeaderboard={today.data ?? []}
      />

      <section className={card}>
        <div className="flex items-center justify-between"><h2 className="font-display text-base">Top today</h2><button className="text-xs font-extrabold text-brand" onClick={() => go("ranking")}>Full ranking →</button></div>
        {top.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">No study time logged yet today.</p> : (
          <ol className="mt-2 space-y-1.5">
            {top.map((r, i) => (
              <li key={r.userId} className="flex items-center gap-2 text-sm"><span className="w-5 font-display font-extrabold">{i + 1}</span><b className="truncate">{r.name}</b><span className="ml-auto tabular-nums text-ink/60">{formatDuration(r.seconds)}</span></li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => go("chat")}>Open chat</Button>
        <Button variant="secondary" onClick={() => go("people")}>Invite people</Button>
      </div>
    </div>
  );
}

function ChatTab({ circleId, isMember, userId, circleName }: { circleId: string; isMember: boolean; userId: string | undefined; circleName?: string | undefined }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [showRulesModal, setShowRulesModal] = useState(false);
  const { accepted: rulesAccepted, loading: rulesLoading, accept: markRulesAccepted } = useChatRulesAccepted(userId);
  const moderation = useChatModeration(circleId);
  const bottom = useRef<HTMLDivElement | null>(null);
  const promptedOnceRef = useRef(false);

  useEffect(() => {
    // Only auto-open ONCE if user has never accepted rules
    if (!rulesAccepted && !rulesLoading && !promptedOnceRef.current) {
      promptedOnceRef.current = true;
      setShowRulesModal(true);
    }
  }, [rulesAccepted, rulesLoading]);

  const messages = useQuery({
    queryKey: ["messages", circleId],
    queryFn: async () => {
      const { data, error } = await supabase.from("messages").select("id, body, created_at, user_id").eq("group_id", circleId).order("created_at", { ascending: true }).limit(200);
      if (error) throw error;
      return withProfiles(data);
    },
  });

  useEffect(() => {
    const channel = supabase.channel(`circle-${circleId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `group_id=eq.${circleId}` }, () => void qc.invalidateQueries({ queryKey: ["messages", circleId] }))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [circleId, qc]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.data?.length]);

  const send = useMutation({
    mutationFn: async (textToSend?: string) => {
      const text = (typeof textToSend === "string" ? textToSend : draft).trim();
      if (!userId || !text) return;
      const { error } = await supabase.from("messages").insert({ group_id: circleId, user_id: userId, body: text });
      if (error) throw error;
      try {
        void dispatchMentions({
          text,
          senderId: userId,
          senderName: circleName ? `${circleName} member` : "Circle member",
          context: circleName ? `Circle: ${circleName}` : "Circle Chat",
          url: `/circles/${circleId}`,
        });
      } catch (err) {
        console.warn("Mentions dispatch error:", err);
      }
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["messages", circleId] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Message not sent"),
  });

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = draft.trim();
    if (!text || send.isPending) return;

    if (!rulesAccepted) {
      setShowRulesModal(true);
      return;
    }

    await moderation.checkAndSend(text, async () => {
      await send.mutateAsync(text);
    });
  };

  if (!isMember) {
    return (
      <div className="rounded-3xl bg-card p-8 text-center space-y-4">
        <div className="text-4xl">💬</div>
        <div>
          <h3 className="font-display text-lg font-bold text-ink">Join to Enter Chat</h3>
          <p className="mt-1 text-xs text-muted-foreground">Join {circleName || "this circle"} to send and read messages with your study peers.</p>
        </div>
        {userId && (
          <div className="flex justify-center pt-2">
            <CircleMembership circleId={circleId} name={circleName ?? "Circle"} userId={userId} joined={false} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-card border border-border/70 px-4 py-2.5 text-xs">
        <span className="flex items-center gap-1.5 font-bold text-ink">
          <span>🛡️</span> Respectful Study Circle Rules
        </span>
        <button type="button" onClick={() => setShowRulesModal(true)} className="font-extrabold text-brand hover:underline">View Guidelines</button>
      </div>
      <div className="space-y-2.5">
        {(messages.data ?? []).map((m) => {
          const mine = m.user_id === userId;
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              {!mine && <Bubble label={initials(m.profiles?.display_name)} color={m.profiles?.color ?? "brand"} src={m.profiles?.avatar_url} size="sm" />}
              <div className={`max-w-[82%] rounded-2xl px-4 py-2.5 ${mine ? "bg-ink text-cream" : "social-card"}`}>
                {!mine && <p className="text-[11px] font-extrabold">{m.profiles?.display_name ?? "Student"}</p>}
                <p className="break-words text-sm leading-relaxed">{m.body}</p>
                <p className={`mt-0.5 text-[10px] font-bold ${mine ? "text-cream/50" : "text-ink/35"}`}>{timeAgo(m.created_at)}</p>
              </div>
            </div>
          );
        })}
        {messages.data?.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No messages yet. Say hi to your circle.</p>}
        <div ref={bottom} />
      </div>
      {showRulesModal && (
        <ChatRulesModal
          onAccept={async () => {
            setShowRulesModal(false);
            markRulesAccepted();
            const text = draft.trim();
            if (text && !send.isPending) {
              await moderation.checkAndSend(text, async () => {
                await send.mutateAsync(text);
              });
            }
          }}
          onDecline={() => {
            setShowRulesModal(false);
            navigate({ to: "/circles" });
          }}
        />
      )}
      {moderation.warning && (
        <WarningOverlay
          strikeCount={moderation.warning.strikeCount}
          restrictedUntil={moderation.warning.restrictedUntil ?? null}
          onDismiss={moderation.clearWarning}
        />
      )}
      {moderation.isRestricted && (
        <div className="mt-3 rounded-2xl bg-brand/10 p-3 text-center text-xs font-bold text-brand">
          ⚠️ Your chat access is temporarily restricted due to community guidelines.
        </div>
      )}
      <form onSubmit={handleSendMessage} className="mt-3 flex items-center gap-2">
        <input value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} placeholder="Message the circle…"
          className="min-w-0 flex-1 rounded-2xl border-2 border-ink/10 bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground focus:border-primary" />
        <Button type="submit" disabled={!draft.trim() || send.isPending} aria-label="Send message" className="h-12 rounded-2xl px-4 font-extrabold"><Send /></Button>
      </form>
    </div>
  );
}

function RankingTab({ memberIds, meId }: { memberIds: string[]; meId: string | undefined }) {
  const [period, setPeriod] = useState<Period>("today");
  const [scope, setScope] = useState<"circle" | "everyone">("circle");
  const board = useLeaderboard(period, scope === "circle" ? memberIds : undefined);
  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-2xl bg-card p-1" role="group" aria-label="Ranking scope">
        {([["circle", "This circle"], ["everyone", "Everyone"]] as const).map(([v, l]) => (
          <Button key={v} variant="ghost" aria-pressed={scope === v} onClick={() => setScope(v)}
            className={`flex-1 rounded-xl py-2 text-xs font-extrabold ${scope === v ? "bg-ink text-cream" : "text-ink/50"}`}>{l}</Button>
        ))}
      </div>
      <PeriodTabs value={period} onChange={setPeriod} />
      <LeaderList rows={board.data ?? []} meId={meId} />
    </div>
  );
}

function PeopleTab({ circleId, name, members, ownerId, userId, isMember, canManage }: { circleId: string; name: string; members: Member[]; ownerId: string | undefined; userId: string | undefined; isMember: boolean; canManage: boolean }) {
  const ids = members.map((m) => m.user_id);
  const today = useLeaderboard("today", ids);
  const live = useCircleLive(ids);
  const secs = new Map((today.data ?? []).map((r) => [r.userId, r.seconds]));
  const liveIds = new Set((live.data ?? []).map((r) => r.user_id));
  const sorted = [...members].sort((a, b) => (secs.get(b.user_id) ?? 0) - (secs.get(a.user_id) ?? 0));
  return (
    <div className="space-y-3">
      <ul className={`${card} divide-y divide-border`}>
        {sorted.map((m) => (
          <li key={m.user_id} className="flex items-center gap-3 py-2.5">
            <Bubble label={initials(m.profiles?.display_name)} color={m.profiles?.color ?? "brand"} src={m.profiles?.avatar_url} size="sm" />
            <p className="min-w-0 flex-1 truncate text-sm font-extrabold">
              {m.profiles?.display_name ?? "Student"}{m.user_id === ownerId ? " 👑" : ""}{m.user_id === userId ? " (you)" : ""}
            </p>
            {liveIds.has(m.user_id) && <span className="flex items-center gap-1 text-[11px] font-extrabold text-brand"><span className="size-2 rounded-full bg-brand" /> live</span>}
            <span className="text-xs font-bold tabular-nums text-ink/55">{formatDuration(secs.get(m.user_id) ?? 0)}</span>
          </li>
        ))}
      </ul>
      {canManage && <div className={card}><CircleInvite circleId={circleId} /></div>}
      {userId && isMember && <CircleMembership circleId={circleId} name={name} userId={userId} joined />}
    </div>
  );
}
