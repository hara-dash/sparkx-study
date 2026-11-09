import { useEffect, useState, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, initials } from "@/lib/auth";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { YPTDeskCard, type DeskMember } from "./YPTDeskCard";

// ─── Types ───────────────────────────────────────────────────────────
interface YPTStudyHallProps {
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
  studicon_code?: string;
  status?: "studying" | "break" | "sleeping";
  isPro?: boolean;
};

// ─── Constants ───────────────────────────────────────────────────────
const CHANNEL_NAME = "live-study-room-presence-ypt";
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All Desks" },
  { key: "studying", label: "Studying Now" },
  { key: "circle", label: "My Circle" },
];

// ─── Component ───────────────────────────────────────────────────────
export function YPTStudyHall({ className }: YPTStudyHallProps) {
  const { user } = useUser();
  const [now, setNow] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [presenceMembers, setPresenceMembers] = useState<
    Record<string, LiveMember>
  >({});
  const presenceRef = useRef<Record<string, LiveMember>>({});
  const [cheers, setCheers] = useState<FloatingCheer[]>([]);

  // ── Ticker (every second for h:mm:ss live clock) ──
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  // ── Realtime Presence ──
  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      // Clean up any pre-existing channels with this topic name
      const topicName = `realtime:${CHANNEL_NAME}`;
      const existing = supabase
        .getChannels()
        .filter((c) => c.topic === topicName);
      for (const ch of existing) {
        try {
          supabase.removeChannel(ch);
        } catch {}
      }

      channel = supabase.channel(CHANNEL_NAME, {
        config: {
          presence: {
            key:
              user?.id || `anon-${Math.random().toString(36).slice(2)}`,
          },
        },
      });

      if (
        channel.state === "closed" ||
        channel.state === "errored" ||
        !channel.state
      ) {
        channel
          .on("presence", { event: "sync" }, () => {
            if (!active || !channel) return;
            try {
              const state = channel.presenceState();
              const map: Record<string, LiveMember> = {};
              for (const key of Object.keys(state)) {
                const arr = state[key];
                if (Array.isArray(arr) && arr[0]) {
                  const data = arr[0] as Record<string, unknown>;
                  if (data.user_id && data.started_at) {
                    map[data.user_id as string] = {
                      user_id: data.user_id as string,
                      subject: (data.subject as string) || "Study",
                      started_at: data.started_at as string | number,
                      display_name:
                        (data.display_name as string) || "Student",
                      avatar_url: (data.avatar_url as string) ?? null,
                      studicon_code: data.studicon_code as
                        | string
                        | undefined,
                      status:
                        (data.status as LiveMember["status"]) ?? "studying",
                      isPro: Boolean(data.isPro),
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
                    const mySubj =
                      localStorage.getItem("spark-subject") || "Study";
                    await channel!.track({
                      user_id: user.id,
                      display_name:
                        user.user_metadata?.display_name || "Student",
                      avatar_url:
                        user.user_metadata?.avatar_url || null,
                      subject: mySubj,
                      started_at: parsed.runStart,
                      studicon_code:
                        localStorage.getItem("studicon-code") ?? undefined,
                      status: "studying",
                      isPro: false,
                    });
                  }
                }
              } catch {}
            }
          });
      }
    } catch (err) {
      console.warn("YPT Realtime presence setup handled:", err);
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

  // ── Server RPC Query ──
  const cachedMembers = useRef<LiveMember[]>([]);

  const live = useQuery({
    queryKey: ["live-focus-sessions-ypt"],
    refetchInterval: 12_000,
    staleTime: 6_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("live_focus_sessions");
      if (error) return cachedMembers.current;

      const raw = (data ?? []) as {
        user_id: string;
        subject: string;
        started_at: string;
      }[];
      if (!raw.length) return cachedMembers.current;

      const ids = raw.map((r) => r.user_id);
      const profiles = await fetchPublicProfiles(ids);
      const merged: LiveMember[] = raw.map((r) => {
        const p = profiles.get(r.user_id);
        return {
          ...r,
          display_name: p?.display_name ?? "Student",
          avatar_url: p?.avatar_url ?? null,
        };
      });

      // Retain members seen within the last 12 hours
      const nowMs = Date.now();
      const existingMap = new Map(
        cachedMembers.current.map((m) => [m.user_id, m])
      );
      for (const m of merged) {
        existingMap.set(m.user_id, m);
      }

      const activeList: LiveMember[] = [];
      for (const m of existingMap.values()) {
        const startMs =
          typeof m.started_at === "number"
            ? m.started_at
            : Date.parse(m.started_at);
        if (!isNaN(startMs) && nowMs - startMs < 12 * 3600 * 1000) {
          activeList.push(m);
        }
      }

      cachedMembers.current = activeList;
      return activeList;
    },
  });

  // ── Combine RPC + Presence ──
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

  const allMembers = Array.from(combinedMap.values());

  // ── Filtering ──
  const filteredMembers = allMembers.filter((m) => {
    if (activeTab === "studying") {
      return !m.status || m.status === "studying";
    }
    if (activeTab === "circle") {
      // Simple local filter: show own desk only (expandable later)
      return m.user_id === user?.id;
    }
    return true;
  });

  // ── Stats ──
  const studyingCount = allMembers.filter(
    (m) => !m.status || m.status === "studying"
  ).length;
  const breakCount = allMembers.filter((m) => m.status === "break").length;

  // ── Cheer handler ──
  const handleCheer = useCallback((userId: string, emoji: string) => {
    const id = `${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const cheer: FloatingCheer = { id, userId, emoji, createdAt: Date.now() };
    setCheers((prev) => [...prev, cheer]);

    // Auto-remove after 2 seconds
    setTimeout(() => {
      setCheers((prev) => prev.filter((c) => c.id !== id));
    }, 2000);
  }, []);

  // ── Build desk member for card ──
  function toDeskMember(m: LiveMember): DeskMember {
    return {
      user_id: m.user_id,
      display_name: m.display_name,
      avatar_url: m.avatar_url,
      subject: m.subject,
      started_at: m.started_at,
      studicon_code: m.studicon_code,
      status: m.status ?? "studying",
      isPro: m.isPro,
    };
  }

  return (
    <section
      aria-labelledby="study-hall-heading"
      className={`rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60 ${className ?? ""}`}
    >
      {/* Header stats bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex items-center gap-3">
          {/* Live dot + studying count */}
          <div className="flex items-center gap-1.5">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            <h2
              id="study-hall-heading"
              className="text-sm font-bold text-foreground"
            >
              {studyingCount} Studying Now
            </h2>
          </div>

          {/* Break count */}
          {breakCount > 0 && (
            <span className="text-xs font-semibold text-muted-foreground">
              · {breakCount} on Break
            </span>
          )}
        </div>

        <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
          <Sparkles className="size-3 text-accent" />
          Real-time synced
        </span>
      </div>

      {/* Filter tabs */}
      <div className="mt-3 flex gap-1.5">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              activeTab === tab.key
                ? "bg-brand text-white"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Desk grid or empty state */}
      {filteredMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <span className="text-4xl" role="img" aria-label="desk">
            🪑
          </span>
          <p className="text-sm font-bold text-foreground">
            Be the first to sit down!
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Start your timer to claim a desk and study with friends in
            real-time.
          </p>
        </div>
      ) : (
        <div className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.map((m) => (
            <div key={m.user_id} className="relative">
              <YPTDeskCard
                member={toDeskMember(m)}
                now={now}
                onCheer={handleCheer}
                isOwnDesk={m.user_id === user?.id}
              />

              {/* Floating cheer emojis */}
              {cheers
                .filter((c) => c.userId === m.user_id)
                .map((c) => (
                  <span
                    key={c.id}
                    className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 animate-bounce text-2xl opacity-0"
                    style={{
                      animation: "cheerFloat 2s ease-out forwards",
                    }}
                  >
                    {c.emoji}
                  </span>
                ))}
            </div>
          ))}
        </div>
      )}

      {/* Inline keyframe animation for floating cheers */}
      <style>{`
        @keyframes cheerFloat {
          0% {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateX(-50%) translateY(-80px);
          }
        }
      `}</style>
    </section>
  );
}
