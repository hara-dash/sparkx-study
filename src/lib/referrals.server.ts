import crypto from "crypto";

export interface ServerReferralGift {
  orbs: number;
  pro_days: number;
  item_id: string;
  custom_label: string;
}

export interface ServerReferralConfig {
  enabled: boolean;
  beta_badge: boolean;
  headline: string;
  description: string;
  min_focus_minutes: number;
  max_rewards_per_user: number;
  referrer_gift: ServerReferralGift;
  referee_gift: ServerReferralGift;
  active_days_enabled: boolean;
  active_days_target: number;
  active_days_gift: ServerReferralGift;
  active_days_referee_gift: ServerReferralGift;
  pro_upgrade_enabled: boolean;
  pro_upgrade_gift: ServerReferralGift;
  pro_upgrade_referee_gift: ServerReferralGift;
}

export interface ServerReferralRow {
  id: string;
  referrer_id: string;
  referee_id: string;
  code_used: string;
  status: "pending" | "qualified" | "revoked";
  referee_focus_seconds: number;
  referee_active_days?: number;
  referee_is_pro?: boolean;
  milestones_claimed?: string[];
  milestone_rewards?: Record<string, { referrer?: ServerReferralGift; referee?: ServerReferralGift }>;
  referrer_gift?: ServerReferralGift | null;
  referee_gift?: ServerReferralGift | null;
  qualified_at?: string | null;
  rewarded_at?: string | null;
  created_at: string;
}

const ZERO_GIFT: ServerReferralGift = { orbs: 0, pro_days: 0, item_id: "", custom_label: "" };

export const DEFAULT_SERVER_REFERRAL_CONFIG: ServerReferralConfig = {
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

function mergeGift(raw: unknown, fallback: ServerReferralGift): ServerReferralGift {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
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
}

export function hasServerGift(gift?: ServerReferralGift | null): boolean {
  if (!gift) return false;
  return gift.orbs > 0 || gift.pro_days > 0 || Boolean(gift.item_id);
}

export async function loadReferralServerConfigs(supabaseAdmin: any): Promise<{
  refConfig: ServerReferralConfig;
  enabled: boolean;
  orbsEnabled: boolean;
}> {
  const { data } = await supabaseAdmin
    .from("app_config")
    .select("key,value")
    .in("key", ["referral_config", "flags", "spark_economy_config"]);

  const map = Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value])) as Record<string, any>;
  const rawRef = (map["referral_config"] ?? {}) as Record<string, unknown>;
  const flags = (map["flags"] ?? {}) as Record<string, unknown>;
  const eco = (map["spark_economy_config"] ?? {}) as Record<string, unknown>;

  const d = DEFAULT_SERVER_REFERRAL_CONFIG;
  const refConfig: ServerReferralConfig = {
    enabled: typeof rawRef["enabled"] === "boolean" ? rawRef["enabled"] : d.enabled,
    beta_badge: typeof rawRef["beta_badge"] === "boolean" ? rawRef["beta_badge"] : d.beta_badge,
    headline:
      typeof rawRef["headline"] === "string" && rawRef["headline"].trim()
        ? rawRef["headline"]
        : d.headline,
    description:
      typeof rawRef["description"] === "string" && rawRef["description"].trim()
        ? rawRef["description"]
        : d.description,
    min_focus_minutes:
      typeof rawRef["min_focus_minutes"] === "number" && Number.isFinite(rawRef["min_focus_minutes"])
        ? Math.max(0, Math.min(180, Math.round(rawRef["min_focus_minutes"])))
        : d.min_focus_minutes,
    max_rewards_per_user:
      typeof rawRef["max_rewards_per_user"] === "number" && Number.isFinite(rawRef["max_rewards_per_user"])
        ? Math.max(1, Math.min(1000, Math.round(rawRef["max_rewards_per_user"])))
        : d.max_rewards_per_user,
    referrer_gift: rawRef["referrer_gift"] ? mergeGift(rawRef["referrer_gift"], d.referrer_gift) : { ...d.referrer_gift },
    referee_gift: rawRef["referee_gift"] ? mergeGift(rawRef["referee_gift"], d.referee_gift) : { ...d.referee_gift },
    active_days_enabled:
      typeof rawRef["active_days_enabled"] === "boolean"
        ? rawRef["active_days_enabled"]
        : d.active_days_enabled,
    active_days_target:
      typeof rawRef["active_days_target"] === "number" && Number.isFinite(rawRef["active_days_target"])
        ? Math.max(2, Math.min(90, Math.round(rawRef["active_days_target"])))
        : d.active_days_target,
    active_days_gift: rawRef["active_days_gift"]
      ? mergeGift(rawRef["active_days_gift"], d.active_days_gift)
      : { ...d.active_days_gift },
    active_days_referee_gift: rawRef["active_days_referee_gift"]
      ? mergeGift(rawRef["active_days_referee_gift"], d.active_days_referee_gift)
      : { ...d.active_days_referee_gift },
    pro_upgrade_enabled:
      typeof rawRef["pro_upgrade_enabled"] === "boolean"
        ? rawRef["pro_upgrade_enabled"]
        : d.pro_upgrade_enabled,
    pro_upgrade_gift: rawRef["pro_upgrade_gift"]
      ? mergeGift(rawRef["pro_upgrade_gift"], d.pro_upgrade_gift)
      : { ...d.pro_upgrade_gift },
    pro_upgrade_referee_gift: rawRef["pro_upgrade_referee_gift"]
      ? mergeGift(rawRef["pro_upgrade_referee_gift"], d.pro_upgrade_referee_gift)
      : { ...d.pro_upgrade_referee_gift },
  };

  const enabled = refConfig.enabled && flags["referrals"] !== false;
  const orbsEnabled = eco["enabled"] !== false && flags["sparkOrbs"] !== false;

  return { refConfig, enabled, orbsEnabled };
}

