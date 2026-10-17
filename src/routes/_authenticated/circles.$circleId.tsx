import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, Bubble } from "@/components/AppShell";
import { initials, timeAgo, useIsAdmin, useUser } from "@/lib/auth";
import { useLeaderboard, type Period } from "@/lib/stats";
import { LeaderList, PeriodTabs } from "@/components/Leaderboard";
import { withProfiles } from "@/lib/public-profiles";
import { MessageCircle, Send, Settings, Trophy } from "lucide-react";
import { CircleAvatar } from "@/components/CircleAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/circles/$circleId")({
  head: () => ({
    meta: [
      { title: "Circle chat — Study Spark" },
      {
        name: "description",
        content: "Chat with your study circle and see today's hours leaderboard.",
      },
      { property: "og:title", content: "Circle chat — Study Spark" },
      {
        property: "og:description",
        content: "Chat with your study circle and see today's hours leaderboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CircleDetail,
});


function CircleDetail() {
  const { circleId } = Route.useParams();
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement | null>(null);

  const circle = useQuery({
    queryKey: ["circle", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, avatar_path, group_members(user_id)")
        .eq("id", circleId)
        .single();
      if (error) throw error;
      return { ...data, group_members: await withProfiles(data.group_members) };
    },
  });

  const [tab, setTab] = useState<"board" | "chat">("board");
  const [period, setPeriod] = useState<Period>("today");
  const [scope, setScope] = useState<"circle" | "community" | "everyone">("circle");
  const memberIds = circle.data?.group_members.map((m) => m.user_id);
  const communityMembers = useQuery({
    queryKey: ["community-member-ids", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: mine, error: mineError } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("user_id", user?.id ?? "");
      if (mineError) throw mineError;
      const groupIds = mine.map((row) => row.group_id);
      if (groupIds.length === 0) return user ? [user.id] : [];
      const { data, error } = await supabase
        .from("group_members")
        .select("user_id")
        .in("group_id", groupIds);
      if (error) throw error;
      return [...new Set(data.map((row) => row.user_id))];
    },
  });
  const scopedIds =
    scope === "circle" ? memberIds : scope === "community" ? communityMembers.data : undefined;
  const leaderboard = useLeaderboard(period, scopedIds);
  const totalSeconds = (leaderboard.data ?? []).reduce((n, r) => n + r.seconds, 0);

  const blocks = useQuery({
    queryKey: ["my-blocks", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_blocks").select("blocked_id");
      return new Set((data ?? []).map((b) => b.blocked_id));
    },
  });

  const messages = useQuery({
    queryKey: ["messages", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, body, created_at, user_id")
        .eq("group_id", circleId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return withProfiles(data);
    },
    select: (rows) => rows.filter((m) => !blocks.data?.has(m.user_id)),
  });

  async function reportMsg(id: string) {
    if (!user) return;
    const reason = prompt("Why are you reporting this message?")?.trim();
    if (!reason) return;
    const { error } = await supabase.from("content_reports").insert({ message_id: id, reporter_id: user.id, reason: reason.slice(0, 300) });
    if (error) toast.error(error.message);
    else toast.success("Thanks — the owner will review it.");
  }

  async function blockUser(blocked_id: string) {
    if (!user || !confirm("Block this person? Their messages and posts will be hidden for you.")) return;
    const { error } = await supabase.from("user_blocks").insert({ blocker_id: user.id, blocked_id });
    if (error && !error.message.includes("duplicate")) return void toast.error(error.message);
    toast.success("User blocked");
    void queryClient.invalidateQueries({ queryKey: ["my-blocks"] });
  }

  useEffect(() => {
    const channel = supabase
      .channel(`circle-${circleId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `group_id=eq.${circleId}` },
        () => queryClient.invalidateQueries({ queryKey: ["messages", circleId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [circleId, queryClient]);

  useEffect(() => {
    if (tab === "chat") bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length, tab]);

  const send = useMutation({
    mutationFn: async () => {
      if (!user || !draft.trim()) return;
      const { error } = await supabase
        .from("messages")
        .insert({ group_id: circleId, user_id: user.id, body: draft.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["messages", circleId] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Message not sent"),
  });

  const isMember = circle.data?.group_members.some((m) => m.user_id === user?.id) ?? false;

  return (
    <AppShell
      action={
        <Link
          to="/circles"
          className="rounded-full bg-cream px-4 py-2 text-xs font-extrabold text-ink/60"
        >
          All circles
        </Link>
      }
    >
      <div className="social-page space-y-6">
      <div className="border-b-2 border-ink/10 pb-5">
        <div className="flex items-center gap-2.5">
          <CircleAvatar
            name={circle.data?.name ?? "··"}
            color={circle.data?.emoji}
            path={circle.data?.avatar_path}
          />
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              {circle.data?.name ?? "Circle"}
            </h1>
            <p className="mt-1 text-xs font-bold text-muted-foreground">
              {circle.data?.group_members.length ?? 0} members
            </p>
          </div>
          {(isMember || isAdmin || (user && circle.data?.owner_id === user.id)) && (
            <Link
              to="/circle-settings/$circleId"
              params={{ circleId }}
              aria-label="Circle settings"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink/70 transition active:scale-90"
            >
              <Settings className="size-4" />
            </Link>
          )}
        </div>
        {circle.data?.description && (
          <p className="mt-4 break-words text-sm text-muted-foreground">{circle.data.description}</p>
        )}
      </div>



      <div className="grid grid-cols-2 gap-3">
        <div className="social-composer p-5 sm:p-6">
          <p className="text-[11px] font-bold text-cream/60">Circle total</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            {Math.round((totalSeconds / 3600) * 10) / 10}h
          </p>
        </div>
        <div className="rounded-3xl border-2 border-ink/20 bg-accent p-5 text-accent-foreground sm:p-6">
          <p className="text-[11px] font-bold opacity-70">Circle sparks</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            ✦ {(leaderboard.data ?? []).reduce((n, r) => n + r.sparks, 0)}
          </p>
        </div>
      </div>

      <div className="flex gap-2 border-b-2 border-ink/10 pb-4" role="tablist" aria-label="Circle views">
        {(["board", "chat"] as const).map((v) => (
          <Button
            role="tab"
            aria-selected={tab === v}
            variant="ghost"
            key={v}
            onClick={() => setTab(v)}
            className={`h-11 flex-1 rounded-2xl text-sm font-extrabold transition ${
              tab === v ? "bg-ink text-cream hover:bg-ink/90 hover:text-cream" : "text-muted-foreground"
            }`}
          >
            {v === "board" ? <Trophy /> : <MessageCircle />}
            {v === "board"
              ? "Leaderboard"
              : `Chat${messages.data?.length ? ` · ${messages.data.length}` : ""}`}
          </Button>
        ))}
      </div>

      {tab === "board" && (
        <div className="space-y-3">
          <div
            className="flex gap-1 rounded-2xl bg-card p-1"
            role="group"
            aria-label="Leaderboard scope"
          >
            {(
              [
                ["circle", "Circle"],
                ["community", "Community"],
                ["everyone", "Everyone"],
              ] as const
            ).map(([value, label]) => (
              <Button
                variant="ghost"
                key={value}
                onClick={() => setScope(value)}
                aria-pressed={scope === value}
                className={`flex-1 rounded-xl py-2 text-xs font-extrabold transition ${scope === value ? "bg-ink text-cream" : "text-ink/50"}`}
              >
                {label}
              </Button>
            ))}
          </div>
          <PeriodTabs value={period} onChange={setPeriod} />
          <LeaderList rows={leaderboard.data ?? []} meId={user?.id} />
        </div>
      )}

      {tab === "chat" && (
        <div>
          {isMember ? (
            <>
              <div className="space-y-2.5">
                {(messages.data ?? []).map((m) => (
                  <div key={m.id} className="flex items-start gap-2.5">
                    <Bubble
                      label={initials(m.profiles?.display_name)}
                      color={m.profiles?.color ?? "brand"}
                      src={m.profiles?.avatar_url}
                      size="sm"
                    />
                    <div className="social-card min-w-0 flex-1 px-4 py-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[12px] font-extrabold">
                          {m.profiles?.display_name ?? "Student"}
                        </span>
                        <span className="text-[10px] font-bold text-ink/35">
                          {timeAgo(m.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-sm leading-relaxed">{m.body}</p>
                      {user && m.user_id !== user.id && (
                        <div className="mt-1 flex gap-3 text-[10px] font-bold text-muted-foreground">
                          <button type="button" onClick={() => reportMsg(m.id)}>Report</button>
                          <button type="button" onClick={() => blockUser(m.user_id)}>Block</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {messages.data?.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No messages yet. Say hi to your circle.
                  </p>
                )}
                <div ref={bottom} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send.mutate();
                }}
                className="mt-3 flex items-center gap-2"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Message the circle…"
                  className="min-w-0 flex-1 rounded-2xl border-2 border-ink/10 bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground focus:border-primary"
                />
                <Button
                  type="submit"
                  disabled={!draft.trim() || send.isPending}
                  aria-label="Send message"
                  className="h-12 rounded-2xl px-4 font-extrabold"
                >
                  <Send />
                </Button>
              </form>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Join this circle to read and send messages.
            </p>
          )}
        </div>
      )}
      </div>
    </AppShell>
  );
}
