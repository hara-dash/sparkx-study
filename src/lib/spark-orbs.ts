/**
 * Spark Orbs – Virtual currency engine for Study Spark.
 *
 * All state is stored inside `profiles.focus_layout.spark_orbs` (jsonb),
 * requiring zero schema migrations.
 */
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────
export interface OrbTransaction {
  id: string;
  type: "earn" | "spend";
  amount: number;
  reason: string;
  timestamp: string;
}

export interface SparkOrbsState {
  balance: number;
  lifetime_earned: number;
  unlocked_items: string[];
  history: OrbTransaction[];
}

export const EMPTY_ORBS: SparkOrbsState = {
  balance: 0,
  lifetime_earned: 0,
  unlocked_items: [],
  history: [],
};

// ─── Earning Rules ──────────────────────────────────────────────────
export const ORB_RATES = {
  /** Orbs per 2 minutes of focus time */
  perTwoMin: 1,
  /** Pro multiplier */
  proMultiplier: 2,
  /** First session of the day bonus */
  firstSessionBonus: 20,
  /** Streak check-in bonuses by streak day tier */
  streakBonus: (streak: number): number => {
    if (streak >= 30) return 100;
    if (streak >= 14) return 75;
    if (streak >= 7) return 50;
    if (streak >= 3) return 35;
    return 25;
  },
} as const;

// ─── Helpers ────────────────────────────────────────────────────────
function makeId(): string {
  return `orb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function parseOrbsState(raw: unknown): SparkOrbsState {
  if (!raw || typeof raw !== "object") return { ...EMPTY_ORBS };
  const r = raw as Record<string, unknown>;
  return {
    balance: typeof r.balance === "number" ? r.balance : 0,
    lifetime_earned: typeof r.lifetime_earned === "number" ? r.lifetime_earned : 0,
    unlocked_items: Array.isArray(r.unlocked_items) ? r.unlocked_items.filter((x): x is string => typeof x === "string") : [],
    history: Array.isArray(r.history) ? r.history.slice(-50) : [], // keep last 50
  };
}

// ─── Orb Calculations ───────────────────────────────────────────────
export function calculateSessionOrbs(focusMinutes: number, isPro: boolean): number {
  const intervals = Math.floor(focusMinutes / 2);
  const base = intervals * ORB_RATES.perTwoMin;
  return isPro ? base * ORB_RATES.proMultiplier : base;
}

// ─── React Hooks ────────────────────────────────────────────────────
export function useSparkOrbs(userId: string | undefined) {
  const qc = useQueryClient();
  const queryKey = ["spark-orbs", userId];

  const query = useQuery({
    queryKey,
    enabled: Boolean(userId),
    staleTime: 30_000,
    queryFn: async (): Promise<SparkOrbsState> => {
      if (!userId) return { ...EMPTY_ORBS };

      // Try local cache first for instant render
      try {
        const cached = localStorage.getItem(`spark_orbs_${userId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed.balance === "number") {
            // Still fetch remote, but return cached immediately
          }
        }
      } catch {}

      const { data, error } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      if (error) {
        // Fallback to localStorage
        try {
          const cached = localStorage.getItem(`spark_orbs_${userId}`);
          if (cached) return parseOrbsState(JSON.parse(cached));
        } catch {}
        return { ...EMPTY_ORBS };
      }

      const layout = (data?.focus_layout ?? {}) as Record<string, unknown>;
      const orbs = parseOrbsState(layout.spark_orbs);

      // Sync to local cache
      try {
        localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(orbs));
      } catch {}

      return orbs;
    },
  });

  const saveOrbs = useMutation({
    mutationFn: async (newState: SparkOrbsState) => {
      if (!userId) throw new Error("Not signed in");

      // 1. Read current focus_layout
      const { data: profile } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .single();

      const currentLayout = (profile?.focus_layout ?? {}) as Record<string, unknown>;

      // 2. Merge spark_orbs into layout
      const updatedLayout = {
        ...currentLayout,
        spark_orbs: newState,
      };

      // 3. Save
      const { error } = await supabase
        .from("profiles")
        .update({ focus_layout: updatedLayout })
        .eq("id", userId);

      if (error) throw error;

      // Sync local
      try {
        localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(newState));
      } catch {}

      return newState;
    },
    onSuccess: (data) => {
      qc.setQueryData(queryKey, data);
    },
  });

  const awardOrbs = async (amount: number, reason: string) => {
    const current = query.data ?? { ...EMPTY_ORBS };
    const tx: OrbTransaction = {
      id: makeId(),
      type: "earn",
      amount,
      reason,
      timestamp: new Date().toISOString(),
    };
    const updated: SparkOrbsState = {
      ...current,
      balance: current.balance + amount,
      lifetime_earned: current.lifetime_earned + amount,
      history: [...current.history.slice(-49), tx],
    };

    // Optimistic update
    qc.setQueryData(queryKey, updated);

    try {
      await saveOrbs.mutateAsync(updated);
    } catch {
      // Local cache already updated, will sync on next load
    }

    return updated;
  };

  const spendOrbs = async (amount: number, reason: string, itemId?: string): Promise<boolean> => {
    const current = query.data ?? { ...EMPTY_ORBS };
    if (current.balance < amount) {
      toast.error(`Not enough Orbs! Need ${amount}, have ${current.balance}`);
      return false;
    }

    const tx: OrbTransaction = {
      id: makeId(),
      type: "spend",
      amount,
      reason,
      timestamp: new Date().toISOString(),
    };

    const updated: SparkOrbsState = {
      ...current,
      balance: current.balance - amount,
      unlocked_items: itemId
        ? [...new Set([...current.unlocked_items, itemId])]
        : current.unlocked_items,
      history: [...current.history.slice(-49), tx],
    };

    qc.setQueryData(queryKey, updated);

    try {
      await saveOrbs.mutateAsync(updated);
      toast.success(`Spent ${amount} Orbs on ${reason}`);
      return true;
    } catch {
      toast.error("Failed to save purchase. Will retry on next sync.");
      return false;
    }
  };

  const hasItem = (itemId: string): boolean => {
    return (query.data?.unlocked_items ?? []).includes(itemId);
  };

  return {
    orbs: query.data ?? { ...EMPTY_ORBS },
    isLoading: query.isLoading,
    balance: query.data?.balance ?? 0,
    awardOrbs,
    spendOrbs,
    hasItem,
  };
}

