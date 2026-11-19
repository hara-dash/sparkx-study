import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import { levels, levelEmoji, streakFromDates } from '@/lib/stats';

/** Same levels as the rest of the app (lifetime sparks). */
export const LEVEL_PROGRESSION = levels.map((l) => ({ ...l, icon: levelEmoji[l.name] ?? '🌰' }));

export const PRESTIGE_THRESHOLDS = {
  tier1: 2000,
  tier2: 3000,
  tier3: 5000,
};

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "streak" | "focus" | "habit" | "milestone";
  orbReward: number;
  target: number;
  unit: string;
  evaluate: (ctx: {
    sparks: number;
    totalSeconds: number;
    streak: number;
    bestStreak: number;
    shieldsHeld: number;
    nightSessions: number;
    earlySessions: number;
    longestSessionMinutes: number;
    weekendDays: number;
    totalSessions: number;
  }) => { progress: number; max: number; unlocked: boolean };
}

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first-session',
    name: 'Spark Ignition',
    description: 'Complete your very first focused study session',
    icon: '🌱',
    category: 'milestone',
    orbReward: 0,
    target: 1,
    unit: 'session',
    evaluate: ({ totalSessions }) => {
      const p = Math.min(1, totalSessions);
      return { progress: p, max: 1, unlocked: p >= 1 };
    },
  },
  {
    id: 'first-hour',
    name: 'Hour Master',
    description: 'Complete your first full hour (60 mins) of total study',
    icon: '⏱️',
    category: 'milestone',
    orbReward: 0,
    target: 1,
    unit: 'hr',
    evaluate: ({ totalSeconds }) => {
      const hrs = Math.floor(totalSeconds / 3600);
      return { progress: Math.min(1, hrs), max: 1, unlocked: hrs >= 1 };
    },
  },
  {
    id: '3-day-streak',
    name: 'Flame Starter',
    description: 'Ignite your study habit with a 3-day continuous streak',
    icon: '🔥',
    category: 'streak',
    orbReward: 0,
    target: 3,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(3, s), max: 3, unlocked: s >= 3 };
    },
  },
  {
    id: '5-day-streak',
    name: 'Iron Focus',
    description: 'Forge unbreakable resolve with a 5-day continuous streak',
    icon: '⚡',
    category: 'streak',
    orbReward: 0,
    target: 5,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(5, s), max: 5, unlocked: s >= 5 };
    },
  },
  {
    id: '7-day-streak',
    name: 'Weekly Shield Titan',
    description: 'Maintain an unbroken 7-day streak & bank your 1st Streak Saver',
    icon: '🛡️',
    category: 'streak',
    orbReward: 0,
    target: 7,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(7, s), max: 7, unlocked: s >= 7 };
    },
  },
  {
    id: '14-day-streak',
    name: 'Fortnight Master',
    description: 'Conquer a 14-day streak of relentless consistency & unlock Cyber Bot',
    icon: '⚔️',
    category: 'streak',
    orbReward: 0,
    target: 14,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(14, s), max: 14, unlocked: s >= 14 };
    },
  },
  {
    id: '21-day-streak',
    name: 'Deep Work Habit',
    description: '21 days locked in — your study routine is now second nature',
    icon: '🧠',
    category: 'streak',
    orbReward: 0,
    target: 21,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(21, s), max: 21, unlocked: s >= 21 };
    },
  },
  {
    id: '30-day-streak',
    name: '30-Day Legend',
    description: 'A full month of non-stop focus! Flame Phoenix unlocked',
    icon: '👑',
    category: 'streak',
    orbReward: 0,
    target: 30,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(30, s), max: 30, unlocked: s >= 30 };
    },
  },
  {
    id: '50-day-streak',
    name: '50-Day Titan',
    description: 'Unstoppable 50-day streak milestone of pure discipline',
    icon: '🌟',
    category: 'streak',
    orbReward: 0,
    target: 50,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(50, s), max: 50, unlocked: s >= 50 };
    },
  },
  {
    id: '100-day-streak',
    name: '100-Day Centurion',
    description: 'Legendary 100-day study streak — Master of Consistency',
    icon: '🏆',
    category: 'streak',
    orbReward: 0,
    target: 100,
    unit: 'days',
    evaluate: ({ streak, bestStreak }) => {
      const s = Math.max(streak, bestStreak);
      return { progress: Math.min(100, s), max: 100, unlocked: s >= 100 };
    },
  },
  {
    id: 'night-owl',
    name: 'Midnight Scholar',
    description: 'Complete 3 study sessions between midnight and 5:00 AM',
    icon: '🌙',
    category: 'habit',
    orbReward: 0,
    target: 3,
    unit: 'sessions',
    evaluate: ({ nightSessions }) => {
      return { progress: Math.min(3, nightSessions), max: 3, unlocked: nightSessions >= 3 };
    },
  },
  {
    id: 'early-bird',
    name: 'Dawn Conqueror',
    description: 'Complete 3 study sessions between 4:00 AM and 7:00 AM',
    icon: '🌅',
    category: 'habit',
    orbReward: 0,
    target: 3,
    unit: 'sessions',
    evaluate: ({ earlySessions }) => {
      return { progress: Math.min(3, earlySessions), max: 3, unlocked: earlySessions >= 3 };
    },
  },
  {
    id: 'deep-work',
    name: 'Focus Marathoner',
    description: 'Complete a single continuous session of 90+ minutes',
    icon: '🧠',
    category: 'focus',
    orbReward: 0,
    target: 90,
    unit: 'min',
    evaluate: ({ longestSessionMinutes }) => {
      return {
        progress: Math.min(90, longestSessionMinutes),
        max: 90,
        unlocked: longestSessionMinutes >= 90,
      };
    },
  },
  {
    id: '10-hours',
    name: 'Focus Apprentice',
    description: 'Accumulate 10 total hours of focused learning',
    icon: '⚡',
    category: 'focus',
    orbReward: 0,
    target: 10,
    unit: 'hrs',
    evaluate: ({ totalSeconds }) => {
      const hrs = Math.floor(totalSeconds / 3600);
      return { progress: Math.min(10, hrs), max: 10, unlocked: hrs >= 10 };
    },
  },
  {
    id: '100-hours',
    name: 'Centurion Scholar',
    description: 'Conquer 100 total hours of deep study',
    icon: '💯',
    category: 'focus',
    orbReward: 0,
    target: 100,
    unit: 'hrs',
    evaluate: ({ totalSeconds }) => {
      const hrs = Math.floor(totalSeconds / 3600);
      return { progress: Math.min(100, hrs), max: 100, unlocked: hrs >= 100 };
    },
  },
  {
    id: 'shield-master',
    name: 'Aegis Defender',
    description: 'Equip and hold 2 or more Streak Savers in your vault',
    icon: '🛡️',
    category: 'milestone',
    orbReward: 0,
    target: 2,
    unit: 'shields',
    evaluate: ({ shieldsHeld }) => {
      return { progress: Math.min(2, shieldsHeld), max: 2, unlocked: shieldsHeld >= 2 };
    },
  },
  {
    id: 'weekend-warrior',
    name: 'Weekend Warrior',
    description: 'Study on both Saturday and Sunday',
    icon: '🎯',
    category: 'habit',
    orbReward: 0,
    target: 2,
    unit: 'days',
    evaluate: ({ weekendDays }) => {
      return { progress: Math.min(2, weekendDays), max: 2, unlocked: weekendDays >= 2 };
    },
  },
  {
    id: 'celestial-tier',
    name: 'Celestial Ascendant',
    description: 'Reach Celestial Rank (Level 7) in Study Spark',
    icon: '🌌',
    category: 'milestone',
    orbReward: 0,
    target: 1000,
    unit: 'sparks',
    evaluate: ({ sparks }) => {
      return { progress: Math.min(1000, sparks), max: 1000, unlocked: sparks >= 1000 };
    },
  },
];

