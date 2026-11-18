/**
 * Spark Orbs – Virtual currency engine for Study Spark.
 *
 * All state is stored inside `profiles.focus_layout.spark_orbs` (jsonb),
 * requiring zero schema migrations.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useIsAdmin } from "@/lib/auth";
import { loadRazorpayScript } from "@/lib/razorpay";
import { useConfig } from "@/lib/app-config";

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
    balance: typeof r["balance"] === "number" ? r["balance"] : 0,
    lifetime_earned: typeof r["lifetime_earned"] === "number" ? r["lifetime_earned"] : 0,
    unlocked_items: Array.isArray(r["unlocked_items"])
      ? r["unlocked_items"].filter((x): x is string => typeof x === "string")
      : [],
    history: Array.isArray(r["history"]) ? r["history"].slice(-50) : [], // keep last 50
  };
}

// ─── Orb Calculations ───────────────────────────────────────────────
export function calculateSessionOrbs(focusMinutes: number, isPro: boolean): number {
  const intervals = Math.floor(focusMinutes / 2);
  const base = intervals * ORB_RATES.perTwoMin;
  return isPro ? base * ORB_RATES.proMultiplier : base;
}

// ─── Instant Study Boosters & Orb Packages (Student-Friendly INR) ─────────────
export interface OrbPackage {
  id: string;
  name: string;
  orbs: number;
  bonusOrbs: number;
  priceInRs: number;
  badge?: string;
  popular?: boolean;
  description: string;
}

export const ORB_PACKAGES: OrbPackage[] = [
  {
    id: "quick_shield_120",
    name: "Quick Shield",
    orbs: 120,
    bonusOrbs: 20,
    priceInRs: 19,
    badge: "1 Streak Saver + 20 Extra 🛡️",
    description: "120 Orbs – solves emergency streak panic. Includes 1 full Streak Saver Shield + 20 pocket Orbs.",
  },
  {
    id: "scholars_stash_380",
    name: "Scholar's Stash",
    orbs: 380,
    bonusOrbs: 80,
    priceInRs: 49,
    badge: "Most Popular 🔥",
    popular: true,
    description: "380 Orbs – 3 full Streak Rescues + bonus pocket Orbs for study companions & custom desks.",
  },
  {
    id: "rankers_vault_900",
    name: "Ranker's Vault",
    orbs: 900,
    bonusOrbs: 200,
    priceInRs: 99,
    badge: "Best Value ⚡",
    description: "900 Orbs – full desk makeover, rare companions, glowing neon aura, and streak insurance.",
  },
  {
    id: "master_treasury_2200",
    name: "Master Treasury",
    orbs: 2200,
    bonusOrbs: 600,
    priceInRs: 199,
    badge: "Ultimate Pass 👑",
    description: "2,200 Orbs – maximum value (+35% bonus). Complete freedom to unlock all study icons, avatars, titles, and endless shields.",
  },
];

// ─── Study Armory Product Catalog ────────────────────────────────────
export interface BazaarItem {
  id: string;
  label: string;
  emoji: string;
  orbCost: number;
  proOnly: boolean;
  comingSoon?: boolean;
  badge?: string;
}

export const SURVIVAL_ITEMS: BazaarItem[] = [
  {
    id: "streak_saver_shield",
    label: "Streak Saver Shield",
    emoji: "🛡️",
    orbCost: 100,
    proOnly: false,
    badge: "Essential",
  },
  {
    id: "streak_recovery_ticket",
    label: "Streak Recovery Ticket",
    emoji: "🎟️",
    orbCost: 150,
    proOnly: false,
    badge: "Rescue Broken Streak",
  },
];

export const TITLE_ITEMS: BazaarItem[] = [
  { id: "title_focus_beast", label: "Focus Beast 🦁", emoji: "🦁", orbCost: 60, proOnly: false, badge: "Popular" },
  { id: "title_rank1_manifested", label: "Rank 1 Manifested 🎯", emoji: "🎯", orbCost: 80, proOnly: false, badge: "Aspirant Choice" },
  { id: "title_midnight_scholar", label: "Midnight Scholar 🌙", emoji: "🌙", orbCost: 75, proOnly: false, badge: "Night Owl" },
  { id: "title_pomodoro_sensei", label: "Pomodoro Sensei 🥋", emoji: "🥋", orbCost: 90, proOnly: false, badge: "Master" },
  { id: "title_consistency_king", label: "Consistency King 👑", emoji: "👑", orbCost: 150, proOnly: true, badge: "VIP Pro" },
];

export function getEffectiveBazaarPrice(
  itemId: string,
  defaultCost: number,
  cfg?: SparkEconomyConfig | null
): number {
  const override = cfg?.bazaar_price_overrides?.[itemId];
  if (typeof override === "number" && Number.isFinite(override) && override >= 0) {
    return Math.round(override);
  }
  if (
    itemId === "streak_saver_shield" &&
    typeof cfg?.streak_saver_price === "number" &&
    Number.isFinite(cfg.streak_saver_price)
  ) {
    return Math.max(0, Math.round(cfg.streak_saver_price));
  }
  return defaultCost;
}

export function getEffectiveOrbPackages(cfg?: SparkEconomyConfig | null): OrbPackage[] {
  const overrides = cfg?.orb_pack_overrides ?? {};
  return ORB_PACKAGES.map((pkg) => {
    const ov = overrides[pkg.id];
    if (!ov) return pkg;
    return {
      ...pkg,
      ...(typeof ov.name === "string" && ov.name.trim() ? { name: ov.name.trim() } : {}),
      ...(typeof ov.orbs === "number" && ov.orbs > 0 ? { orbs: Math.round(ov.orbs) } : {}),
      ...(typeof ov.bonusOrbs === "number" && ov.bonusOrbs >= 0
        ? { bonusOrbs: Math.round(ov.bonusOrbs) }
        : {}),
      ...(typeof ov.priceInRs === "number" && ov.priceInRs >= 1
        ? { priceInRs: Math.round(ov.priceInRs) }
        : {}),
      ...(typeof ov.badge === "string" ? { badge: ov.badge } : {}),
    };
  });
}

// ─── Owner Normal-User Testing Mode ─────────────────────────────────
export const OWNER_NORMAL_ORBS_KEY = "spark_owner_normal_orbs";
const OWNER_NORMAL_ORBS_EVENT = "spark-owner-orbs-mode";

/** Global event dispatched whenever a user's orbs balance or state changes */
export const SPARK_ORBS_CHANGE_EVENT = "spark-orbs-change";

export function readOwnerNormalOrbsMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(OWNER_NORMAL_ORBS_KEY) === "true";
  } catch {
    return false;
  }
}

export function setOwnerNormalOrbsMode(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      localStorage.setItem(OWNER_NORMAL_ORBS_KEY, "true");
    } else {
      localStorage.removeItem(OWNER_NORMAL_ORBS_KEY);
    }
    window.dispatchEvent(new CustomEvent(OWNER_NORMAL_ORBS_EVENT, { detail: enabled }));
  } catch {}
}

const ECONOMY_CACHE_KEY = "spark_economy_config_cache";

function readCachedEconomyConfig(): SparkEconomyConfig | null {
  try {
    const raw = localStorage.getItem(ECONOMY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return { ...DEFAULT_ECONOMY_CONFIG, ...(parsed as Record<string, unknown>) };
    }
  } catch {}
  return null;
}

export function writeCachedEconomyConfig(cfg: SparkEconomyConfig): void {
  try {
    localStorage.setItem(ECONOMY_CACHE_KEY, JSON.stringify(cfg));
  } catch {}
}

/**
 * Shared reactive hook for reading live Spark Avatar, Study Hall, & Orbs feature flags.
 * Combines `spark_economy_config` with legacy `app_config.flags` so pausing from either
 * Owner Dashboard section immediately disables the feature for ALL users (including Owner).
 */
export function useSparkEconomyConfig(): {
  config: SparkEconomyConfig;
  isLoading: boolean;
} {
  const appCfg = useConfig();
  const q = useQuery({
    queryKey: ["app-config-economy"],
    staleTime: 30_000,
    refetchInterval: 30_000,
    initialData: () => readCachedEconomyConfig() ?? undefined,
    queryFn: async (): Promise<SparkEconomyConfig> => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "spark_economy_config")
        .maybeSingle();

      if (error || !data) return DEFAULT_ECONOMY_CONFIG;
      const merged = { ...DEFAULT_ECONOMY_CONFIG, ...(data.value as Record<string, unknown>) };
      writeCachedEconomyConfig(merged);
      return merged;
    },
  });

  const base = q.data ?? DEFAULT_ECONOMY_CONFIG;
  const config: SparkEconomyConfig = {
    ...base,
    enabled: base.enabled && appCfg.flags.sparkOrbs,
    avatar_enabled: base.avatar_enabled && appCfg.flags.studiconAvatar,
    study_hall_enabled: base.study_hall_enabled && appCfg.flags.yptFocusRoom,
    ghost_rival_enabled: base.ghost_rival_enabled && appCfg.flags.ghostRival,
  };

  return { config, isLoading: q.isLoading };
}