export async function hasReferralsTable(dbAny: any): Promise<boolean> {
  try {
    const { error } = await dbAny.from("referrals").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function readAllLedgerFallback(dbAny: any): Promise<ServerReferralRow[]> {
  const { data } = await dbAny
    .from("app_config")
    .select("value")
    .eq("key", "referral_ledger")
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as ServerReferralRow[]) : [];
}

export async function writeAllLedgerFallback(dbAny: any, rows: ServerReferralRow[]) {
  await dbAny.from("app_config").upsert(
    {
      key: "referral_ledger",
      value: rows.slice(0, 2000),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
}

export async function getRefereeProgress(
  dbAny: any,
  userId: string
): Promise<{ focusSeconds: number; activeDays: number; isPaidPro: boolean }> {
  const [{ data: sessions }, { data: prof }] = await Promise.all([
    dbAny
      .from("study_sessions")
      .select("seconds, ended_at")
      .eq("user_id", userId)
      .eq("is_active", false),
    dbAny
      .from("profiles")
      .select("focus_layout, premium_tier, premium_expires_at")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  let focusSeconds = 0;
  const daySet = new Set<string>();
  for (const s of sessions ?? []) {
    const secs = Number(s?.seconds) || 0;
    focusSeconds += secs;
    if (secs >= 60 && typeof s?.ended_at === "string") {
      daySet.add(s.ended_at.slice(0, 10));
    }
  }

  const fl = ((prof?.focus_layout && typeof prof.focus_layout === "object")
    ? prof.focus_layout
    : {}) as Record<string, unknown>;

  const hasPaymentOrKey = Boolean(fl["premium_payment_id"] || fl["premium_key_id"]);
  const tier = String(fl["premium_tier"] || prof?.premium_tier || "free");
  const isProTier = tier === "premium" || tier === "lifetime";
  const isNotReferralFreebie = fl["premium_source"] !== "referral_gift";

  let notExpired = true;
  const expStr = (fl["premium_expires_at"] as string | undefined) || prof?.premium_expires_at;
  if (expStr) {
    const expMs = new Date(expStr).getTime();
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      notExpired = false;
    }
  }

  const isPaidPro = (hasPaymentOrKey || (isProTier && isNotReferralFreebie)) && notExpired;

  return { focusSeconds, activeDays: daySet.size, isPaidPro };
}

export async function grantReferralGift(
  dbAny: any,
  targetUserId: string,
  gift: ServerReferralGift,
  reason: string,
  orbsEnabled: boolean
) {
  if (!hasServerGift(gift)) return;

  const { data: prof } = await dbAny
    .from("profiles")
    .select("focus_layout, premium_tier, premium_expires_at")
    .eq("id", targetUserId)
    .single();

  if (!prof) return;

  const layout = ((prof.focus_layout && typeof prof.focus_layout === "object")
    ? prof.focus_layout
    : {}) as Record<string, any>;

  const nextLayout: Record<string, any> = { ...layout };
  const patch: Record<string, unknown> = {};

  if ((orbsEnabled && gift.orbs > 0) || gift.item_id) {
    const curOrbs = (layout["spark_orbs"] && typeof layout["spark_orbs"] === "object"
      ? layout["spark_orbs"]
      : {}) as Record<string, any>;
    const curBal = typeof curOrbs["balance"] === "number" ? curOrbs["balance"] : 0;
    const curLife = typeof curOrbs["lifetime_earned"] === "number" ? curOrbs["lifetime_earned"] : 0;
    const curUnlocked = Array.isArray(curOrbs["unlocked_items"]) ? curOrbs["unlocked_items"] : [];
    const curHistory = Array.isArray(curOrbs["history"]) ? curOrbs["history"] : [];
    const orbsToAdd = orbsEnabled ? Math.max(0, gift.orbs) : 0;

    const tx = {
      id: `ref_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      type: "earn",
      amount: orbsToAdd,
      reason,
      timestamp: new Date().toISOString(),
    };

    nextLayout["spark_orbs"] = {
      balance: curBal + orbsToAdd,
      lifetime_earned: curLife + orbsToAdd,
      unlocked_items: gift.item_id ? [...new Set([...curUnlocked, gift.item_id])] : curUnlocked,
      history: [...curHistory.slice(-49), tx],
    };
    patch["focus_layout"] = nextLayout;
  }

  if (gift.pro_days > 0) {
    const curExpStr = (layout["premium_expires_at"] as string | undefined) || prof.premium_expires_at;
    const curExp = curExpStr ? new Date(curExpStr).getTime() : 0;
    const baseMs = Math.max(Date.now(), Number.isFinite(curExp) ? curExp : 0);
    const nextExpIso = new Date(baseMs + gift.pro_days * 86400000).toISOString();

    if (!nextLayout["premium_payment_id"] && !nextLayout["premium_key_id"]) {
      nextLayout["premium_source"] = "referral_gift";
    }
    if (nextLayout["premium_tier"] !== "lifetime") {
      nextLayout["premium_tier"] = "premium";
    }
    nextLayout["premium_expires_at"] = nextExpIso;
    patch["focus_layout"] = nextLayout;
    patch["premium_tier"] = "premium";
    patch["premium_expires_at"] = nextExpIso;
  }

  if (Object.keys(patch).length > 0) {
    await dbAny.from("profiles").update(patch).eq("id", targetUserId);
  }
}

async function persistRowUpdates(
  dbAny: any,
  row: ServerReferralRow,
  patch: Partial<ServerReferralRow>,
  expectedStatus: "pending" | "any",
  useSqlTable: boolean
): Promise<boolean> {
  if (useSqlTable) {
    let q = dbAny.from("referrals").update(patch).eq("id", row.id);
    if (expectedStatus === "pending") {
      q = q.eq("status", "pending");
    }
    const { data, error } = await q.select("id");
    if (error) {
      console.warn("[Referrals] SQL update error:", error.message);
      return false;
    }
    return Boolean(data && data.length > 0);
  }

  const all = await readAllLedgerFallback(dbAny);
  const idx = all.findIndex((r) => r.id === row.id);
  if (idx === -1) return false;
  if (expectedStatus === "pending" && all[idx]!.status !== "pending") return false;
  all[idx] = { ...all[idx]!, ...patch };
  await writeAllLedgerFallback(dbAny, all);
  return true;
}

export async function evaluateAndRewardReferralRow(
  dbAny: any,
  row: ServerReferralRow,
  refConfig: ServerReferralConfig,
  orbsEnabled: boolean,
  useSqlTable: boolean,
  forceProPurchased = false
): Promise<{ row: ServerReferralRow; newlyAwardedStages: string[] }> {
  if (row.status === "revoked") {
    return { row, newlyAwardedStages: [] };
  }

  const progress = await getRefereeProgress(dbAny, row.referee_id);
  const effectiveIsPro = forceProPurchased || progress.isPaidPro;
  const nowIso = new Date().toISOString();

  let current: ServerReferralRow = {
    ...row,
    referee_focus_seconds: progress.focusSeconds,
    referee_active_days: progress.activeDays,
    referee_is_pro: effectiveIsPro,
    milestones_claimed: Array.isArray(row.milestones_claimed) ? [...row.milestones_claimed] : [],
    milestone_rewards:
      row.milestone_rewards && typeof row.milestone_rewards === "object"
        ? { ...row.milestone_rewards }
        : {},
  };

  const newlyAwardedStages: string[] = [];

  // Stage 1: Signup + Qualifying Focus
  const neededSecs = refConfig.min_focus_minutes * 60;
  if (current.status === "pending" && progress.focusSeconds >= neededSecs) {
    const nextClaimed = [...new Set([...(current.milestones_claimed ?? []), "signup"])];
    const nextRewards = {
      ...(current.milestone_rewards ?? {}),
      signup: { referrer: refConfig.referrer_gift, referee: refConfig.referee_gift },
    };
    const patch: Partial<ServerReferralRow> = {
      status: "qualified",
      referee_focus_seconds: progress.focusSeconds,
      referrer_gift: refConfig.referrer_gift,
      referee_gift: refConfig.referee_gift,
      milestones_claimed: nextClaimed,
      milestone_rewards: nextRewards,
      qualified_at: nowIso,
      rewarded_at: nowIso,
    };

    const ok = await persistRowUpdates(dbAny, current, patch, "pending", useSqlTable);
    if (ok) {
      current = { ...current, ...patch };
      newlyAwardedStages.push("signup");
      await Promise.all([
        grantReferralGift(
          dbAny,
          current.referrer_id,
          refConfig.referrer_gift,
          `Referral Verified: Invited friend (${current.code_used})`,
          orbsEnabled
        ),
        grantReferralGift(
          dbAny,
          current.referee_id,
          refConfig.referee_gift,
          `Welcome Referral Gift (${current.code_used})`,
          orbsEnabled
        ),
      ]);
    }
  }

  // Stage 2: Active Days Milestone (e.g. 7 days active -> +50 Orbs)
  const claimedSet = new Set(current.milestones_claimed ?? []);
  if (
    refConfig.active_days_enabled &&
    progress.activeDays >= refConfig.active_days_target &&
    !claimedSet.has("active_days")
  ) {
    const nextClaimed = [...claimedSet, "active_days"];
    const nextRewards = {
      ...(current.milestone_rewards ?? {}),
      active_days: {
        referrer: refConfig.active_days_gift,
        ...(hasServerGift(refConfig.active_days_referee_gift)
          ? { referee: refConfig.active_days_referee_gift }
          : {}),
      },
    };
    const patch: Partial<ServerReferralRow> = {
      milestones_claimed: nextClaimed,
      milestone_rewards: nextRewards,
      referee_focus_seconds: progress.focusSeconds,
    };

    const ok = await persistRowUpdates(dbAny, current, patch, "any", useSqlTable);
    if (ok) {
      claimedSet.add("active_days");
      current = { ...current, ...patch };
      newlyAwardedStages.push("active_days");
      await Promise.all([
        grantReferralGift(
          dbAny,
          current.referrer_id,
          refConfig.active_days_gift,
          `Referral Milestone: Friend studied ${refConfig.active_days_target} days!`,
          orbsEnabled
        ),
        grantReferralGift(
          dbAny,
          current.referee_id,
          refConfig.active_days_referee_gift,
          `${refConfig.active_days_target}-Day Referral Streak Gift!`,
          orbsEnabled
        ),
      ]);
    }
  }

  // Stage 3: SparkX Pro Upgrade Milestone (e.g. Friend buys Xpro -> +250 Orbs)
  if (
    refConfig.pro_upgrade_enabled &&
    effectiveIsPro &&
    !claimedSet.has("pro_upgrade")
  ) {
    const nextClaimed = [...claimedSet, "pro_upgrade"];
    const nextRewards = {
      ...(current.milestone_rewards ?? {}),
      pro_upgrade: {
        referrer: refConfig.pro_upgrade_gift,
        ...(hasServerGift(refConfig.pro_upgrade_referee_gift)
          ? { referee: refConfig.pro_upgrade_referee_gift }
          : {}),
      },
    };
    const patch: Partial<ServerReferralRow> = {
      milestones_claimed: nextClaimed,
      milestone_rewards: nextRewards,
      referee_focus_seconds: progress.focusSeconds,
    };

    const ok = await persistRowUpdates(dbAny, current, patch, "any", useSqlTable);
    if (ok) {
      claimedSet.add("pro_upgrade");
      current = { ...current, ...patch };
      newlyAwardedStages.push("pro_upgrade");
      await Promise.all([
        grantReferralGift(
          dbAny,
          current.referrer_id,
          refConfig.pro_upgrade_gift,
          `Referral Bonus: Friend upgraded to SparkX Pro!`,
          orbsEnabled
        ),
        grantReferralGift(
          dbAny,
          current.referee_id,
          refConfig.pro_upgrade_referee_gift,
          `SparkX Pro Referral Bonus!`,
          orbsEnabled
        ),
      ]);
    }
  }

  return { row: current, newlyAwardedStages };
}

export async function triggerProUpgradeReferralMilestone(supabaseAdmin: any, buyerUserId: string) {
  try {
    const dbAny = supabaseAdmin as any;
    const { refConfig, enabled, orbsEnabled } = await loadReferralServerConfigs(supabaseAdmin);
    if (!enabled || !refConfig.pro_upgrade_enabled) return;

    const useSql = await hasReferralsTable(dbAny);
    let myRow: ServerReferralRow | null = null;
    if (useSql) {
      const { data } = await dbAny
        .from("referrals")
        .select("*")
        .eq("referee_id", buyerUserId)
        .maybeSingle();
      myRow = (data ?? null) as ServerReferralRow | null;
    } else {
      const all = await readAllLedgerFallback(dbAny);
      myRow = all.find((r) => r.referee_id === buyerUserId) ?? null;
    }

    if (!myRow || myRow.status === "revoked") return;
    await evaluateAndRewardReferralRow(dbAny, myRow, refConfig, orbsEnabled, useSql, true);
  } catch (err) {
    console.warn("[Referrals] triggerProUpgradeReferralMilestone warning:", err);
  }
}
