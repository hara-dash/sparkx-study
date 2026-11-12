/**
 * SparkStudyHall – Digital Study Hall (Virtual Classroom / Library Desks).
 *
 * Realtime collaborative study arena with live animated desks,
 * study cheer bursts, active counters, and desk filters.
 */
import { useEffect, useState, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, Flame, Users, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, initials } from "@/lib/auth";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { StudyDeskCard, type StudyDeskMember } from "./StudyDeskCard";
import {
  useLiveStudyPeers,
  readLocalRunningStudy,
  onStudyStateChanged,
} from "@/lib/live-study-presence";

interface SparkStudyHallProps {
  className?: string;
}

type FilterTab = "all" | "studying" | "circle";

interface FloatingCheer {
  id: string;
  userId: string;
  emoji: string;
  createdAt: number;
}

type LiveMember = {
  user_id: string;
  subject: string;
  started_at: string | number;
  display_name: string;
  avatar_url?: string | null;
  avatar_code?: string;
  status?: "studying" | "break" | "sleeping";
  isPro?: boolean;
};

const CHANNEL_NAME = "live-study-room-presence-v2";
const FILTER_TABS: { key: FilterTab; label: string; icon: string }[] = [
  { key: "all", label: "All Desks", icon: "🏛️" },
  { key: "studying", label: "Studying Now", icon: "🔥" },
  { key: "circle", label: "My Circle", icon: "👥" },
];