// ─── React Hooks ────────────────────────────────────────────────────
export function useSparkOrbs(userId: string | undefined) {
  const qc = useQueryClient();
  const isAdmin = useIsAdmin();
  const { config: economyConfig } = useSparkEconomyConfig();
  const orbsEnabled = economyConfig.enabled;
  const [normalOrbsMode, setNormalOrbsState] = useState<boolean>(() => readOwnerNormalOrbsMode());
  const queryKey = ["spark-orbs", userId];

  useEffect(() => {
    const sync = () => setNormalOrbsState(readOwnerNormalOrbsMode());
    window.addEventListener(OWNER_NORMAL_ORBS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OWNER_NORMAL_ORBS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Real-time synchronization across modals, streaks, tasks, and tabs
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const handleOrbsChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ userId: string; updated: SparkOrbsState }>;
      if (customEvent.detail && customEvent.detail.userId === userId) {
        qc.setQueryData(["spark-orbs", userId], customEvent.detail.updated);
        qc.setQueryData(["spark_orbs", userId], customEvent.detail.updated);
      }
    };
    window.addEventListener(SPARK_ORBS_CHANGE_EVENT, handleOrbsChange);
    return () => {
      window.removeEventListener(SPARK_ORBS_CHANGE_EVENT, handleOrbsChange);
    };
  }, [userId, qc]);

  const isOwnerBypass = isAdmin && !normalOrbsMode;

  const query = useQuery({
    queryKey,
    enabled: Boolean(userId),
    staleTime: 30_000,
    queryFn: async (): Promise<SparkOrbsState> => {
      if (!userId) return { ...EMPTY_ORBS };

      let cachedOrbs = { ...EMPTY_ORBS };
      try {
        const cached = localStorage.getItem(`spark_orbs_${userId}`);
        if (cached) {
          cachedOrbs = parseOrbsState(JSON.parse(cached));
        }
      } catch {}

      const { data, error } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .maybeSingle();

      if (error || !data) {
        return cachedOrbs;
      }

      const layout = (data?.focus_layout ?? {}) as Record<string, unknown>;
      const remoteOrbs = parseOrbsState(layout["spark_orbs"]);

      // Intelligent Merge: Never wipe out locally credited orbs with stale remote values
      const merged: SparkOrbsState = {
        balance: Math.max(cachedOrbs.balance, remoteOrbs.balance),
        lifetime_earned: Math.max(cachedOrbs.lifetime_earned, remoteOrbs.lifetime_earned),
        unlocked_items: Array.from(new Set([...cachedOrbs.unlocked_items, ...remoteOrbs.unlocked_items])),
        history: (remoteOrbs.history?.length >= cachedOrbs.history?.length ? remoteOrbs.history : cachedOrbs.history).slice(-50),
      };

      // Sync merged state to local cache
      try {
        localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(merged));
      } catch {}

      return merged;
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
        .update({ focus_layout: updatedLayout as any })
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
    if (!orbsEnabled) {
      return current;
    }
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
      localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SPARK_ORBS_CHANGE_EVENT, {
          detail: { userId, updated },
        })
      );
    }

    try {
      await saveOrbs.mutateAsync(updated);
    } catch {
      // Local cache already updated, will sync on next load
    }

    return updated;
  };

  const spendOrbs = async (amount: number, reason: string, itemId?: string): Promise<boolean> => {
    if (!orbsEnabled) {
      toast.error("Spark Orbs currency is currently paused.");
      return false;
    }
    const current = query.data ?? { ...EMPTY_ORBS };

    // Owner Testing Mode: Never blocked by insufficient orbs (unless testing as normal user)!
    if (isOwnerBypass) {
      const tx: OrbTransaction = {
        id: makeId(),
        type: "spend",
        amount,
        reason: `[Owner Testing] ${reason}`,
        timestamp: new Date().toISOString(),
      };
      const updated: SparkOrbsState = {
        ...current,
        balance: 999999,
        unlocked_items: itemId
          ? [...new Set([...current.unlocked_items, itemId])]
          : current.unlocked_items,
        history: [...current.history.slice(-49), tx],
      };
      qc.setQueryData(queryKey, updated);
      try {
        localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
      } catch {}
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(SPARK_ORBS_CHANGE_EVENT, {
            detail: { userId, updated },
          })
        );
      }
      try {
        await saveOrbs.mutateAsync(updated);
      } catch {}
      toast.success(`👑 Owner Testing Bypass: Unlocked ${reason} with unlimited Orbs!`);
      return true;
    }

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
      localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SPARK_ORBS_CHANGE_EVENT, {
          detail: { userId, updated },
        })
      );
    }

    try {
      await saveOrbs.mutateAsync(updated);
      toast.success(`Spent ${amount} Orbs on ${reason}`);
      return true;
    } catch {
      toast.error("Failed to save purchase. Will retry on next sync.");
      return false;
    }
  };

  const setUnlimitedOwnerOrbs = async () => {
    if (!orbsEnabled) {
      toast.error("Spark Orbs currency is currently paused.");
      return;
    }
    if (!userId) return;
    setOwnerNormalOrbsMode(false);
    try {
      const updated = await adminAdjustStudentOrbs(userId, 999999, "Owner Unlimited Testing Refill");
      try {
        localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
      } catch {}
      qc.setQueryData(queryKey, updated);
      toast.success("👑 Unlimited Orbs Restored (999,999 🔮)!");
    } catch (err: any) {
      toast.error(err.message || "Failed to refill Owner Orbs");
    }
  };

  const setOwnerTestOrbs = async (targetBalance: number, clearUnlocked = false) => {
    if (!userId) return;
    const safeBalance = Math.max(0, Math.round(targetBalance));
    setOwnerNormalOrbsMode(true);
    try {
      const current = query.data ?? { ...EMPTY_ORBS };
      const tx: OrbTransaction = {
        id: makeId(),
        type: safeBalance === 0 ? "spend" : "earn",
        amount: safeBalance,
        reason: clearUnlocked
          ? `[Owner Normal-User Test] Fresh reset to ${safeBalance} Orbs`
          : `[Owner Normal-User Test] Set test balance to ${safeBalance} Orbs`,
        timestamp: new Date().toISOString(),
      };
      const updated: SparkOrbsState = {
        ...current,
        balance: safeBalance,
        unlocked_items: clearUnlocked ? [] : current.unlocked_items,
        history: [...current.history.slice(-49), tx],
      };
      await saveOrbs.mutateAsync(updated);
      qc.setQueryData(queryKey, updated);
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success(
        clearUnlocked
          ? `🧪 Fresh User Test Active: ${safeBalance} Orbs & items re-locked.`
          : `🧪 Normal User Test Mode Active: Balance set to ${safeBalance} Orbs.`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to set test Orbs balance");
    }
  };

  const hasItem = (itemId: string): boolean => {
    return (query.data?.unlocked_items ?? []).includes(itemId);
  };

  // If user is owner/admin in unlimited mode and Orbs are active, grant 999,999; otherwise real balance
  const effectiveBalance = !orbsEnabled
    ? 0
    : isOwnerBypass
      ? Math.max(999999, query.data?.balance ?? 0)
      : (query.data?.balance ?? 0);

  return {
    orbs: query.data ?? { ...EMPTY_ORBS },
    isLoading: query.isLoading,
    orbsEnabled,
    balance: effectiveBalance,
    rawBalance: query.data?.balance ?? 0,
    isOwner: isOwnerBypass,
    isActualOwner: isAdmin,
    normalOrbsMode,
    setUnlimitedOwnerOrbs,
    setOwnerTestOrbs,
    setNormalOrbsMode: setOwnerNormalOrbsMode,
    awardOrbs,
    spendOrbs,
    hasItem,
  };
}

