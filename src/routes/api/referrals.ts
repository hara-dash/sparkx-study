import { createFileRoute } from "@tanstack/react-router";
import crypto from "crypto";

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    },
  });

interface ReferralGift {
  orbs: number;
  pro_days: number;
  item_id: string;
  custom_label: string;
}

interface ReferralConfig {
  enabled: boolean;
  beta_badge: boolean;
  headline: string;
  description: string;
  min_focus_minutes: number;
  max_rewards_per_user: number;
  referrer_gift: ReferralGift;
  referee_gift: ReferralGift;
}

interface ReferralRow {
  id: string;
  referrer_id: string;
  referee_id: string;
  code_used: string;
  status: "pending" | "qualified" | "revoked";
  referee_focus_seconds: number;
  referrer_gift?: ReferralGift | null;
  referee_gift?: ReferralGift | null;
  qualified_at?: string | null;
  rewarded_at?: string | null;
  created_at: string;
}

const DEFAULT_GIFT: ReferralGift = { orbs: 50, pro_days: 0, item_id: "", custom_label: "" };

const DEFAULT_REFERRAL_CONFIG: ReferralConfig = {
  enabled: true,
  beta_badge: true,
  headline: "Refer a Study Partner, Both Get Rewarded",
  description:
    "Share your invite link. When your friend signs up and completes a qualifying focus session, both of you earn rewards!",
  min_focus_minutes: 5,
  max_rewards_per_user: 50,
  referrer_gift: { ...DEFAULT_GIFT },
  referee_gift: { ...DEFAULT_GIFT },
};