export function SparkStudyHall({ className }: SparkStudyHallProps) {
  const { user } = useUser();
  const globalLivePeers = useLiveStudyPeers();
  const [now, setNow] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [presenceMembers, setPresenceMembers] = useState<Record<string, LiveMember>>({});
  const presenceRef = useRef<Record<string, LiveMember>>({});
  const [cheers, setCheers] = useState<FloatingCheer[]>([]);
  const cachedMembers = useRef<LiveMember[]>([]);

  // Ticker for live ticking timers + instant sync when local timer starts/pauses
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    const off = onStudyStateChanged(() => setNow(Date.now()));
    return () => {
      window.clearInterval(timer);
      off();
    };
  }, []);

  // Supabase Realtime Presence Channel
  useEffect(() => {
    let active = true;
    let channel: any = null;

    try {
      const existing = supabase.getChannels().filter((c) => c.topic === `realtime:${CHANNEL_NAME}`);
      for (const ch of existing) {
        try {
          supabase.removeChannel(ch);
        } catch {}
      }

      channel = supabase.channel(CHANNEL_NAME, {
        config: { presence: { key: user?.id || `anon-${Math.random().toString(36).slice(2)}` } },
      });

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
                      display_name: data.display_name || "Student",
                      avatar_url: data.avatar_url,
                      avatar_code: data.avatar_code,
                      status: data.status || "studying",
                      isPro: data.isPro,
                    };
                  }
                }
              }
              presenceRef.current = map;
              setPresenceMembers({ ...map });
            } catch {}
          })
          .on("broadcast", { event: "cheer" }, ({ payload }: { payload: any }) => {
            if (!active || !payload?.userId || !payload?.emoji) return;
            const cheer: FloatingCheer = {
              id: `${Date.now()}-${Math.random()}`,
              userId: payload.userId,
              emoji: payload.emoji,
              createdAt: Date.now(),
            };
            setCheers((prev) => [...prev, cheer]);
            window.setTimeout(() => {
              setCheers((prev) => prev.filter((c) => c.id !== cheer.id));
            }, 2000);
          })
          .subscribe(async (status: string) => {
            if (status === "SUBSCRIBED" && user && active) {
              try {
                const savedTimer = localStorage.getItem("sprout-timer");
                if (savedTimer) {
                  const parsed = JSON.parse(savedTimer);
                  if (parsed.running && parsed.runStart) {
                    const mySubj = localStorage.getItem("spark-subject") || "Study";
                    const avatarCode = localStorage.getItem(`spark_avatar_code_${user.id}`) || undefined;
                    await channel.track({
                      user_id: user.id,
                      display_name: user.user_metadata?.display_name || "Student",
                      avatar_url: user.user_metadata?.avatar_url || null,
                      subject: mySubj,
                      started_at: parsed.runStart,
                      avatar_code: avatarCode,
                      status: "studying",
                      isPro: false,
                    });
                  }
                }
              } catch {}
            }
          });
      }
    } catch {}

    return () => {
      active = false;
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [user?.id]);

  // Server RPC query for active focus sessions
  const live = useQuery({
    queryKey: ["live-focus-sessions-hall"],
    refetchInterval: 12_000,
    staleTime: 6_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("live_focus_sessions");
      if (error) return cachedMembers.current;
      const raw = (data ?? []) as { user_id: string; subject: string; started_at: string }[];
      if (!raw.length) return cachedMembers.current;

      const ids = raw.map((r) => r.user_id);
      const profiles = await fetchPublicProfiles(ids);
      const nowMs = Date.now();

      const merged: LiveMember[] = raw.map((r) => {
        const prof = profiles.get(r.user_id);
        return {
          user_id: r.user_id,
          subject: r.subject || "Study",
          started_at: r.started_at,
          display_name: prof?.display_name || "Student",
          avatar_url: prof?.avatar_url,
          status: "studying" as const,
        };
      });

      const existingMap = new Map(cachedMembers.current.map((m) => [m.user_id, m]));
      for (const m of merged) existingMap.set(m.user_id, m);

      const activeList: LiveMember[] = [];
      for (const m of existingMap.values()) {
        const startMs = typeof m.started_at === "number" ? m.started_at : Date.parse(m.started_at);
        if (!isNaN(startMs) && nowMs - startMs < 12 * 3600 * 1000) {
          activeList.push(m);
        }
      }

      cachedMembers.current = activeList;
      return activeList;
    },
  });

  // Combine RPC results + Realtime presence + global live peers + self local timer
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
  for (const key of Object.keys(globalLivePeers)) {
    const p = globalLivePeers[key];
    if (p && !combinedMap.has(p.user_id)) {
      combinedMap.set(p.user_id, {
        user_id: p.user_id,
        subject: p.subject || "Study",
        started_at: p.started_at,
        display_name: p.display_name || "Student",
        avatar_url: p.avatar_url ?? null,
        status: "studying",
      });
    }
  }
  const localRunning = readLocalRunningStudy();
  if (user?.id && localRunning?.running && !combinedMap.has(user.id)) {
    combinedMap.set(user.id, {
      user_id: user.id,
      subject: localRunning.subject,
      started_at: localRunning.started_at,
      display_name: (user.user_metadata?.["display_name"] as string | undefined) || "You",
      avatar_url: (user.user_metadata?.["avatar_url"] as string | null | undefined) ?? null,
      status: "studying",
    });
  }

  const allList = Array.from(combinedMap.values());
  const studyingCount = allList.filter((m) => m.status !== "break" && m.status !== "sleeping").length;
  const breakCount = allList.filter((m) => m.status === "break").length;

  // Filter desks
  const filteredList = allList.filter((m) => {
    if (activeTab === "studying") return m.status !== "break" && m.status !== "sleeping";
    return true;
  });

  // Handle cheer broadcast
  const handleCheer = useCallback(
    (targetUserId: string, emoji: string) => {
      const cheer: FloatingCheer = {
        id: `${Date.now()}-${Math.random()}`,
        userId: targetUserId,
        emoji,
        createdAt: Date.now(),
      };
      setCheers((prev) => [...prev, cheer]);
      window.setTimeout(() => {
        setCheers((prev) => prev.filter((c) => c.id !== cheer.id));
      }, 2000);

      try {
        const channel = supabase.getChannels().find((c) => c.topic === `realtime:${CHANNEL_NAME}`);
        if (channel) {
          void channel.send({
            type: "broadcast",
            event: "cheer",
            payload: { userId: targetUserId, emoji },
          });
        }
      } catch {}
    },
    [],
  );

  return (
    <section
      aria-labelledby="study-hall-heading"
      className={`rounded-3xl bg-card border border-border/70 p-4 sm:p-6 shadow-sm space-y-5 ${className ?? ""}`}
    >
      {/* ─── Top Stats Bar ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            <h2 id="study-hall-heading" className="font-display text-lg font-black text-foreground">
              Spark Study Hall
            </h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Live collaborative study arena with real students.
          </p>
        </div>

        {/* Live Counters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 border border-brand/20 px-3 py-1 text-xs font-black text-brand">
            <Flame className="size-3.5" /> {studyingCount} Studying Now
          </span>
          {breakCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-500">
              ☕ {breakCount} on Break
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground ml-1">
            <Sparkles className="size-3 text-accent" /> Realtime synced
          </span>
        </div>
      </div>

      {/* ─── Filter Tabs ─── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-2xl border border-border/50">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === tab.key
                  ? "bg-card text-foreground shadow-xs font-black"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─── Desks Grid ─── */}
      {filteredList.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border/80 p-8 text-center space-y-3 my-2">
          <div className="size-14 rounded-2xl bg-brand/10 text-brand grid place-items-center mx-auto text-2xl">
            🏛️
          </div>
          <h3 className="font-display text-base font-bold text-foreground">
            The Study Hall is Peaceful
          </h3>
          <p className="text-xs text-muted-foreground font-semibold max-w-sm mx-auto">
            Be the first student to sit down at a desk! Start your timer to claim your study pod.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((m) => (
            <div key={m.user_id} className="relative">
              <StudyDeskCard
                member={m}
                now={now}
                onCheer={handleCheer}
                isOwnDesk={m.user_id === user?.id}
              />

              {/* Floating Cheer Reaction Bursts */}
              {cheers
                .filter((c) => c.userId === m.user_id)
                .map((c) => (
                  <span
                    key={c.id}
                    className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 text-3xl z-30 select-none"
                    style={{
                      animation: "cheerFloat 2s cubic-bezier(0.2, 0.8, 0.2, 1) forwards",
                    }}
                  >
                    {c.emoji}
                  </span>
                ))}
            </div>
          ))}
        </div>
      )}

      {/* Cheer Floating Keyframes */}
      <style>{`
        @keyframes cheerFloat {
          0% {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(0.8);
          }
          50% {
            transform: translateX(-50%) translateY(-40px) scale(1.3);
          }
          100% {
            opacity: 0;
            transform: translateX(-50%) translateY(-90px) scale(1);
          }
        }
      `}</style>
    </section>
  );
}
