import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";

export const BOT_URL = "https://t.me/JeE227_bot";

/** 10 sparks per hour studied. */
export function sparksFromSeconds(seconds: number) {
  return Math.floor((seconds / 3600) * 10);
}

export type Period = "today" | "week" | "month" | "all";

export function periodStart(period: Period): string | null {
  if (period === "all") return null;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (period === "week") d.setDate(d.getDate() - 6);
  if (period === "month") d.setDate(d.getDate() - 29);
  return d.toISOString();
}

export const levels = [
  { name: "Seed", min: 0 },
  { name: "Sprout", min: 100 },
  { name: "Sapling", min: 300 },
  { name: "Young Tree", min: 700 },
  { name: "Blossom", min: 1500 },
  { name: "Mighty Oak", min: 3000 },
  { name: "Ancient Forest", min: 6000 },
  { name: "Celestial", min: 10000 },
];

/** One emoji per level, used by the spark garden card. */
export const levelEmoji: Record<string, string> = {
  Seed: "🌰",
  Sprout: "🌱",
  Sapling: "🌿",
  "Young Tree": "🪴",
  Blossom: "🌸",
  "Mighty Oak": "🌳",
  "Ancient Forest": "🌲",
  Celestial: "🌌",
};

/** The single level system: based on LIFETIME sparks (10 sparks = 1 hour). */
export function levelFor(sparks: number) {
  let index = 0;
  levels.forEach((l, i) => {
    if (sparks >= l.min) index = i;
  });
  const current = levels[index]!;
  const next = levels[index + 1];
  return {
    current,
    next,
    index,
    progress: next ? (sparks - current.min) / (next.min - current.min) : 1,
  };
}

export const streakMilestones = [3, 5, 7, 14, 21, 30, 50, 75, 100, 150, 365];
export function streakFromDates(dates: string[]) {
  const days = new Set(dates.map((d) => new Date(d).toLocaleDateString("en-CA")));
  const cursor = new Date();
  if (!days.has(cursor.toLocaleDateString("en-CA"))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(cursor.toLocaleDateString("en-CA"))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export type LeaderRow = {
  userId: string;
  name: string;
  color: string;
  avatar: string | null;
  seconds: number;
  sparks: number;
  flame: number;
  studyDays: number;
  previousRank: number | null;
};

/** Leaderboard across all users, or limited to userIds (aggregated server-side). */
export function useLeaderboard(period: Period, userIds?: string[]) {
  return useQuery({
    queryKey: ["leaderboard", period, userIds?.join(",") ?? "all"],
    queryFn: async (): Promise<LeaderRow[]> => {
      if (userIds && userIds.length === 0) return [];
      const { data, error } = await supabase.rpc(
        "leaderboard_with_movement",
        userIds ? { _period: period, _user_ids: userIds } : { _period: period },
      );
      if (error) throw error;
      const rows = data ?? [];
      const profiles = await fetchPublicProfiles(rows.map((r) => r.user_id));
      return rows
        .map((r) => {
          const p = profiles.get(r.user_id);
          return {
            userId: r.user_id,
            name: p?.display_name ?? "Student",
            color: p?.color ?? "brand",
            avatar: p?.avatar_url ?? null,
            seconds: Number(r.seconds),
            sparks: Number(r.sparks),
            flame: r.flame,
            studyDays: r.spark_days,
            previousRank: r.previous_rank,
          };
        })
        .sort((a, b) => b.seconds - a.seconds);
    },
  });
}

/** Current user's streak (consecutive study days). */
export function useMyStreak(userId: string | undefined) {
  const q = useMyStats(userId);
  return { ...q, data: q.data?.current };
}

/** Server-computed stats (timezone-aware streak incl. streak saver + freeze days). */
export function useMyStats(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-server-stats", userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async () => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const { data, error } = await supabase.rpc("my_stats", { _tz: tz });
      if (error) throw error;
      const r = data?.[0];
      return {
        current: r?.current_streak ?? 0,
        best: r?.best_streak ?? 0,
        saverReady: !!r?.saver_ready,
        savedDays: r?.saved_days ?? 0,
        studyDays: r?.study_days ?? 0,
      };
    },
  });
}