function makeCodeForUser(userId: string): string {
  return `SPK-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function normalizeCode(raw: string | null | undefined): string {
  return String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 24);
}

function mergeGift(raw: unknown): ReferralGift {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    orbs:
      typeof o["orbs"] === "number" && Number.isFinite(o["orbs"])
        ? Math.max(0, Math.round(o["orbs"]))
        : 50,
    pro_days:
      typeof o["pro_days"] === "number" && Number.isFinite(o["pro_days"])
        ? Math.max(0, Math.round(o["pro_days"]))
        : 0,
    item_id: typeof o["item_id"] === "string" ? o["item_id"] : "",
    custom_label: typeof o["custom_label"] === "string" ? o["custom_label"] : "",
  };
}

async function loadConfigs(supabaseAdmin: any): Promise<{
  refConfig: ReferralConfig;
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

  const refConfig: ReferralConfig = {
    enabled: typeof rawRef["enabled"] === "boolean" ? rawRef["enabled"] : DEFAULT_REFERRAL_CONFIG.enabled,
    beta_badge:
      typeof rawRef["beta_badge"] === "boolean" ? rawRef["beta_badge"] : DEFAULT_REFERRAL_CONFIG.beta_badge,
    headline:
      typeof rawRef["headline"] === "string" && rawRef["headline"].trim()
        ? rawRef["headline"]
        : DEFAULT_REFERRAL_CONFIG.headline,
    description:
      typeof rawRef["description"] === "string" && rawRef["description"].trim()
        ? rawRef["description"]
        : DEFAULT_REFERRAL_CONFIG.description,
    min_focus_minutes:
      typeof rawRef["min_focus_minutes"] === "number" && Number.isFinite(rawRef["min_focus_minutes"])
        ? Math.max(0, Math.min(180, Math.round(rawRef["min_focus_minutes"])))
        : DEFAULT_REFERRAL_CONFIG.min_focus_minutes,
    max_rewards_per_user:
      typeof rawRef["max_rewards_per_user"] === "number" && Number.isFinite(rawRef["max_rewards_per_user"])
        ? Math.max(1, Math.min(1000, Math.round(rawRef["max_rewards_per_user"])))
        : DEFAULT_REFERRAL_CONFIG.max_rewards_per_user,
    referrer_gift: rawRef["referrer_gift"] ? mergeGift(rawRef["referrer_gift"]) : { ...DEFAULT_GIFT },
    referee_gift: rawRef["referee_gift"] ? mergeGift(rawRef["referee_gift"]) : { ...DEFAULT_GIFT },
  };

  const enabled = refConfig.enabled && flags["referrals"] !== false;
  const orbsEnabled = eco["enabled"] !== false && flags["sparkOrbs"] !== false;

  return { refConfig, enabled, orbsEnabled };
}

async function authenticateUser(request: Request, supabaseAdmin: any) {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.replace(/^bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user?.id) return null;
  return data.user as { id: string; email?: string | null };
}

async function hasReferralsTable(dbAny: any): Promise<boolean> {
  try {
    const { error } = await dbAny.from("referrals").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}

async function readAllLedgerFallback(dbAny: any): Promise<ReferralRow[]> {
  const { data } = await dbAny
    .from("app_config")
    .select("value")
    .eq("key", "referral_ledger")
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as ReferralRow[]) : [];
}

async function writeAllLedgerFallback(dbAny: any, rows: ReferralRow[]) {
  await dbAny.from("app_config").upsert(
    {
      key: "referral_ledger",
      value: rows.slice(0, 2000),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
}

async function resolveReferrerByCode(
  dbAny: any,
  code: string
): Promise<{ id: string; display_name: string | null } | null> {
  const clean = normalizeCode(code);
  if (clean.length < 5) return null;

  // Support standard SPK-XXXXXXXX prefix lookup on UUID primary key
  const stripped = clean.replace(/^SPK-?/, "").toLowerCase();
  if (/^[0-9a-f]{8}$/.test(stripped)) {
    const minUuid = `${stripped}-0000-0000-0000-000000000000`;
    const maxUuid = `${stripped}-ffff-ffff-ffff-ffffffffffff`;
    const { data } = await dbAny
      .from("profiles")
      .select("id, display_name")
      .gte("id", minUuid)
      .lte("id", maxUuid)
      .limit(1);
    if (data && data.length > 0) {
      return data[0];
    }
  }

  // Fallback check optional profiles.referral_code column if migrated
  try {
    const { data, error } = await dbAny
      .from("profiles")
      .select("id, display_name")
      .ilike("referral_code", clean)
      .limit(1);
    if (!error && data && data.length > 0) return data[0];
  } catch {}

  return null;
}

async function getCompletedFocusSeconds(dbAny: any, userId: string): Promise<number> {
  const { data } = await dbAny
    .from("study_sessions")
    .select("seconds")
    .eq("user_id", userId)
    .eq("is_active", false);
  return (data ?? []).reduce((acc: number, row: any) => acc + (Number(row?.seconds) || 0), 0);
}

async function grantReferralGift(
  dbAny: any,
  targetUserId: string,
  gift: ReferralGift,
  reason: string,
  orbsEnabled: boolean
) {
  const { data: prof } = await dbAny
    .from("profiles")
    .select("focus_layout, premium_tier, premium_expires_at")
    .eq("id", targetUserId)
    .single();

  if (!prof) return;

  const layout = ((prof.focus_layout && typeof prof.focus_layout === "object")
    ? prof.focus_layout
    : {}) as Record<string, any>;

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

    patch["focus_layout"] = {
      ...layout,
      spark_orbs: {
        balance: curBal + orbsToAdd,
        lifetime_earned: curLife + orbsToAdd,
        unlocked_items: gift.item_id
          ? [...new Set([...curUnlocked, gift.item_id])]
          : curUnlocked,
        history: [...curHistory.slice(-49), tx],
      },
    };
  }

  if (gift.pro_days > 0) {
    const curExp = prof.premium_expires_at ? new Date(prof.premium_expires_at).getTime() : 0;
    const baseMs = Math.max(Date.now(), Number.isFinite(curExp) ? curExp : 0);
    patch["premium_tier"] = "premium";
    patch["premium_expires_at"] = new Date(baseMs + gift.pro_days * 86400000).toISOString();
  }

  if (Object.keys(patch).length > 0) {
    await dbAny.from("profiles").update(patch).eq("id", targetUserId);
  }
}

async function qualifyAndRewardRow(
  dbAny: any,
  row: ReferralRow,
  refConfig: ReferralConfig,
  orbsEnabled: boolean,
  useSqlTable: boolean,
  focusSeconds: number
): Promise<ReferralRow> {
  const nowIso = new Date().toISOString();
  const updated: ReferralRow = {
    ...row,
    status: "qualified",
    referee_focus_seconds: focusSeconds,
    referrer_gift: refConfig.referrer_gift,
    referee_gift: refConfig.referee_gift,
    qualified_at: nowIso,
    rewarded_at: nowIso,
  };

  if (useSqlTable) {
    // Atomic conditional update ensures zero double payouts
    const { data: savedRows } = await dbAny
      .from("referrals")
      .update({
        status: "qualified",
        referee_focus_seconds: focusSeconds,
        referrer_gift: refConfig.referrer_gift,
        referee_gift: refConfig.referee_gift,
        qualified_at: nowIso,
        rewarded_at: nowIso,
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("*");

    if (!savedRows || savedRows.length === 0) {
      return row; // Already processed concurrently
    }
  } else {
    const all = await readAllLedgerFallback(dbAny);
    const existing = all.find((r) => r.id === row.id);
    if (!existing || existing.status !== "pending") return existing ?? row;
    await writeAllLedgerFallback(
      dbAny,
      all.map((r) => (r.id === row.id ? updated : r))
    );
  }

  await Promise.all([
    grantReferralGift(
      dbAny,
      row.referrer_id,
      refConfig.referrer_gift,
      `Referral Bonus: Invited friend (${row.code_used})`,
      orbsEnabled
    ),
    grantReferralGift(
      dbAny,
      row.referee_id,
      refConfig.referee_gift,
      `Welcome Referral Gift (${row.code_used})`,
      orbsEnabled
    ),
  ]);

  return updated;
}

async function ensureMyReferralCode(dbAny: any, userId: string): Promise<string> {
  const code = makeCodeForUser(userId);
  try {
    const { data: prof } = await dbAny
      .from("profiles")
      .select("focus_layout")
      .eq("id", userId)
      .maybeSingle();
    const layout = ((prof?.focus_layout && typeof prof.focus_layout === "object")
      ? prof.focus_layout
      : {}) as Record<string, any>;
    if (!layout["referral_code"]) {
      await dbAny
        .from("profiles")
        .update({ focus_layout: { ...layout, referral_code: code } })
        .eq("id", userId);
    }
    return String(layout["referral_code"] || code);
  } catch {
    return code;
  }
}

async function attachDisplayNames(dbAny: any, rows: ReferralRow[]) {
  const ids = [...new Set(rows.flatMap((r) => [r.referrer_id, r.referee_id]))];
  if (ids.length === 0) return rows;
  const { data: profs } = await dbAny
    .from("profiles")
    .select("id, display_name")
    .in("id", ids);
  const nameMap = new Map<string, string>(
    (profs ?? []).map((p: any) => [p.id, p.display_name || "Scholar"])
  );
  return rows.map((r) => ({
    ...r,
    referrer_name: nameMap.get(r.referrer_id) ?? "Friend",
    referee_name: nameMap.get(r.referee_id) ?? "Friend",
  }));
}

export const Route = createFileRoute("/api/referrals")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          },
        }),

      GET: async ({ request }) => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const dbAny = supabaseAdmin as any;
          const user = await authenticateUser(request, supabaseAdmin);
          if (!user) return jsonResponse(401, { error: "Unauthorized" });

          const { refConfig, enabled, orbsEnabled } = await loadConfigs(supabaseAdmin);
          const myCode = await ensureMyReferralCode(dbAny, user.id);

          if (!enabled) {
            return jsonResponse(200, {
              enabled: false,
              myCode,
              referralsMade: [],
              referredBy: null,
              totalOrbsEarned: 0,
              qualifiedCount: 0,
              pendingCount: 0,
            });
          }

          const useSql = await hasReferralsTable(dbAny);
          let madeRows: ReferralRow[] = [];
          let myRefRow: ReferralRow | null = null;

          if (useSql) {
            const [{ data: made }, { data: mine }] = await Promise.all([
              dbAny
                .from("referrals")
                .select("*")
                .eq("referrer_id", user.id)
                .order("created_at", { ascending: false })
                .limit(100),
              dbAny
                .from("referrals")
                .select("*")
                .eq("referee_id", user.id)
                .maybeSingle(),
            ]);
            madeRows = (made ?? []) as ReferralRow[];
            myRefRow = (mine ?? null) as ReferralRow | null;
          } else {
            const all = await readAllLedgerFallback(dbAny);
            madeRows = all.filter((r) => r.referrer_id === user.id);
            myRefRow = all.find((r) => r.referee_id === user.id) ?? null;
          }

          let justRewarded = false;
          if (myRefRow && myRefRow.status === "pending") {
            const secs = await getCompletedFocusSeconds(dbAny, user.id);
            const needed = refConfig.min_focus_minutes * 60;
            if (secs >= needed) {
              myRefRow = await qualifyAndRewardRow(
                dbAny,
                myRefRow,
                refConfig,
                orbsEnabled,
                useSql,
                secs
              );
              justRewarded = myRefRow.status === "qualified";
            } else {
              myRefRow = { ...myRefRow, referee_focus_seconds: secs };
            }
          }

          const enrichedMade = await attachDisplayNames(dbAny, madeRows);
          const enrichedMine = myRefRow
            ? (await attachDisplayNames(dbAny, [myRefRow]))[0] ?? null
            : null;

          const qualified = enrichedMade.filter((r) => r.status === "qualified");
          const totalOrbsEarned = qualified.reduce(
            (sum, r) => sum + (Number(r.referrer_gift?.orbs) || 0),
            0
          );

          return jsonResponse(200, {
            enabled: true,
            myCode,
            referralsMade: enrichedMade,
            referredBy: enrichedMine,
            totalOrbsEarned,
            qualifiedCount: qualified.length,
            pendingCount: enrichedMade.filter((r) => r.status === "pending").length,
            justRewarded,
          });
        } catch (err: any) {
          console.error("[Referrals GET] Error:", err);
          return jsonResponse(500, { error: err?.message || "Server error" });
        }
      },

      POST: async ({ request }) => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const dbAny = supabaseAdmin as any;
          const user = await authenticateUser(request, supabaseAdmin);
          if (!user) return jsonResponse(401, { error: "Unauthorized" });

          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const action = String(body["action"] || "");
          const { refConfig, enabled, orbsEnabled } = await loadConfigs(supabaseAdmin);
          const useSql = await hasReferralsTable(dbAny);

          // ─── Owner Admin Actions ────────────────────────────────────
          if (action.startsWith("admin_")) {
            const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
              _user_id: user.id,
              _role: "admin",
            });
            if (!isAdmin) return jsonResponse(403, { error: "Owner access required" });

            if (action === "admin_list") {
              let rows: ReferralRow[] = [];
              if (useSql) {
                const { data } = await dbAny
                  .from("referrals")
                  .select("*")
                  .order("created_at", { ascending: false })
                  .limit(100);
                rows = (data ?? []) as ReferralRow[];
              } else {
                rows = (await readAllLedgerFallback(dbAny)).slice(0, 100);
              }
              return jsonResponse(200, { referrals: await attachDisplayNames(dbAny, rows) });
            }

            const referralId = String(body["referralId"] || "");
            if (!referralId) return jsonResponse(400, { error: "Missing referralId" });

            let target: ReferralRow | null = null;
            if (useSql) {
              const { data } = await dbAny
                .from("referrals")
                .select("*")
                .eq("id", referralId)
                .maybeSingle();
              target = (data ?? null) as ReferralRow | null;
            } else {
              target = (await readAllLedgerFallback(dbAny)).find((r) => r.id === referralId) ?? null;
            }
            if (!target) return jsonResponse(404, { error: "Referral record not found" });

            if (action === "admin_approve") {
              if (target.status === "qualified") {
                return jsonResponse(200, { success: true, message: "Already qualified & rewarded" });
              }
              const secs = await getCompletedFocusSeconds(dbAny, target.referee_id);
              await qualifyAndRewardRow(dbAny, target, refConfig, orbsEnabled, useSql, secs);
              return jsonResponse(200, { success: true, message: "Manually approved and rewarded both users" });
            }

            if (action === "admin_revoke") {
              if (useSql) {
                await dbAny.from("referrals").update({ status: "revoked" }).eq("id", referralId);
              } else {
                const all = await readAllLedgerFallback(dbAny);
                await writeAllLedgerFallback(
                  dbAny,
                  all.map((r) => (r.id === referralId ? { ...r, status: "revoked" } : r))
                );
              }
              return jsonResponse(200, { success: true, message: "Referral revoked" });
            }

            return jsonResponse(400, { error: "Unknown admin action" });
          }

          if (!enabled) {
            return jsonResponse(400, { error: "Refer & Earn is currently paused." });
          }

          // ─── Claim Referral Code ────────────────────────────────────
          if (action === "claim") {
            const code = normalizeCode(body["code"] as string | undefined);
            if (code.length < 5) {
              return jsonResponse(400, { error: "Invalid referral code format." });
            }

            const referrer = await resolveReferrerByCode(dbAny, code);
            if (!referrer) {
              return jsonResponse(404, { error: "Referral code not found. Double check with your friend!" });
            }
            if (referrer.id === user.id) {
              return jsonResponse(400, { error: "You cannot use your own referral code." });
            }

            let existingReferee: ReferralRow | null = null;
            let referrerQualifiedCount = 0;

            if (useSql) {
              const [{ data: mine }, { count }] = await Promise.all([
                dbAny.from("referrals").select("*").eq("referee_id", user.id).maybeSingle(),
                dbAny
                  .from("referrals")
                  .select("id", { count: "exact", head: true })
                  .eq("referrer_id", referrer.id)
                  .eq("status", "qualified"),
              ]);
              existingReferee = (mine ?? null) as ReferralRow | null;
              referrerQualifiedCount = count ?? 0;
            } else {
              const all = await readAllLedgerFallback(dbAny);
              existingReferee = all.find((r) => r.referee_id === user.id) ?? null;
              referrerQualifiedCount = all.filter(
                (r) => r.referrer_id === referrer.id && r.status === "qualified"
              ).length;
            }

            if (existingReferee) {
              return jsonResponse(400, { error: "You have already claimed a referral code." });
            }
            if (referrerQualifiedCount >= refConfig.max_rewards_per_user) {
              return jsonResponse(400, { error: "This friend has reached the Beta referral reward limit." });
            }

            const focusSecs = await getCompletedFocusSeconds(dbAny, user.id);
            const nowIso = new Date().toISOString();
            const newRow: ReferralRow = {
              id: crypto.randomUUID(),
              referrer_id: referrer.id,
              referee_id: user.id,
              code_used: code,
              status: "pending",
              referee_focus_seconds: focusSecs,
              qualified_at: null,
              rewarded_at: null,
              created_at: nowIso,
            };

            if (useSql) {
              const { error: insErr } = await dbAny.from("referrals").insert({
                id: newRow.id,
                referrer_id: newRow.referrer_id,
                referee_id: newRow.referee_id,
                code_used: newRow.code_used,
                status: "pending",
                referee_focus_seconds: focusSecs,
                created_at: nowIso,
              });
              if (insErr) {
                return jsonResponse(400, { error: "Referral code already applied." });
              }
            } else {
              const all = await readAllLedgerFallback(dbAny);
              await writeAllLedgerFallback(dbAny, [newRow, ...all]);
            }

            const neededSecs = refConfig.min_focus_minutes * 60;
            if (focusSecs >= neededSecs) {
              const rewarded = await qualifyAndRewardRow(
                dbAny,
                newRow,
                refConfig,
                orbsEnabled,
                useSql,
                focusSecs
              );
              if (rewarded.status === "qualified") {
                return jsonResponse(200, {
                  success: true,
                  status: "qualified",
                  message: `Linked with ${referrer.display_name || "your friend"}! Rewards unlocked for both of you!`,
                });
              }
            }

            const remMins = Math.max(1, Math.ceil((neededSecs - focusSecs) / 60));
            return jsonResponse(200, {
              success: true,
              status: "pending",
              message: `Referral linked to ${referrer.display_name || "your friend"}! Focus for ${remMins}m to unlock rewards for both of you.`,
            });
          }

          // ─── Post-session qualification check ───────────────────────
          if (action === "check_qualification") {
            let myRow: ReferralRow | null = null;
            if (useSql) {
              const { data } = await dbAny
                .from("referrals")
                .select("*")
                .eq("referee_id", user.id)
                .eq("status", "pending")
                .maybeSingle();
              myRow = (data ?? null) as ReferralRow | null;
            } else {
              const all = await readAllLedgerFallback(dbAny);
              myRow = all.find((r) => r.referee_id === user.id && r.status === "pending") ?? null;
            }

            if (!myRow) {
              return jsonResponse(200, { qualifiedNow: false });
            }

            const focusSecs = await getCompletedFocusSeconds(dbAny, user.id);
            const neededSecs = refConfig.min_focus_minutes * 60;
            if (focusSecs < neededSecs) {
              return jsonResponse(200, {
                qualifiedNow: false,
                remainingSeconds: neededSecs - focusSecs,
              });
            }

            const updated = await qualifyAndRewardRow(
              dbAny,
              myRow,
              refConfig,
              orbsEnabled,
              useSql,
              focusSecs
            );

            return jsonResponse(200, {
              qualifiedNow: updated.status === "qualified",
              message:
                updated.status === "qualified"
                  ? "🎉 Referral verified! Both you and your friend earned your referral gift!"
                  : undefined,
            });
          }

          return jsonResponse(400, { error: "Unsupported action" });
        } catch (err: any) {
          console.error("[Referrals POST] Error:", err);
          return jsonResponse(500, { error: err?.message || "Server error" });
        }
      },
    },
  },
});