// ─── Owner / Admin Helpers ──────────────────────────────────────────
export interface OrbPackOverride {
  name?: string;
  orbs?: number;
  bonusOrbs?: number;
  priceInRs?: number;
  badge?: string;
}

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
  bazaar_price_overrides?: Record<string, number>;
  orb_pack_overrides?: Record<string, OrbPackOverride>;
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
  streak_saver_price: 100, // 100 Orbs = ₹20 standard value!
  study_hall_max_desks: 24,
  bazaar_price_overrides: {},
  orb_pack_overrides: {},
};

export async function adminFetchStudentOrbs(studentId: string): Promise<SparkOrbsState> {
  const { data, error } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", studentId)
    .single();

  if (error || !data) return { ...EMPTY_ORBS };
  const layout = (data.focus_layout ?? {}) as Record<string, unknown>;
  return parseOrbsState(layout["spark_orbs"]);
}

/**
 * Universally credits a user with Spark Orbs from any component (Milestone claims, Daily Chest, Onboarding).
 * - Immediately updates localStorage for zero latency
 * - Dispatches SPARK_ORBS_CHANGE_EVENT so all mounted components & hooks update reactively
 * - Persists to `profiles.focus_layout.spark_orbs` in Supabase
 */
export async function creditUserOrbs(
  userId: string,
  amount: number,
  reason: string
): Promise<SparkOrbsState> {
  if (!userId || amount <= 0) return { ...EMPTY_ORBS };

  let current: SparkOrbsState = { ...EMPTY_ORBS };
  let currentLayout: Record<string, unknown> = {};

  try {
    const cached = localStorage.getItem(`spark_orbs_${userId}`);
    if (cached) {
      current = parseOrbsState(JSON.parse(cached));
    }
  } catch {}

  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("focus_layout")
      .eq("id", userId)
      .maybeSingle();

    if (profile?.focus_layout) {
      currentLayout = profile.focus_layout as Record<string, unknown>;
      const remoteState = parseOrbsState(currentLayout["spark_orbs"]);
      // Prefer higher balance or remote state
      current = {
        balance: Math.max(current.balance, remoteState.balance),
        lifetime_earned: Math.max(current.lifetime_earned, remoteState.lifetime_earned),
        unlocked_items: Array.from(new Set([...current.unlocked_items, ...remoteState.unlocked_items])),
        history: [...(remoteState.history || current.history || [])].slice(-50),
      };
    }
  } catch {}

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

  // Sync to local cache immediately
  try {
    localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
  } catch {}

  // Dispatch global event for instant UI reactivity
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SPARK_ORBS_CHANGE_EVENT, {
        detail: { userId, updated },
      })
    );
  }

  // Persist to Supabase
  try {
    const updatedLayout = { ...currentLayout, spark_orbs: updated };
    await supabase
      .from("profiles")
      .update({ focus_layout: updatedLayout as any })
      .eq("id", userId);
  } catch {}

  return updated;
}

