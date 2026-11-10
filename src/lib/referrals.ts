import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useConfig } from "@/lib/app-config";
import { useSparkEconomyConfig, SURVIVAL_ITEMS, TITLE_ITEMS } from "@/lib/spark-orbs";
import { STUDYICON_MODELS } from "@/components/studyicon/StudyiconModels";

export interface ReferralGift {
  orbs: number;
  pro_days: number;
  item_id: string;
  custom_label: string;
}

export interface ReferralConfig {
  enabled: boolean;
  beta_badge: boolean;
  headline: string;
  description: string;
  min_focus_minutes: number;
  max_rewards_per_user: number;
  referrer_gift: ReferralGift;
  referee_gift: ReferralGift;
  active_days_enabled: boolean;
  active_days_target: number;
  active_days_gift: ReferralGift;
  active_days_referee_gift: ReferralGift;
  pro_upgrade_enabled: boolean;
  pro_upgrade_gift: ReferralGift;
  pro_upgrade_referee_gift: ReferralGift;
}

const ZERO_GIFT: ReferralGift = { orbs: 0, pro_days: 0, item_id: "", custom_label: "" };

export const DEFAULT_REFERRAL_CONFIG: ReferralConfig = {
  enabled: true,
  beta_badge: true,
  headline: "Refer a Study Partner, Unlock Tiered Rewards",
  description:
    "Share your invite link. Earn rewards when your friend finishes their first session, uses the app for 7 days, or buys SparkX Pro!",
  min_focus_minutes: 5,
  max_rewards_per_user: 50,
  referrer_gift: { orbs: 50, pro_days: 0, item_id: "", custom_label: "" },
  referee_gift: { orbs: 50, pro_days: 0, item_id: "", custom_label: "" },
  active_days_enabled: true,
  active_days_target: 7,
  active_days_gift: { orbs: 50, pro_days: 0, item_id: "", custom_label: "" },
  active_days_referee_gift: { ...ZERO_GIFT },
  pro_upgrade_enabled: true,
  pro_upgrade_gift: { orbs: 250, pro_days: 0, item_id: "", custom_label: "" },
  pro_upgrade_referee_gift: { ...ZERO_GIFT },
};

export interface ReferralRecordView {
  id: string;
  referrer_id: string;
  referrer_name?: string;
  referee_id: string;
  referee_name?: string;
  code_used: string;
  status: "pending" | "qualified" | "revoked";
  referee_focus_seconds: number;
  referee_active_days?: number;
  referee_is_pro?: boolean;
  milestones_claimed?: string[];
  referrer_claims?: string[];
  referee_claims?: string[];
  claimable_for_referrer?: string[];
  claimable_for_referee?: string[];
  milestone_rewards?: Record<string, any>;
  referrer_gift?: ReferralGift | null;
  referee_gift?: ReferralGift | null;
  qualified_at?: string | null;
  rewarded_at?: string | null;
  created_at: string;
}

export interface MyReferralSummary {
  enabled: boolean;
  myCode: string;
  referralsMade: ReferralRecordView[];
  referredBy: ReferralRecordView | null;
  totalOrbsEarned: number;
  claimableCount: number;
  qualifiedCount: number;
  pendingCount: number;
  justRewarded?: boolean;
}

export const REFERRAL_STORAGE_KEY = "study_spark_pending_ref";
const REFERRAL_CACHE_KEY = "spark_referral_config_cache";

function readCachedReferralConfig(): ReferralConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(REFERRAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return mergeReferralConfig(parsed);
    }
  } catch {}
  return null;
}

export function writeCachedReferralConfig(cfg: ReferralConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REFERRAL_CACHE_KEY, JSON.stringify(cfg));
  } catch {}
}

