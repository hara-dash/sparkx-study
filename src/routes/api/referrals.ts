import { createFileRoute } from "@tanstack/react-router";
import crypto from "crypto";
import {
  claimReferralRewardsForUser,
  getRefereeProgress,
  hasReferralsTable,
  loadReferralServerConfigs,
  readAllLedgerFallback,
  syncReferralEligibility,
  writeAllLedgerFallback,
  type ServerReferralRow,
} from "@/lib/referrals.server";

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

async function authenticateUser(request: Request, supabaseAdmin: any) {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.replace(/^bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user?.id) return null;
  return data.user as { id: string; email?: string | null };
}

async function resolveReferrerByCode(
  dbAny: any,
  code: string
): Promise<{ id: string; display_name: string | null } | null> {
  const clean = normalizeCode(code);
  if (clean.length < 5) return null;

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
    if (data && data.length > 0) return data[0];
  }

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

async function attachDisplayNames(dbAny: any, rows: ServerReferralRow[]) {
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

function sumReferrerClaimedOrbs(rows: ServerReferralRow[]): number {
  let total = 0;
  for (const r of rows) {
    if (r.status === "revoked") continue;
    const claims = new Set(r.referrer_claims ?? r.milestones_claimed ?? []);
    const rewards = r.milestone_rewards;
    if (rewards && typeof rewards === "object") {
      for (const stageKey of claims) {
        total += Number(rewards[stageKey]?.referrer?.orbs) || 0;
      }
    } else if (claims.has("signup")) {
      total += Number(r.referrer_gift?.orbs) || 0;
    }
  }
  return total;
}

export const Route = createFileRoute("/api/referrals")({
  staticData: { sitemap: false },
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

          const { refConfig, enabled } = await loadReferralServerConfigs(supabaseAdmin);
          const myCode = await ensureMyReferralCode(dbAny, user.id);

          if (!enabled) {
            return jsonResponse(200, {
              enabled: false,
              myCode,
              referralsMade: [],
              referredBy: null,
              totalOrbsEarned: 0,
              claimableCount: 0,
              qualifiedCount: 0,
              pendingCount: 0,
            });
          }

          const useSql = await hasReferralsTable(dbAny);
          let madeRows: ServerReferralRow[] = [];
          let myRefRow: ServerReferralRow | null = null;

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
            madeRows = (made ?? []) as ServerReferralRow[];
            myRefRow = (mine ?? null) as ServerReferralRow | null;
          } else {
            const all = await readAllLedgerFallback(dbAny);
            madeRows = all.filter((r) => r.referrer_id === user.id);
            myRefRow = all.find((r) => r.referee_id === user.id) ?? null;
          }

          if (myRefRow && myRefRow.status !== "revoked") {
            myRefRow = await syncReferralEligibility(dbAny, myRefRow, refConfig, useSql);
          }

          const evaluatedMade: ServerReferralRow[] = [];
          for (const row of madeRows) {
            if (row.status === "revoked") {
              evaluatedMade.push(row);
              continue;
            }
            evaluatedMade.push(await syncReferralEligibility(dbAny, row, refConfig, useSql));
          }

          const enrichedMade = await attachDisplayNames(dbAny, evaluatedMade);
          const enrichedMine = myRefRow
            ? (await attachDisplayNames(dbAny, [myRefRow]))[0] ?? null
            : null;

          const claimableFromMade = enrichedMade.reduce(
            (sum, r) => sum + (r.claimable_for_referrer?.length ?? 0),
            0
          );
          const claimableFromMine = enrichedMine?.claimable_for_referee?.length ?? 0;

          const qualified = enrichedMade.filter((r) => r.status === "qualified");

          return jsonResponse(200, {
            enabled: true,
            myCode,
            referralsMade: enrichedMade,
            referredBy: enrichedMine,
            totalOrbsEarned: sumReferrerClaimedOrbs(enrichedMade),
            claimableCount: claimableFromMade + claimableFromMine,
            qualifiedCount: qualified.length,
            pendingCount: enrichedMade.filter((r) => r.status === "pending").length,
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
          const { refConfig, enabled, orbsEnabled } = await loadReferralServerConfigs(supabaseAdmin);
          const useSql = await hasReferralsTable(dbAny);

          // ─── Owner Admin Actions ────────────────────────────────────
          if (action.startsWith("admin_")) {
            const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
              _user_id: user.id,
              _role: "admin",
            });
            if (!isAdmin) return jsonResponse(403, { error: "Owner access required" });

            if (action === "admin_list") {
              let rows: ServerReferralRow[] = [];
              if (useSql) {
                const { data } = await dbAny
                  .from("referrals")
                  .select("*")
                  .order("created_at", { ascending: false })
                  .limit(100);
                rows = (data ?? []) as ServerReferralRow[];
              } else {
                rows = (await readAllLedgerFallback(dbAny)).slice(0, 100);
              }
              return jsonResponse(200, { referrals: await attachDisplayNames(dbAny, rows) });
            }

            const referralId = String(body["referralId"] || "");
            if (!referralId) return jsonResponse(400, { error: "Missing referralId" });

            let target: ServerReferralRow | null = null;
            if (useSql) {
              const { data } = await dbAny
                .from("referrals")
                .select("*")
                .eq("id", referralId)
                .maybeSingle();
              target = (data ?? null) as ServerReferralRow | null;
            } else {
              target = (await readAllLedgerFallback(dbAny)).find((r) => r.id === referralId) ?? null;
            }
            if (!target) return jsonResponse(404, { error: "Referral record not found" });

            if (action === "admin_approve") {
              if (target.status === "qualified") {
                return jsonResponse(200, { success: true, message: "Already verified" });
              }
              const forceConfig = { ...refConfig, min_focus_minutes: 0 };
              await syncReferralEligibility(dbAny, target, forceConfig, useSql);
              return jsonResponse(200, {
                success: true,
                message: "Marked as verified! Both users can now claim their rewards.",
              });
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

          // ─── Claim Referral Reward (Button on /referrals page) ─────
          if (action === "claim_reward") {
            const targetReferralId =
              typeof body["referralId"] === "string" ? body["referralId"] : undefined;
            const rawStage = body["stage"];
            const targetStage =
              rawStage === "signup" || rawStage === "active_days" || rawStage === "pro_upgrade"
                ? rawStage
                : undefined;

            const result = await claimReferralRewardsForUser(
              dbAny,
              user.id,
              refConfig,
              orbsEnabled,
              useSql,
              targetReferralId,
              targetStage
            );

            if (result.claimedCount === 0) {
              return jsonResponse(400, {
                error: "No ready rewards to claim yet — keep studying to unlock!",
              });
            }

            const parts: string[] = [];
            if (result.totalOrbsGranted > 0) parts.push(`+${result.totalOrbsGranted} 🔮 Spark Orbs`);
            if (result.proDaysGranted > 0) parts.push(`+${result.proDaysGranted}d SparkX Pro`);
            if (result.itemsGranted.length > 0) parts.push(`${result.itemsGranted.length} Gift Item`);

            return jsonResponse(200, {
              success: true,
              ...result,
              message: `🎉 Claimed ${parts.join(" & ") || "your referral reward"}!`,
            });
          }

          // ─── Claim Referral Attribution Code (Signup only via ?ref=) ─
          if (action === "claim") {
            const code = normalizeCode(body["code"] as string | undefined);
            if (code.length < 5) {
              return jsonResponse(400, { error: "Invalid referral code format." });
            }

            const referrer = await resolveReferrerByCode(dbAny, code);
            if (!referrer) {
              return jsonResponse(404, { error: "Referral code not found." });
            }
            if (referrer.id === user.id) {
              return jsonResponse(400, { error: "You cannot use your own referral code." });
            }

            let existingReferee: ServerReferralRow | null = null;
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
              existingReferee = (mine ?? null) as ServerReferralRow | null;
              referrerQualifiedCount = count ?? 0;
            } else {
              const all = await readAllLedgerFallback(dbAny);
              existingReferee = all.find((r) => r.referee_id === user.id) ?? null;
              referrerQualifiedCount = all.filter(
                (r) => r.referrer_id === referrer.id && r.status === "qualified"
              ).length;
            }

            if (existingReferee) {
              return jsonResponse(400, { error: "Referral code already applied." });
            }
            if (referrerQualifiedCount >= refConfig.max_rewards_per_user) {
              return jsonResponse(400, { error: "Referrer has reached the Beta reward cap." });
            }

            const progress = await getRefereeProgress(dbAny, user.id);
            const nowIso = new Date().toISOString();
            const newRow: ServerReferralRow = {
              id: crypto.randomUUID(),
              referrer_id: referrer.id,
              referee_id: user.id,
              code_used: code,
              status: "pending",
              referee_focus_seconds: progress.focusSeconds,
              milestones_claimed: [],
              milestone_rewards: {},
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
                referee_focus_seconds: progress.focusSeconds,
                created_at: nowIso,
              });
              if (insErr) {
                return jsonResponse(400, { error: "Referral code already applied." });
              }
            } else {
              const all = await readAllLedgerFallback(dbAny);
              await writeAllLedgerFallback(dbAny, [newRow, ...all]);
            }

            const synced = await syncReferralEligibility(dbAny, newRow, refConfig, useSql);
            if ((synced.claimable_for_referee?.length ?? 0) > 0) {
              return jsonResponse(200, {
                success: true,
                status: "qualified",
                message: `Joined via ${referrer.display_name || "your friend"}'s invite! Visit Refer & Earn to claim your welcome gift.`,
              });
            }

            const neededSecs = refConfig.min_focus_minutes * 60;
            const remMins = Math.max(1, Math.ceil((neededSecs - progress.focusSeconds) / 60));
            return jsonResponse(200, {
              success: true,
              status: "pending",
              message: `Invite linked to ${referrer.display_name || "your friend"}! Focus ${remMins}m to unlock your claimable reward.`,
            });
          }

          // ─── Post-session qualification & milestone check ───────────
          if (action === "check_qualification") {
            let myRow: ServerReferralRow | null = null;
            if (useSql) {
              const { data } = await dbAny
                .from("referrals")
                .select("*")
                .eq("referee_id", user.id)
                .neq("status", "revoked")
                .maybeSingle();
              myRow = (data ?? null) as ServerReferralRow | null;
            } else {
              const all = await readAllLedgerFallback(dbAny);
              myRow = all.find((r) => r.referee_id === user.id && r.status !== "revoked") ?? null;
            }

            if (!myRow) {
              return jsonResponse(200, { qualifiedNow: false });
            }

            const synced = await syncReferralEligibility(dbAny, myRow, refConfig, useSql);
            const hasReady = (synced.claimable_for_referee?.length ?? 0) > 0;

            return jsonResponse(200, {
              qualifiedNow: hasReady,
              message: hasReady
                ? "🎁 Referral welcome gift is ready to claim in Refer & Earn!"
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
