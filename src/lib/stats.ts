// @ts-nocheck -- pending schema/type alignment after external update
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { resolveDisplayName } from "@/lib/privacy-identities";
import { streakFromSessions, type StreakStatus } from "@/lib/streak";

export const SUPPORT_EMAIL = "studysparkx@yahoo.com";
export const BOT_URL = "mailto:studysparkx@yahoo.com";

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

export function streakFromDates(dates: string[], savedDates: string[] = []) {
  const days = new Set([
    ...dates.filter(Boolean).map((d) => new Date(d).toLocaleDateString("en-CA")),
    ...savedDates.filter(Boolean).map((d) => new Date(d).toLocaleDateString("en-CA")),
  ]);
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
            name: resolveDisplayName(p?.display_name, r.user_id),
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

export type MyStatsResult = {
  current: number;
  best: number;
  saverReady: boolean;
  savedDays: number;
  studyDays: number;
  shieldsHeld: number;
  maxShields: number;
  progressToNext: number;
  savedDates: string[];
  status: StreakStatus;
  studiedToday: boolean;
  hasUsedMonthlyFreeze: boolean;
  autoUsedShield?: boolean;
  canRecoverWithSaver?: boolean;
  brokenYesterdayDate?: string;
  streakBeforeBreak?: number;
  studyDates?: string[];
  dailySecondsMap?: Record<string, number>;
};

/** Server + Client computed peak stats (timezone-aware streak incl. streak saver + freeze days). */
export function useMyStats(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-server-stats", userId],
    enabled: !!userId,
    staleTime: 20_000,
    queryFn: async (): Promise<MyStatsResult> => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

      // 1. Call server my_stats RPC
      let r: any = null;
      try {
        const { data: rpcData } = await supabase.rpc("my_stats", { _tz: tz });
        r = rpcData?.[0];
      } catch (err) {
        console.warn("my_stats RPC warning:", err);
      }

      // 2. Fetch study sessions for accurate shield / streak calculation
      // Note: Column is seconds (not duration_seconds) in study_sessions table
      const { data: sessions } = await supabase
        .from("study_sessions")
        .select("ended_at, seconds, started_at")
        .eq("user_id", userId!)
        .eq("is_active", false)
        .order("ended_at", { ascending: false })
        .limit(300);

      const dailySecondsMap: Record<string, number> = {};
      const uniqueStudyDays = new Set<string>();
      (sessions ?? []).forEach((s: any) => {
        if (!s.ended_at) return;
        const dStr = s.ended_at.slice(0, 10);
        uniqueStudyDays.add(dStr);
        dailySecondsMap[dStr] = (dailySecondsMap[dStr] || 0) + (s.seconds || 0);
      });
      const studyDates = Array.from(uniqueStudyDays);

      // 3. Fetch user's streak freezes (monthly grace freeze)
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { data: freezes } = await supabase
        .from("streak_freezes")
        .select("covers_date, month, used_at")
        .eq("user_id", userId!);

      const frozenDays = (freezes ?? [])
        .map((f: any) => f.covers_date || f.used_at?.slice(0, 10))
        .filter(Boolean) as string[];

      let localClaimed = false;
      try {
        localClaimed = localStorage.getItem(`study_spark_freeze_${userId}`) === currentMonth;
      } catch {}

      let manualStreak: number | null = null;
      let inventoryShields = 1; // Default: 1 free Streak Saver welcome gift for all users
      let persistedSavedDates: string[] = [];
      let focusLayoutObj: any = {};

      try {
        const { data: pData } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", userId!)
          .maybeSingle();
        const fl = pData?.focus_layout as any;
        focusLayoutObj = fl || {};
        if (typeof fl?.manual_streak === "number" && fl.manual_streak > 0) {
          manualStreak = fl.manual_streak;
        }
        if (typeof fl?.streak_shields === "number") {
          inventoryShields = fl.streak_shields;
        } else {
          try {
            const localS = localStorage.getItem(`spark_shields_${userId}`);
            if (localS !== null) inventoryShields = parseInt(localS, 10);
          } catch {}
        }
        if (Array.isArray(fl?.streak_saved_dates)) {
          persistedSavedDates = fl.streak_saved_dates;
        }
      } catch {}

      const savedBestStreak = typeof focusLayoutObj?.best_streak === "number" ? focusLayoutObj.best_streak : 0;
      const allSavedDays = Array.from(new Set([...frozenDays, ...persistedSavedDates]));
      const sessionDates = (sessions ?? []).map((s: any) => s.ended_at).filter(Boolean);
      const peak = streakFromSessions(sessionDates, tz, new Date(), allSavedDays, inventoryShields);

      // If an available shield was auto-used to bridge yesterday's gap, persist it immediately
      if (peak.autoUsedShield && peak.brokenYesterdayDate) {
        try {
          const updatedFL = {
            ...focusLayoutObj,
            streak_shields: peak.shieldsHeld,
            streak_saved_dates: peak.savedDates,
          };
          await supabase.from("profiles").update({ focus_layout: updatedFL }).eq("id", userId!);
          try {
            localStorage.setItem(`spark_shields_${userId}`, String(peak.shieldsHeld));
          } catch {}
        } catch {}
      }

      const computedStreak = Math.max(r?.current_streak ?? 0, peak.current);
      const currentStreak = manualStreak !== null ? Math.max(manualStreak, computedStreak) : computedStreak;
      const bestStreak = Math.max(r?.best_streak ?? 0, peak.best, currentStreak, savedBestStreak);

      // Persist historical best streak to focus_layout so all-time peaks are never lost
      if (bestStreak > savedBestStreak) {
        try {
          const updatedFL = {
            ...focusLayoutObj,
            best_streak: bestStreak,
          };
          await supabase.from("profiles").update({ focus_layout: updatedFL }).eq("id", userId!);
        } catch {}
      }

      return {
        current: currentStreak,
        best: bestStreak,
        saverReady: peak.saverReady || !!r?.saver_ready,
        savedDays: Math.max(r?.saved_days ?? 0, peak.savedDays),
        studyDays: r?.study_days ?? sessionDates.length,
        shieldsHeld: peak.shieldsHeld,
        maxShields: peak.maxShields,
        progressToNext: peak.progressToNext,
        savedDates: peak.savedDates,
        status: peak.status,
        studiedToday: peak.studiedToday,
        hasUsedMonthlyFreeze: false,
        autoUsedShield: peak.autoUsedShield,
        canRecoverWithSaver: peak.canRecoverWithSaver,
        brokenYesterdayDate: peak.brokenYesterdayDate,
        streakBeforeBreak: peak.streakBeforeBreak,
        studyDates,
        dailySecondsMap,
      };
    },
  });
}

/**
 * Restores a streak broken yesterday using a Streak Saver or Spark Orbs.
 */
export async function restoreBrokenStreak(userId: string, brokenDate: string, costInOrbs = 0) {
  const { data: pData } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", userId)
    .maybeSingle();

  const fl = (pData?.focus_layout as any) || {};
  const currentShields = typeof fl.streak_shields === "number" ? fl.streak_shields : 1;
  const currentDates = Array.isArray(fl.streak_saved_dates) ? fl.streak_saved_dates : [];

  const newShields = costInOrbs > 0 ? currentShields : Math.max(0, currentShields - 1);
  const newDates = Array.from(new Set([...currentDates, brokenDate]));

  const updatedFL = {
    ...fl,
    streak_shields: newShields,
    streak_saved_dates: newDates,
  };

  await supabase.from("profiles").update({ focus_layout: updatedFL }).eq("id", userId);
  try {
    localStorage.setItem(`spark_shields_${userId}`, String(newShields));
  } catch {}
}