export function mergeReferralConfig(raw: unknown): ReferralConfig {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const mergeGift = (g: unknown, fallback: ReferralGift): ReferralGift => {
    const o = g && typeof g === "object" && !Array.isArray(g) ? (g as Record<string, unknown>) : {};
    return {
      orbs:
        typeof o["orbs"] === "number" && Number.isFinite(o["orbs"])
          ? Math.max(0, Math.round(o["orbs"]))
          : fallback.orbs,
      pro_days:
        typeof o["pro_days"] === "number" && Number.isFinite(o["pro_days"])
          ? Math.max(0, Math.round(o["pro_days"]))
          : fallback.pro_days,
      item_id: typeof o["item_id"] === "string" ? o["item_id"] : fallback.item_id,
      custom_label: typeof o["custom_label"] === "string" ? o["custom_label"] : fallback.custom_label,
    };
  };

  return {
    enabled: typeof obj["enabled"] === "boolean" ? obj["enabled"] : DEFAULT_REFERRAL_CONFIG.enabled,
    beta_badge:
      typeof obj["beta_badge"] === "boolean" ? obj["beta_badge"] : DEFAULT_REFERRAL_CONFIG.beta_badge,
    headline:
      typeof obj["headline"] === "string" && obj["headline"].trim()
        ? obj["headline"]
        : DEFAULT_REFERRAL_CONFIG.headline,
    description:
      typeof obj["description"] === "string" && obj["description"].trim()
        ? obj["description"]
        : DEFAULT_REFERRAL_CONFIG.description,
    min_focus_minutes:
      typeof obj["min_focus_minutes"] === "number" && Number.isFinite(obj["min_focus_minutes"])
        ? Math.max(0, Math.min(180, Math.round(obj["min_focus_minutes"])))
        : DEFAULT_REFERRAL_CONFIG.min_focus_minutes,
    max_rewards_per_user:
      typeof obj["max_rewards_per_user"] === "number" && Number.isFinite(obj["max_rewards_per_user"])
        ? Math.max(1, Math.min(1000, Math.round(obj["max_rewards_per_user"])))
        : DEFAULT_REFERRAL_CONFIG.max_rewards_per_user,
    referrer_gift: mergeGift(obj["referrer_gift"], DEFAULT_REFERRAL_CONFIG.referrer_gift),
    referee_gift: mergeGift(obj["referee_gift"], DEFAULT_REFERRAL_CONFIG.referee_gift),
    active_days_enabled:
      typeof obj["active_days_enabled"] === "boolean"
        ? obj["active_days_enabled"]
        : DEFAULT_REFERRAL_CONFIG.active_days_enabled,
    active_days_target:
      typeof obj["active_days_target"] === "number" && Number.isFinite(obj["active_days_target"])
        ? Math.max(2, Math.min(90, Math.round(obj["active_days_target"])))
        : DEFAULT_REFERRAL_CONFIG.active_days_target,
    active_days_gift: mergeGift(obj["active_days_gift"], DEFAULT_REFERRAL_CONFIG.active_days_gift),
    active_days_referee_gift: mergeGift(
      obj["active_days_referee_gift"],
      DEFAULT_REFERRAL_CONFIG.active_days_referee_gift
    ),
    pro_upgrade_enabled:
      typeof obj["pro_upgrade_enabled"] === "boolean"
        ? obj["pro_upgrade_enabled"]
        : DEFAULT_REFERRAL_CONFIG.pro_upgrade_enabled,
    pro_upgrade_gift: mergeGift(obj["pro_upgrade_gift"], DEFAULT_REFERRAL_CONFIG.pro_upgrade_gift),
    pro_upgrade_referee_gift: mergeGift(
      obj["pro_upgrade_referee_gift"],
      DEFAULT_REFERRAL_CONFIG.pro_upgrade_referee_gift
    ),
  };
}

export function hasGiftReward(gift?: ReferralGift | null): boolean {
  if (!gift) return false;
  return gift.orbs > 0 || gift.pro_days > 0 || Boolean(gift.item_id) || Boolean(gift.custom_label?.trim());
}

