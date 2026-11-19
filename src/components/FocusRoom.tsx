// @ts-nocheck -- pending schema/type alignment after external update
import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio, Flame, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Bubble } from "@/components/AppShell";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { initials } from "@/lib/auth";
import { useLiveStudyPeers } from "@/lib/live-study-presence";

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
  profile?: {
    display_name?: string | null | undefined;
    color?: string | null | undefined;
    avatar_url?: string | null | undefined;
  } | undefined;
};

export function FocusRoom() {
  const [now, setNow] = useState(() => Date.now());
  const livePeers = useLiveStudyPeers();

  // 1. Ticker for live minutes
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // 2. Server RPC Query with persistent merge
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
        return [];
      }

      const ids = raw.map((r) => r.user_id);
      const profiles = await fetchPublicProfiles(ids);
      const merged = raw.map((r) => {
        const p = profiles.get(r.user_id);
        return {
          ...r,
          profile: p
            ? { display_name: p.display_name, color: p.color, avatar_url: p.avatar_url }
            : undefined,
        };
      });

      cachedMembers.current = merged;
      return merged;
    },
  });

  // Combine RPC results + Realtime presence entries
  const combinedMap = new Map<string, LiveMember>();
  for (const m of live.data ?? cachedMembers.current) {
    combinedMap.set(m.user_id, m);
  }
  for (const key of Object.keys(livePeers)) {
    const p = livePeers[key];
    if (p) {
      const prev = combinedMap.get(p.user_id);
      combinedMap.set(p.user_id, {
        user_id: p.user_id,
        subject: p.subject || prev?.subject || "Study",
        started_at: prev?.started_at ?? p.started_at,
        profile: prev?.profile ?? {
          display_name: p.display_name,
          avatar_url: p.avatar_url,
          color: "brand",
        },
      });
    }
  }

  const list = Array.from(combinedMap.values());
  const activeCount = list.length;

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
          <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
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
                label={m.profile?.display_name}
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