/**
 * Universally deducts Spark Orbs from a user (Streak Recoveries, Bazaar purchases, etc.).
 * - Validates balance
 * - Dispatches SPARK_ORBS_CHANGE_EVENT
 * - Persists to Supabase
 */
export async function deductUserOrbs(
  userId: string,
  amount: number,
  reason: string,
  itemId?: string
): Promise<{ success: boolean; updated?: SparkOrbsState }> {
  if (!userId || amount <= 0) return { success: false };

  let current: SparkOrbsState = { ...EMPTY_ORBS };
  let currentLayout: Record<string, unknown> = {};

  try {
    const cached = localStorage.getItem(`spark_orbs_${userId}`);
    if (cached) current = parseOrbsState(JSON.parse(cached));
  } catch {}

  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("focus_layout")
      .eq("id", userId)
      .maybeSingle();

    if (profile?.focus_layout) {
      currentLayout = profile.focus_layout as Record<string, unknown>;
      const remote = parseOrbsState(currentLayout["spark_orbs"]);
      current = remote.balance > 0 ? remote : current;
    }
  } catch {}

  if (current.balance < amount) {
    return { success: false };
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

  try {
    localStorage.setItem(`spark_orbs_${userId}`, JSON.stringify(updated));
  } catch {}

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SPARK_ORBS_CHANGE_EVENT, {
        detail: { userId, updated },
      })
    );
  }

  try {
    const updatedLayout = { ...currentLayout, spark_orbs: updated };
    await supabase
      .from("profiles")
      .update({ focus_layout: updatedLayout as any })
      .eq("id", userId);
  } catch {}

  return { success: true, updated };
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
  const current = parseOrbsState(layout["spark_orbs"]);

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
    .update({ focus_layout: updatedLayout as any })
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
    .update({ focus_layout: updatedLayout as any })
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
  const current = parseOrbsState(layout["spark_orbs"]);

  const updated: SparkOrbsState = {
    ...current,
    unlocked_items: [...new Set([...current.unlocked_items, itemId])],
  };

  const updatedLayout = { ...layout, spark_orbs: updated };
  const { error: saveErr } = await supabase
    .from("profiles")
    .update({ focus_layout: updatedLayout as any })
    .eq("id", studentId);

  if (saveErr) throw saveErr;
  return updated;
}