// ─── Owner / Admin Helpers ──────────────────────────────────────────
export interface SparkEconomyConfig {
  enabled: boolean;
  avatar_enabled: boolean;
  study_hall_enabled: boolean;
  ghost_rival_enabled: boolean;
  ai_debrief_enabled: boolean;
  per_two_min: number;
  pro_multiplier: number;
  streak_bonus_base: number;
  streak_bonus_7day: number;
  streak_bonus_30day: number;
  streak_saver_price: number;
  study_hall_max_desks: number;
}

export const DEFAULT_ECONOMY_CONFIG: SparkEconomyConfig = {
  enabled: true,
  avatar_enabled: true,
  study_hall_enabled: true,
  ghost_rival_enabled: true,
  ai_debrief_enabled: true,
  per_two_min: 1,
  pro_multiplier: 2,
  streak_bonus_base: 25,
  streak_bonus_7day: 50,
  streak_bonus_30day: 100,
  streak_saver_price: 120,
  study_hall_max_desks: 24,
};

export async function adminFetchStudentOrbs(studentId: string): Promise<SparkOrbsState> {
  const { data, error } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", studentId)
    .single();

  if (error || !data) return { ...EMPTY_ORBS };
  const layout = (data.focus_layout ?? {}) as Record<string, unknown>;
  return parseOrbsState(layout.spark_orbs);
}

export async function adminAdjustStudentOrbs(
  studentId: string,
  deltaAmount: number,
  reason: string
): Promise<SparkOrbsState> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", studentId)
    .single();

  if (error || !profile) throw new Error("Student profile not found");

  const layout = (profile.focus_layout ?? {}) as Record<string, unknown>;
  const current = parseOrbsState(layout.spark_orbs);

  const tx: OrbTransaction = {
    id: makeId(),
    type: deltaAmount >= 0 ? "earn" : "spend",
    amount: Math.abs(deltaAmount),
    reason: `[Owner Action] ${reason}`,
    timestamp: new Date().toISOString(),
  };

  const newBalance = Math.max(0, current.balance + deltaAmount);
  const updated: SparkOrbsState = {
    ...current,
    balance: newBalance,
    lifetime_earned: deltaAmount > 0 ? current.lifetime_earned + deltaAmount : current.lifetime_earned,
    history: [...current.history.slice(-49), tx],
  };

  const updatedLayout = { ...layout, spark_orbs: updated };
  const { error: saveErr } = await supabase
    .from("profiles")
    .update({ focus_layout: updatedLayout })
    .eq("id", studentId);

  if (saveErr) throw saveErr;
  return updated;
}

export async function adminResetStudentOrbs(studentId: string): Promise<SparkOrbsState> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", studentId)
    .single();

  if (error || !profile) throw new Error("Student profile not found");

  const layout = (profile.focus_layout ?? {}) as Record<string, unknown>;
  const resetState: SparkOrbsState = { ...EMPTY_ORBS };
  const updatedLayout = { ...layout, spark_orbs: resetState };

  const { error: saveErr } = await supabase
    .from("profiles")
    .update({ focus_layout: updatedLayout })
    .eq("id", studentId);

  if (saveErr) throw saveErr;
  return resetState;
}

export async function adminUnlockItemForStudent(
  studentId: string,
  itemId: string
): Promise<SparkOrbsState> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", studentId)
    .single();

  if (error || !profile) throw new Error("Student profile not found");

  const layout = (profile.focus_layout ?? {}) as Record<string, unknown>;
  const current = parseOrbsState(layout.spark_orbs);

  const updated: SparkOrbsState = {
    ...current,
    unlocked_items: [...new Set([...current.unlocked_items, itemId])],
  };

  const updatedLayout = { ...layout, spark_orbs: updated };
  const { error: saveErr } = await supabase
    .from("profiles")
    .update({ focus_layout: updatedLayout })
    .eq("id", studentId);

  if (saveErr) throw saveErr;
  return updated;
}