export function getLevelInfo(sparks: number) {
  const currentIndex = Math.max(
    0,
    LEVEL_PROGRESSION.findIndex((l, i) => {
      const next = LEVEL_PROGRESSION[i + 1];
      return sparks >= l.min && (!next || sparks < next.min);
    })
  );

  const current = LEVEL_PROGRESSION[currentIndex] ?? LEVEL_PROGRESSION[0]!;
  const next = LEVEL_PROGRESSION[currentIndex + 1];
  const prestige = sparks >= PRESTIGE_THRESHOLDS.tier3 ? 3 : sparks >= PRESTIGE_THRESHOLDS.tier2 ? 2 : sparks >= PRESTIGE_THRESHOLDS.tier1 ? 1 : 0;

  const progress = next ? ((sparks - current.min) / (next.min - current.min)) * 100 : 100;

  return {
    current,
    next,
    level: currentIndex + 1,
    sparks,
    progress: Math.min(100, Math.max(0, progress)),
    prestige,
  };
}

export function useUserLevel(userId: string | undefined) {
  return useQuery({
    queryKey: ['user-level', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_levels')
        .select('*')
        .eq('user_id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data || { user_id: userId, sparks: 0, level: 1, prestige: 0 };
    },
  });
}

export function useUserBadges(userId: string | undefined) {
  return useQuery({
    queryKey: ['user-badges', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*, badges(*)')
        .eq('user_id', userId!);
      if (error) throw error;
      return data || [];
    },
  });
}

export interface EvaluatedBadgeItem extends BadgeDefinition {
  progress: number;
  max: number;
  unlocked: boolean;
  progressPercent: number;
}

/**
 * Universal Reactive Badges Hook:
 * Evaluates live user sessions, stats, and milestones against all badge conditions.
 * Automatically persists newly unlocked badges and awards bonus Orbs!
 */
export function useEvaluatedBadges(userId: string | undefined) {
  const qc = useQueryClient();

  return useQuery({
    queryKey: ['user-evaluated-badges', userId],
    enabled: !!userId,
    staleTime: 15_000,
    queryFn: async () => {
      if (!userId) {
        return {
          all: BADGES.map((b) => ({ ...b, progress: 0, max: b.target, unlocked: false, progressPercent: 0 })),
          unlocked: [],
          unlockedCount: 0,
          totalCount: BADGES.length,
        };
      }

      // 1. Fetch study sessions
      const { data: sessions } = await supabase
        .from('study_sessions')
        .select('started_at, ended_at, seconds')
        .eq('user_id', userId)
        .eq('is_active', false)
        .order('ended_at', { ascending: false })
        .limit(300);

      // 2. Fetch profile layout for sparks, streak, shields
      const { data: profile } = await supabase
        .from('profiles')
        .select('focus_layout')
        .eq('id', userId)
        .maybeSingle();

      const fl = (profile?.focus_layout as any) || {};

      // 3. Compute stats metrics
      let totalSeconds = 0;
      let nightSessions = 0;
      let earlySessions = 0;
      let longestSessionMinutes = 0;
      const weekendDaysSet = new Set<string>();

      (sessions || []).forEach((s) => {
        const sec = s.seconds || 0;
        totalSeconds += sec;
        const mins = Math.floor(sec / 60);
        if (mins > longestSessionMinutes) longestSessionMinutes = mins;

        if (s.started_at) {
          const dt = new Date(s.started_at);
          const hr = dt.getHours();
          const day = dt.getDay(); // 0 = Sun, 6 = Sat
          if (hr >= 0 && hr < 5) nightSessions++;
          if (hr >= 4 && hr < 7) earlySessions++;
          if (day === 0 || day === 6) {
            weekendDaysSet.add(s.started_at.slice(0, 10));
          }
        }
      });

      const manualSparks = typeof fl.manual_sparks === 'number' ? fl.manual_sparks : null;
      const sessionSparks = Math.floor(totalSeconds / 360);
      const sparks = Math.max(manualSparks ?? 0, sessionSparks);

      const sessionDates = (sessions || []).map((s) => s.ended_at).filter(Boolean);
      const computedStreak = streakFromDates(sessionDates);
      const manualStreak = typeof fl.manual_streak === 'number' ? fl.manual_streak : null;
      const streak = manualStreak !== null ? Math.max(manualStreak, computedStreak) : Math.max(computedStreak, (sessions?.length || 0) > 0 ? 1 : 0);
      const bestStreak = Math.max(streak, (fl.best_streak as number) || streak);
      const shieldsHeld = typeof fl.streak_shields === 'number' ? fl.streak_shields : 1;
      const totalSessions = sessions?.length || 0;

      const evalContext = {
        sparks,
        totalSeconds,
        streak,
        bestStreak,
        shieldsHeld,
        nightSessions,
        earlySessions,
        longestSessionMinutes,
        weekendDays: weekendDaysSet.size,
        totalSessions,
      };

      // 4. Fetch stored unlocked badges from user_badges and focus_layout
      const { data: dbBadges } = await supabase
        .from('user_badges')
        .select('badge_id')
        .eq('user_id', userId);

      const dbBadgeIds = new Set((dbBadges || []).map((b) => b.badge_id));
      const flBadges = Array.isArray(fl.unlocked_badges) ? fl.unlocked_badges : [];
      const locallyClaimedBadges = new Set<string>(flBadges);

      try {
        const rawLocal = localStorage.getItem(`study_spark_badges_${userId}`);
        if (rawLocal) {
          JSON.parse(rawLocal).forEach((id: string) => locallyClaimedBadges.add(id));
        }
      } catch {}

      const evaluated: EvaluatedBadgeItem[] = [];
      const newlyUnlocked: BadgeDefinition[] = [];

      for (const b of BADGES) {
        const res = b.evaluate(evalContext);
        const isAlreadyClaimed = dbBadgeIds.has(b.id) || locallyClaimedBadges.has(b.id);
        const isUnlocked = res.unlocked || isAlreadyClaimed;
        const progress = isUnlocked ? res.max : res.progress;
        const progressPercent = Math.min(100, Math.round((progress / res.max) * 100));

        evaluated.push({
          ...b,
          progress,
          max: res.max,
          unlocked: isUnlocked,
          progressPercent,
        });

        if (res.unlocked && !isAlreadyClaimed) {
          newlyUnlocked.push(b);
        }
      }

      // Auto-award newly qualified badges
      if (newlyUnlocked.length > 0) {
        const updatedClaimed = Array.from(new Set([...locallyClaimedBadges, ...newlyUnlocked.map((b) => b.id)]));
        try {
          localStorage.setItem(`study_spark_badges_${userId}`, JSON.stringify(updatedClaimed));
          await supabase.from('profiles').update({
            focus_layout: {
              ...fl,
              unlocked_badges: updatedClaimed,
            },
          }).eq('id', userId);
        } catch {}

        for (const b of newlyUnlocked) {
          toast.success(`🏆 Badge Unlocked: ${b.name} (${b.icon})!`);
        }
      }

      const unlockedList = evaluated.filter((b) => b.unlocked);

      return {
        all: evaluated,
        unlocked: unlockedList,
        unlockedCount: unlockedList.length,
        totalCount: evaluated.length,
      };
    },
  });
}

const todayKey = () => new Date().toLocaleDateString('en-CA');

export function useDailyQuests(userId: string | undefined) {
  return useQuery({
    queryKey: ['daily-quests', userId, todayKey()],
    enabled: !!userId,
    queryFn: async () => {
      await supabase.rpc('sync_daily_quests');
      const { data, error } = await supabase
        .from('daily_quests')
        .select('*')
        .eq('user_id', userId!)
        .eq('quest_date', todayKey())
        .order('created_at');
      if (error) throw error;
      return data || [];
    },
  });
}

export function useStreakFreeze(userId: string | undefined) {
  return useQuery({
    queryKey: ['streak-freeze', userId],
    enabled: !!userId,
    queryFn: async () => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { data, error } = await supabase
        .from('streak_freezes')
        .select('*')
        .eq('user_id', userId!)
        .eq('month', currentMonth)
        .maybeSingle();
      if (error) throw error;
      return data || null;
    },
  });
}

/** Adds progress to a quest; the server awards sparks when it's finished. */
export function useProgressQuest(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ questId, amount = 1 }: { questId: string; amount?: number }) => {
      const { data, error } = await supabase.rpc('progress_daily_quest', { _quest_id: questId, _amount: amount });
      if (error) throw error;
      return data?.[0];
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['daily-quests', userId] });
      if (res?.awarded) {
        qc.invalidateQueries({ queryKey: ['user-level', userId] });
        toast.success(`Quest complete! +${res.awarded} sparks ✦`);
      }
    },
    onError: () => toast.error('Could not update quest'),
  });
}

export function useStreakFreezeActivate(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { error } = await supabase.from('streak_freezes').insert({
        user_id: userId!,
        month: currentMonth,
        used_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['streak-freeze', userId] });
      qc.invalidateQueries({ queryKey: ['my-server-stats', userId] });
      toast.success('Streak freeze activated! You have protection this month.');
    },
    onError: () => toast.error('Could not activate streak freeze'),
  });
}