export function fallbackReferralCode(userId: string | undefined): string {
  if (!userId) return "";
  return `SPK-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function normalizeReferralCode(code: string | null | undefined): string {
  return String(code ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 24);
}

export function getBazaarGiftCatalogOptions(): { id: string; label: string }[] {
  return [
    ...SURVIVAL_ITEMS.map((item) => ({ id: item.id, label: `${item.emoji} ${item.label}` })),
    ...TITLE_ITEMS.map((item) => ({ id: item.id, label: item.label })),
    ...STUDYICON_MODELS.map((m) => ({ id: `studyicon_${m.id}`, label: `Avatar: ${m.name}` })),
  ];
}

export function formatReferralGift(gift: ReferralGift, orbsEnabled = true): string {
  if (gift.custom_label && gift.custom_label.trim()) {
    return gift.custom_label.trim();
  }
  const parts: string[] = [];
  if (orbsEnabled && gift.orbs > 0) {
    parts.push(`🔮 ${gift.orbs} Orbs`);
  }
  if (gift.pro_days > 0) {
    parts.push(`👑 ${gift.pro_days}d Pro`);
  }
  if (gift.item_id) {
    const found = getBazaarGiftCatalogOptions().find((o) => o.id === gift.item_id);
    parts.push(found ? `🎁 ${found.label}` : `🎁 Bonus Item`);
  }
  return parts.length > 0 ? parts.join(" + ") : "🎁 Mystery Reward";
}

export function captureReferralFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("ref") || params.get("referral");
    const clean = normalizeReferralCode(raw);
    if (clean.length >= 5) {
      localStorage.setItem(REFERRAL_STORAGE_KEY, clean);
      return clean;
    }
  } catch {}
  return null;
}

export function readPendingReferral(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = normalizeReferralCode(localStorage.getItem(REFERRAL_STORAGE_KEY));
    return val.length >= 5 ? val : null;
  } catch {
    return null;
  }
}

export function setPendingReferral(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = normalizeReferralCode(code);
    if (clean.length >= 5) {
      localStorage.setItem(REFERRAL_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
    }
  } catch {}
}

export function clearPendingReferral(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {}
}

export function useReferralConfig(): { config: ReferralConfig; enabled: boolean; orbsEnabled: boolean; isLoading: boolean } {
  const appCfg = useConfig();
  const { config: ecoCfg } = useSparkEconomyConfig();

  const q = useQuery({
    queryKey: ["app-config-referrals"],
    staleTime: 30_000,
    refetchInterval: 30_000,
    initialData: () => readCachedReferralConfig() ?? undefined,
    queryFn: async (): Promise<ReferralConfig> => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "referral_config")
        .maybeSingle();

      if (error || !data) return DEFAULT_REFERRAL_CONFIG;
      const merged = mergeReferralConfig(data.value);
      writeCachedReferralConfig(merged);
      return merged;
    },
  });

  const base = q.data ?? DEFAULT_REFERRAL_CONFIG;
  const enabled = base.enabled && appCfg.flags.referrals;
  return {
    config: { ...base, enabled },
    enabled,
    orbsEnabled: ecoCfg.enabled,
    isLoading: q.isLoading,
  };
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function fetchMyReferrals(userId?: string): Promise<MyReferralSummary> {
  const token = await getAccessToken();
  if (!token) {
    return {
      enabled: false,
      myCode: fallbackReferralCode(userId),
      referralsMade: [],
      referredBy: null,
      totalOrbsEarned: 0,
      claimableCount: 0,
      qualifiedCount: 0,
      pendingCount: 0,
    };
  }

  const res = await fetch("/api/referrals", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || "Failed to load referrals");
  }
  return payload as MyReferralSummary;
}

export async function claimReferralCode(code: string): Promise<{
  success: boolean;
  status?: "pending" | "qualified";
  message?: string;
  error?: string;
}> {
  const token = await getAccessToken();
  if (!token) return { success: false, error: "Sign in required" };

  const clean = normalizeReferralCode(code);
  if (clean.length < 5) return { success: false, error: "Enter a valid referral code" };

  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: "claim", code: clean }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { success: false, error: data.error || "Could not apply referral code" };
  }
  clearPendingReferral();
  return data;
}

export async function checkReferralQualification(): Promise<{
  qualifiedNow?: boolean;
  message?: string;
}> {
  const token = await getAccessToken();
  if (!token) return {};

  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: "check_qualification" }),
  });
  if (!res.ok) return {};
  return res.json().catch(() => ({}));
}

export async function claimReferralReward(params?: {
  referralId?: string;
  stage?: "signup" | "active_days" | "pro_upgrade";
}): Promise<{
  success: boolean;
  claimedCount?: number;
  totalOrbsGranted?: number;
  proDaysGranted?: number;
  message?: string;
  error?: string;
}> {
  const token = await getAccessToken();
  if (!token) return { success: false, error: "Sign in required" };

  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      action: "claim_reward",
      ...(params?.referralId ? { referralId: params.referralId } : {}),
      ...(params?.stage ? { stage: params.stage } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { success: false, error: data.error || "Failed to claim reward" };
  }
  return data;
}

export async function adminFetchReferrals(): Promise<ReferralRecordView[]> {
  const token = await getAccessToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: "admin_list" }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Failed to fetch referrals");
  return (data.referrals ?? []) as ReferralRecordView[];
}

export async function adminUpdateReferralStatus(
  referralId: string,
  action: "admin_approve" | "admin_revoke"
): Promise<{ success: boolean; message?: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, referralId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Action failed");
  return data;
}

export function useMyReferrals(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["my-referrals", userId],
    enabled: Boolean(userId) && enabled,
    staleTime: 30_000,
    queryFn: () => fetchMyReferrals(userId),
  });
}

export async function triggerPostSessionReferralCheck(qc: ReturnType<typeof useQueryClient>, userId?: string) {
  try {
    const result = await checkReferralQualification();
    if (result?.qualifiedNow) {
      await qc.invalidateQueries({ queryKey: ["spark-orbs", userId] });
      await qc.invalidateQueries({ queryKey: ["my-referrals", userId] });
      await qc.invalidateQueries({ queryKey: ["premium-status"] });
      return result.message || "🎉 Referral reward unlocked for both you and your friend!";
    }
  } catch {}
  return null;
}