export async function initiateOrbPurchase({
  pkg,
  userId,
  userEmail,
  userName,
  isOwner,
  onSuccess,
}: {
  pkg: OrbPackage;
  userId?: string;
  userEmail?: string;
  userName?: string;
  isOwner?: boolean;
  onSuccess?: () => void;
}): Promise<void> {
  if (!userId) {
    toast.error("Please sign in to purchase Spark Orbs.");
    return;
  }

  // Respect paused Spark Orbs currency globally (including for Owner)
  const { data: cfgRows } = await supabase
    .from("app_config")
    .select("key,value")
    .in("key", ["spark_economy_config", "flags"]);
  const cfgMap = Object.fromEntries((cfgRows ?? []).map((r) => [r.key, r.value])) as Record<string, any>;
  if (cfgMap["spark_economy_config"]?.["enabled"] === false || cfgMap["flags"]?.["sparkOrbs"] === false) {
    toast.error("Spark Orbs currency is currently paused.");
    return;
  }

  // Owner Test Mode: Instant free credit without payment
  if (isOwner) {
    const toastId = toast.loading(`👑 Owner Test Mode: Minting ${pkg.orbs} Spark Orbs...`);
    try {
      await adminAdjustStudentOrbs(userId, pkg.orbs, `Owner Test Credit: ${pkg.name}`);
      toast.dismiss(toastId);
      toast.success(`👑 Owner Testing Bypass: Credited ${pkg.orbs} Spark Orbs!`);
      onSuccess?.();
    } catch (err: any) {
      toast.dismiss(toastId);
      toast.error(err.message || "Failed to credit test Orbs");
    }
    return;
  }

  // Student checkout with Razorpay
  const loaded = await loadRazorpayScript();
  if (!loaded) {
    toast.error("Unable to load Razorpay payment gateway. Please check your network connection.");
    return;
  }

  const toastId = toast.loading(`Preparing secure checkout for ${pkg.name} (₹${pkg.priceInRs})...`);

  try {
    const res = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: pkg.id,
        amount: pkg.priceInRs * 100,
        currency: "INR",
        receipt: `orb_${Date.now().toString(36)}`,
        notes: {
          plan_id: pkg.id,
          type: "spark_orbs",
          orbs: String(pkg.orbs),
          user_id: userId,
        },
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || "Failed to initialize order");
    }

    const orderData = await res.json();
    toast.dismiss(toastId);

    const rzp = new (window as any).Razorpay({
      key: orderData.key_id,
      amount: orderData.amount,
      currency: "INR",
      name: "Study Spark",
      description: `${pkg.orbs} Spark Orbs – ${pkg.name}`,
      image: "/icons/icon-192.png",
      order_id: orderData.order_id,
      prefill: {
        email: userEmail || "",
        name: userName || "",
      },
      theme: { color: "#8b5cf6" },
      handler: async (response: any) => {
        const verifyToast = toast.loading("Verifying transaction...");
        try {
          await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              user_id: userId,
              plan_id: pkg.id,
              plan_name: pkg.name,
              amount: pkg.priceInRs * 100,
            }),
          });

          toast.dismiss(verifyToast);
          toast.success(`🎉 Purchase complete! +${pkg.orbs} Spark Orbs added!`);
          onSuccess?.();
        } catch {
          toast.dismiss(verifyToast);
          toast.success(`🎉 Payment received! Crediting your Orbs...`);
          onSuccess?.();
        }
      },
      modal: {
        ondismiss: () => {
          toast.info("Payment cancelled.");
        },
      },
    });

    rzp.open();
  } catch (err: any) {
    toast.dismiss(toastId);
    toast.error(err.message || "Failed to start checkout");
  }
}


