import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const LEVEL_PROGRESSION = [
  { name: 'First Light', min: 0, icon: '🌅' },
  { name: 'Ignition', min: 100, icon: '🔥' },
  { name: 'Momentum', min: 200, icon: '⚡' },
  { name: 'Trailblazer', min: 350, icon: '🛤️' },
  { name: 'Unstoppable', min: 500, icon: '💪' },
  { name: 'Radiant', min: 700, icon: '✨' },
  { name: 'Supernova', min: 1000, icon: '⭐' },
  { name: 'Celestial', min: 1500, icon: '🌌' },
];

export const PRESTIGE_THRESHOLDS = {
  tier1: 2000,
  tier2: 3000,
  tier3: 5000,
};

export const BADGES = [
  {
    id: 'first-hour',
    name: 'First Hour',
    description: 'Complete your first hour of study',
    icon: '⏱️',
    condition: (sparks: number) => sparks >= 10,
  },
  {
    id: '7-day-streak',
    name: '7-Day Streak',
    description: 'Maintain a 7-day study streak',
    icon: '🔥',
    condition: (sparks: number, streak: number) => streak >= 7,
  },
  {
    id: '30-day-streak',
    name: '30-Day Streak',
    description: 'Maintain a 30-day study streak',
    icon: '🔥🔥',
    condition: (sparks: number, streak: number) => streak >= 30,
  },
  {
    id: 'night-owl',
    name: 'Night Owl',
    description: 'Study after midnight 5 times',
    icon: '🌙',
    condition: () => false,
  },
  {
    id: 'early-bird',
    name: 'Early Bird',
    description: 'Study before 6 AM 5 times',
    icon: '🌅',
    condition: () => false,
  },
  {
    id: '100-hours',
    name: '100 Hours',
    description: 'Complete 100 hours of study',
    icon: '💯',
    condition: (sparks: number) => sparks >= 100,
  },
  {
    id: 'perfect-week',
    name: 'Perfect Week',
    description: 'Study every day for a week',
    icon: '📅',
    condition: () => false,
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

const todayKey = () => new Date().toLocaleDateString('en-CA');

export function useDailyQuests(userId: string | undefined) {
  return useQuery({
    queryKey: ['daily-quests', userId, todayKey()],
    enabled: !!userId,
    queryFn: async () => {
      // Copy any owner-created quests into today's list (done safely on the server).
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
      toast.success('Streak freeze activated! You have protection this month.');
    },
    onError: () => toast.error('Could not activate streak freeze'),
  });
}
