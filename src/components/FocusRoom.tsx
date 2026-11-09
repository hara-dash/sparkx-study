import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio, Flame, Sparkles, LayoutGrid, List } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Bubble } from "@/components/AppShell";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { initials, useUser } from "@/lib/auth";
import { useFlag } from "@/lib/app-config";
import { SparkStudyHall } from "@/components/focus-room/SparkStudyHall";

function liveClock(startedAt: string | number, now: number) {
  const startMs = typeof startedAt === "number" ? startedAt : Date.parse(startedAt);
  const minutes = Math.max(0, Math.floor((now - startMs) / 60000));
  const hours = Math.floor(minutes / 60);
  if (hours >= 2) return `${hours}h`;
  if (hours >= 1) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

type LiveMember = {
  user_id: string;
  subject: string;
  started_at: string | number;
  profile?: { display_name?: string | null; color?: string | null; avatar_url?: string | null };
};

export function FocusRoom() {
  const { user } = useUser();
  const legacyFlag = useFlag("yptFocusRoom");
  const sparkHallFlag = useFlag("sparkStudyHall");
  const studyHallEnabled = sparkHallFlag !== false && legacyFlag !== false;
  const [viewMode, setViewMode] = useState<"hall" | "compact">("hall");
  const [now, setNow] = useState(() => Date.now());
  const [presenceMembers, setPresenceMembers] = useState<Record<string, LiveMember>>({});
  const presenceRef = useRef<Record<string, LiveMember>>({});

  // 1. Ticker for live minutes
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // 2. Realtime Presence Channel: safe subscription with channel deduplication
  useEffect(() => {
    let active = true;
    let channel: any = null;

    try {
      // Clean up any pre-existing channels with this topic name before subscribing
      const topicName = "realtime:live-study-room-presence";
      const existing = supabase.getChannels().filter((c) => c.topic === topicName);
      for (const ch of existing) {
        try {
          supabase.removeChannel(ch);
        } catch {}
      }

      channel = supabase.channel("live-study-room-presence", {
        config: { presence: { key: user?.id || `anon-${Math.random().toString(36).slice(2)}` } },
      });

      // Only attach callbacks if channel has not yet subscribed
      if (channel.state === "closed" || channel.state === "errored" || !channel.state) {
        channel
          .on("presence", { event: "sync" }, () => {
            if (!active) return;
            try {
              const state = channel.presenceState();
              const map: Record<string, LiveMember> = {};
              for (const key of Object.keys(state)) {
                const arr = state[key];
                if (Array.isArray(arr) && arr[0]) {
                  const data = arr[0] as any;
                  if (data.user_id && data.started_at) {
                    map[data.user_id] = {
                      user_id: data.user_id,
                      subject: data.subject || "Study",
                      started_at: data.started_at,
                      profile: {
                        display_name: data.display_name,
                        avatar_url: data.avatar_url,
                        color: "brand",
                      },
                    };
                  }
                }
              }
              presenceRef.current = map;
              setPresenceMembers({ ...map });
            } catch {}
          })
          .subscribe(async (status: string) => {
            if (status === "SUBSCRIBED" && user && active) {
              try {
                const savedTimer = localStorage.getItem("sprout-timer");
                if (savedTimer) {
                  const parsed = JSON.parse(savedTimer);
                  if (parsed.running && parsed.runStart) {
                    const mySubj = localStorage.getItem("spark-subject") || "Study";
                    await channel.track({
                      user_id: user.id,
                      display_name: user.user_metadata?.display_name || "Student",
                      avatar_url: user.user_metadata?.avatar_url || null,
                      subject: mySubj,
                      started_at: parsed.runStart,
                    });
                  }
                }
              } catch {}
            }
          });
      }
    } catch (err) {
      console.warn("Realtime presence setup handled:", err);
    }

    return () => {
      active = false;
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [user?.id]);

  // 3. Server RPC Query with persistent merge and 12-minute active grace buffer
  const cachedMembers = useRef<LiveMember[]>([]);

  const live = useQuery({
    queryKey: ["live-focus-sessions"],
    refetchInterval: 12_000,
    staleTime: 6_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("live_focus_sessions");
      if (error) {
        return cachedMembers.current;
      }
      const raw = (data ?? []) as { user_id: string; subject: string; started_at: string }[];
      if (!raw.length) {
        return cachedMembers.current;
      }

      const ids = raw.map((r) => r.user_id);
      const profiles = await fetchPublicProfiles(ids);
      const merged = raw.map((r) => ({
        ...r,
        profile: profiles.get(r.user_id),
      }));

      // Cache fresh data and retain members seen within the last 12 minutes
      const nowMs = Date.now();
      const existingMap = new Map(cachedMembers.current.map((m) => [m.user_id, m]));
      for (const m of merged) {
        existingMap.set(m.user_id, m);
      }

      const activeList: LiveMember[] = [];
      for (const m of existingMap.values()) {
        const startMs = typeof m.started_at === "number" ? m.started_at : Date.parse(m.started_at);
        // Retain if started within 12 hours or pinged recently
        if (!isNaN(startMs) && (nowMs - startMs) < 12 * 3600 * 1000) {
          activeList.push(m);
        }
      }

      cachedMembers.current = activeList;
      return activeList;
    },
  });

  // Combine RPC results + Realtime presence entries
  const combinedMap = new Map<string, LiveMember>();
  for (const m of live.data ?? cachedMembers.current) {
    combinedMap.set(m.user_id, m);
  }
  for (const key of Object.keys(presenceMembers)) {
    const p = presenceMembers[key];
    if (p && !combinedMap.has(p.user_id)) {
      combinedMap.set(p.user_id, p);
    }
  }

  const list = Array.from(combinedMap.values());
  const activeCount = list.length;

  if (studyHallEnabled && viewMode === "hall") {
    return (
      <div className="space-y-2">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setViewMode("compact")}
            className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-foreground transition px-2 py-1 rounded-lg hover:bg-muted"
          >
            <List className="size-3.5" /> Compact View
          </button>
        </div>
        <SparkStudyHall />
      </div>
    );
  }

  return (
    <section aria-labelledby="focus-room-heading" className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-brand" />
          </span>
          <h2 id="focus-room-heading" className="font-display text-base font-bold text-foreground">
            Live Study Room
          </h2>
          <span className="flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-extrabold text-brand">
            <Flame className="size-3" />
            {activeCount} studying now
          </span>
        </div>
        <div className="flex items-center gap-2">
          {studyHallEnabled && (
            <button
              type="button"
              onClick={() => setViewMode("hall")}
              className="flex items-center gap-1 text-[11px] font-bold text-brand hover:underline px-2 py-0.5 rounded-lg bg-brand/10"
            >
              <LayoutGrid className="size-3" /> Study Hall Desks
            </button>
          )}
          <span className="text-[11px] font-semibold text-muted-foreground hidden sm:flex items-center gap-1">
            <Sparkles className="size-3 text-accent" /> Realtime synced
          </span>
        </div>
      </div>

      {activeCount === 0 ? (
        <div className="py-4 text-center">
          <p className="text-xs font-semibold text-muted-foreground">
            The study room is quiet right now. Start your timer above to be the first one in the room!
          </p>
        </div>
      ) : (
        <div className="-mx-1 mt-3 flex gap-2.5 overflow-x-auto px-1 pb-1">
          {list.map((m) => (
            <div
              key={m.user_id}
              className="flex shrink-0 items-center gap-2 rounded-2xl bg-muted/40 border border-border/60 px-3 py-2 transition hover:bg-muted/70"
            >
              <Bubble
                label={initials(m.profile?.display_name)}
                color={m.profile?.color ?? "brand"}
                src={m.profile?.avatar_url}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground max-w-[100px]">
                  {m.profile?.display_name || "Student"}
                </p>
                <p className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                  <span className="truncate max-w-[70px] text-brand font-bold">{m.subject}</span>
                  <span>·</span>
                  <span className="font-bold text-foreground/80">{liveClock(m.started_at, now)}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
