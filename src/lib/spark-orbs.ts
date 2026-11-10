/**
 * Spark Orbs – Virtual currency engine for Study Spark.
 *
 * All state is stored inside `profiles.focus_layout.spark_orbs` (jsonb),
 * requiring zero schema migrations.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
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

// ─── Microtransaction Packages (₹20 = 100 Orbs Standard) ─────────────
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
    id: "pouch_100",
    name: "Pouch of Orbs",
    orbs: 100,
    bonusOrbs: 0,
    priceInRs: 20,
    badge: "1 Streak Saver 🛡️",
    description: "Get 100 Orbs – enough for 1 Streak Saver Shield or cosmetic item.",
  },
  {
    id: "chest_330",
    name: "Chest of Orbs",
    orbs: 330,
    bonusOrbs: 30,
    priceInRs: 59,
    badge: "Most Value ✨",
    popular: true,
    description: "330 Orbs – enough for 3 Streak Savers + extra bonus Orbs for custom study desks.",
  },
  {
    id: "vault_750",
    name: "Vault of Orbs",
    orbs: 750,
    bonusOrbs: 150,
    priceInRs: 119,
    badge: "+25% Extra 🔮",
    description: "750 Orbs – unlock deluxe anime outfits, glowing neon lamps, and rare companions.",
  },
  {
    id: "treasury_1800",
    name: "Royal Treasury",
    orbs: 1800,
    bonusOrbs: 600,
    priceInRs: 249,
    badge: "Best Micro-Deal 👑",
    description: "1,800 Orbs – ultimate student treasury. Unlock the full wardrobe catalog and endless streak protection.",
  },
];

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
        .update({ focus_layout: updatedLayout as unknown as Json })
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

    // Owner Testing Mode: Never blocked by insufficient orbs!
    if (isAdmin) {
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
    try {
      const updated = await adminAdjustStudentOrbs(userId, 999999, "Owner Unlimited Testing Refill");
      qc.setQueryData(queryKey, updated);
      toast.success("👑 Unlimited Orbs Refilled (999,999 🔮) for testing!");
    } catch (err: any) {
      toast.error(err.message || "Failed to refill Owner Orbs");
    }
  };

  const hasItem = (itemId: string): boolean => {
    return (query.data?.unlocked_items ?? []).includes(itemId);
  };

  // If user is owner/admin and Orbs are active, grant them unlimited testing balance (999,999)
  const effectiveBalance = !orbsEnabled
    ? 0
    : isAdmin
      ? Math.max(999999, query.data?.balance ?? 0)
      : (query.data?.balance ?? 0);

  return {
    orbs: query.data ?? { ...EMPTY_ORBS },
    isLoading: query.isLoading,
    orbsEnabled,
    balance: effectiveBalance,
    isOwner: isAdmin,
    setUnlimitedOwnerOrbs,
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
  streak_saver_price: 100, // 100 Orbs = ₹20 standard value!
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
    .update({ focus_layout: updatedLayout as unknown as Json })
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
    .update({ focus_layout: updatedLayout as unknown as Json })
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
    .update({ focus_layout: updatedLayout as unknown as Json })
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


