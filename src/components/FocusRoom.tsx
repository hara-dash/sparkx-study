import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio, Flame, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Bubble } from "@/components/AppShell";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { initials, useUser } from "@/lib/auth";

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
  const [now, setNow] = useState(() => Date.now());
  const [presenceMembers, setPresenceMembers] = useState<Record<string, LiveMember>>({});
  const presenceRef = useRef<Record<string, LiveMember>>({});

  // 1. Ticker for live minutes
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // 2. Realtime Presence Channel: keeps connected studying students visible with zero dropouts
  useEffect(() => {
    const channel = supabase.channel("live-study-room-presence", {
      config: { presence: { key: user?.id || "anon-" + Math.random().toString(36).slice(2) } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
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
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && user) {
          // If local timer is running, track self in presence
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

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user]);

  // 3. Server RPC Query with persistent merge and 10-minute active grace buffer
  const active = useQuery({
    queryKey: ["live-focus-room"],
    refetchInterval: 15_000,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      let rpcRows: Array<{ user_id: string; subject: string; started_at: string }> = [];
      try {
        const { data, error } = await supabase.rpc("live_focus_sessions");
        if (!error && data) rpcRows = data;
      } catch (err) {
        console.warn("live_focus_sessions fallback:", err);
      }

      // Also fetch recent active study sessions within last 12 minutes so members don't vanish
      try {
        const twelveMinAgo = new Date(Date.now() - 12 * 60 * 1000).toISOString();
        const { data: recent } = await supabase
          .from("study_sessions")
          .select("user_id, subject, started_at")
          .gte("started_at", twelveMinAgo)
          .order("started_at", { ascending: false })
          .limit(30);

        if (recent) {
          for (const s of recent) {
            if (!rpcRows.some((r) => r.user_id === s.user_id)) {
              rpcRows.push({
                user_id: s.user_id,
                subject: s.subject || "Study",
                started_at: s.started_at,
              });
            }
          }
        }
      } catch {}

      const ids = Array.from(new Set(rpcRows.map((r) => r.user_id)));
      const profiles = await fetchPublicProfiles(ids);

      return rpcRows.map((r) => ({
        user_id: r.user_id,
        subject: r.subject || "Study",
        started_at: r.started_at,
        profile: profiles.get(r.user_id),
      }));
    },
  });

  // Combine RPC results + Realtime presence entries
  const combinedMap = new Map<string, LiveMember>();
  for (const r of active.data ?? []) {
    combinedMap.set(r.user_id, r);
  }
  for (const key of Object.keys(presenceMembers)) {
    const p = presenceMembers[key];
    if (p && !combinedMap.has(p.user_id)) {
      combinedMap.set(p.user_id, p);
    }
  }

  const liveList = Array.from(combinedMap.values());

  return (
    <section className="rounded-3xl bg-card p-4 md:p-5 shadow-sm ring-1 ring-border/60" aria-labelledby="focus-room-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 id="focus-room-title" className="font-display text-base font-black text-ink">
              Live Focus Room
            </h2>
            <span className="flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-black text-brand">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75"></span>
                <span className="relative inline-flex size-2 rounded-full bg-brand"></span>
              </span>
              {liveList.length} Online
            </span>
          </div>
          <p className="text-[11px] font-semibold text-ink/50">Active study peers across circles & rooms</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-black text-brand">
          <Radio className="size-3.5 text-brand animate-pulse" /> Live
        </span>
      </div>

      {active.isLoading && liveList.length === 0 ? (
        <p className="rounded-2xl bg-cream/60 p-4 text-xs font-semibold text-ink/50">
          Syncing active room...
        </p>
      ) : liveList.length === 0 ? (
        <div className="rounded-2xl bg-cream/60 p-4 text-center">
          <p className="text-xs font-bold text-ink/70">
            Nobody's studying right now — start your timer and lead the room!
          </p>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
          {liveList.map((row) => (
            <div
              key={row.user_id}
              className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-brand/20 bg-cream/70 p-3 shadow-xs transition-all hover:bg-cream"
            >
              <div className="relative shrink-0">
                <Bubble
                  label={initials(row.profile?.display_name)}
                  color={row.profile?.color ?? "brand"}
                  src={row.profile?.avatar_url}
                />
                <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-mint ring-2 ring-cream" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black text-ink">
                  {row.profile?.display_name ?? "Student"}
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-brand/10 px-1.5 py-0.2 text-[10px] font-bold text-brand truncate max-w-[110px]">
                    {row.subject || "Study"}
                  </span>
                </div>
              </div>
              <span className="relative text-xs font-black tabular-nums text-brand flex items-center gap-1 shrink-0">
                <Flame className="size-3 text-brand" />
                {liveClock(row.started_at, now)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
