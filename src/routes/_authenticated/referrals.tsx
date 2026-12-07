import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Gift,
  Copy,
  Check,
  Share2,
  Users,
  Sparkles,
  CheckCircle2,
  Clock,
  Crown,
  Calendar,
  Award,
  Send,
  RefreshCw,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useUser, initials } from "@/lib/auth";
import {
  useReferralConfig,
  useMyReferrals,
  formatReferralGift,
  fallbackReferralCode,
  claimReferralReward,
  hasGiftReward,
  type ReferralRecordView,
} from "@/lib/referrals";

export const Route = createFileRoute("/_authenticated/referrals")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Refer & Earn — Study SparkX" },
      { name: "description", content: "Track referred friends, view milestones, and claim referral rewards." },
      { property: "og:title", content: "Refer & Earn — Study SparkX" },
      { property: "og:description", content: "Track referred friends, view milestones, and claim referral rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReferralsPage,
});

type FilterKey = "all" | "ready" | "pending" | "claimed";

const AMBASSADOR_TIERS = [
  { min: 0, label: "Starter", emoji: "🌱" },
  { min: 1, label: "Scout", emoji: "⚡" },
  { min: 3, label: "Catalyst", emoji: "🔥" },
  { min: 5, label: "Ambassador", emoji: "🏅" },
  { min: 10, label: "Legend", emoji: "👑" },
];

function resolveAmbassadorTier(verifiedCount: number) {
  let current = AMBASSADOR_TIERS[0]!;
  let next: (typeof AMBASSADOR_TIERS)[number] | null = null;
  for (let i = 0; i < AMBASSADOR_TIERS.length; i++) {
    if (verifiedCount >= AMBASSADOR_TIERS[i]!.min) {
      current = AMBASSADOR_TIERS[i]!;
      next = AMBASSADOR_TIERS[i + 1] ?? null;
    }
  }
  return { current, next };
}

function ReferralsPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const { config, enabled, orbsEnabled, isLoading: cfgLoading } = useReferralConfig();
  const referralsQuery = useMyReferrals(user?.id, enabled && Boolean(user?.id));

  const [filter, setFilter] = useState<FilterKey>("all");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  if (!cfgLoading && !enabled) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl py-10 space-y-4">
          <Link
            to="/you"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to Profile
          </Link>
          <div className="rounded-3xl border border-border bg-card p-8 text-center space-y-3">
            <div className="mx-auto size-14 rounded-2xl bg-muted grid place-items-center text-2xl">
              🎁
            </div>
            <h1 className="font-display text-xl font-black text-foreground">
              Refer &amp; Earn is Currently Paused
            </h1>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              The referral beta program has been temporarily paused by the Study Spark team. Check back soon!
            </p>
            <Button asChild size="sm" className="rounded-xl font-bold mt-2">
              <Link to="/you">Return to Profile</Link>
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const summary = referralsQuery.data;
  const myCode = summary?.myCode || fallbackReferralCode(user?.id);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://sparkx-study.lovable.app";
  const inviteLink = `${origin}/auth?ref=${encodeURIComponent(myCode)}`;

  const made = summary?.referralsMade ?? [];
  const referredBy = summary?.referredBy ?? null;
  const claimableCount = summary?.claimableCount ?? 0;
  const qualifiedCount = summary?.qualifiedCount ?? 0;
  const pendingCount = summary?.pendingCount ?? 0;
  const totalOrbsEarned = summary?.totalOrbsEarned ?? 0;

  const referrerLabel = formatReferralGift(config.referrer_gift, orbsEnabled);
  const refereeLabel = formatReferralGift(config.referee_gift, orbsEnabled);
  const activeDaysLabel = formatReferralGift(config.active_days_gift, orbsEnabled);
  const proUpgradeLabel = formatReferralGift(config.pro_upgrade_gift, orbsEnabled);

  const tierInfo = resolveAmbassadorTier(qualifiedCount);
  const tierProgressPct = tierInfo.next
    ? Math.min(
        100,
        Math.round(
          ((qualifiedCount - tierInfo.current.min) / (tierInfo.next.min - tierInfo.current.min)) * 100
        )
      )
    : 100;

  const handleCopy = async (text: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
        toast.success("Referral code copied!");
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
        toast.success("Invite link copied!");
      }
    } catch {
      toast.error("Could not copy automatically");
    }
  };

  const handleShareInvite = async (customText?: string) => {
    const text =
      customText ||
      `Join me on Study Spark! Use my invite link and focus ${config.min_focus_minutes}m to unlock ${refereeLabel} (and I get ${referrerLabel}): ${inviteLink}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Join Study Spark — Refer & Earn",
          text,
          url: inviteLink,
        });
        return;
      } catch {}
    }
    await handleCopy(text, "link");
  };

  const handleClaim = async (params?: {
    referralId?: string;
    stage?: "signup" | "active_days" | "pro_upgrade";
    keyLabel: string;
  }) => {
    setClaimingKey(params?.keyLabel ?? "all");
    try {
      const res = await claimReferralReward(
        params?.referralId ? { referralId: params.referralId, ...(params.stage ? { stage: params.stage } : {}) } : undefined
      );
      if (!res.success) {
        toast.error(res.error || "Could not claim reward");
        return;
      }
      toast.success(res.message || "Reward claimed!");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["my-referrals", user?.id] }),
        qc.invalidateQueries({ queryKey: ["spark-orbs", user?.id] }),
        qc.invalidateQueries({ queryKey: ["premium-status"] }),
        qc.invalidateQueries({ queryKey: ["profile", user?.id] }),
      ]);
    } finally {
      setClaimingKey(null);
    }
  };

  const handleNudgeFriend = (row: ReferralRecordView) => {
    const minsLeft = Math.max(
      1,
      Math.ceil((config.min_focus_minutes * 60 - (row.referee_focus_seconds || 0)) / 60)
    );
    const msg = `Hey ${row.referee_name || "friend"}! Finish ${minsLeft} more min of study on Study Spark so both of us can claim our referral gifts (${refereeLabel} & ${referrerLabel})!`;
    void handleShareInvite(msg);
  };

  const filteredRows = made.filter((row) => {
    const hasClaimable = (row.claimable_for_referrer?.length ?? 0) > 0;
    if (filter === "ready") return hasClaimable;
    if (filter === "pending") return row.status === "pending";
    if (filter === "claimed") return row.status === "qualified" && !hasClaimable;
    return true;
  });

  const readyFriendsCount = made.filter((r) => (r.claimable_for_referrer?.length ?? 0) > 0).length;

  return (
    <AppShell>
      <div className="space-y-6 pb-8">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/you"
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
          >
            <ArrowLeft className="size-4" />
            Back to Profile
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void qc.invalidateQueries({ queryKey: ["my-referrals", user?.id] })}
            disabled={referralsQuery.isFetching}
            className="rounded-xl text-xs font-bold gap-1.5 h-8"
          >
            <RefreshCw className={`size-3.5 ${referralsQuery.isFetching ? "animate-spin" : ""}`} />
            Refresh Status
          </Button>
        </div>

        {/* Hero Summary Banner */}
        <section className="relative overflow-hidden rounded-[28px] border border-brand/30 bg-gradient-to-br from-brand/15 via-card to-purple-500/10 p-6 shadow-md space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="size-12 shrink-0 rounded-2xl bg-brand text-brand-foreground grid place-items-center shadow-sm">
                <Gift className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-2xl font-black tracking-tight text-foreground">
                    Refer &amp; Earn Hub
                  </h1>
                  {config.beta_badge && (
                    <span className="rounded-full bg-amber-500/20 border border-amber-500/35 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-300">
                      BETA
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{config.headline}</p>
              </div>
            </div>

            {claimableCount > 0 && (
              <Button
                type="button"
                onClick={() => void handleClaim({ keyLabel: "all" })}
                disabled={claimingKey !== null}
                className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-5 h-10 shadow-lg gap-2 shrink-0 animate-pulse"
              >
                <Sparkles className="size-4" />
                {claimingKey === "all"
                  ? "Claiming Rewards..."
                  : `Claim All Ready (${claimableCount})`}
              </Button>
            )}
          </div>

          {/* 4 Key Stat Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-background/80 border border-border/60 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Ready to Claim
              </p>
              <p className="font-display text-xl font-black text-emerald-500 mt-0.5 tabular-nums">
                {claimableCount} {claimableCount === 1 ? "Gift" : "Gifts"}
              </p>
            </div>
            <div className="rounded-2xl bg-background/80 border border-border/60 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Total Earned
              </p>
              <p className="font-display text-xl font-black text-purple-500 mt-0.5 tabular-nums">
                🔮 {totalOrbsEarned}
              </p>
            </div>
            <div className="rounded-2xl bg-background/80 border border-border/60 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Verified Friends
              </p>
              <p className="font-display text-xl font-black text-foreground mt-0.5 tabular-nums">
                {qualifiedCount}
              </p>
            </div>
            <div className="rounded-2xl bg-background/80 border border-border/60 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                In Progress
              </p>
              <p className="font-display text-xl font-black text-amber-500 mt-0.5 tabular-nums">
                {pendingCount}
              </p>
            </div>
          </div>

          {/* Ambassador Rank Progress */}
          <div className="rounded-2xl bg-background/70 border border-border/60 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Award className="size-4 text-brand" />
                Rank: {tierInfo.current.emoji} {tierInfo.current.label}
              </span>
              <span className="text-muted-foreground font-semibold">
                {tierInfo.next
                  ? `${tierInfo.next.min - qualifiedCount} more verified invite${
                      tierInfo.next.min - qualifiedCount === 1 ? "" : "s"
                    } to ${tierInfo.next.emoji} ${tierInfo.next.label}`
                  : "Max Ambassador Tier Reached! 🎉"}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand to-purple-500 transition-all duration-500"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Invited User Welcome Gift Claim Banner (only shown if signed up via invite) */}
        {referredBy && (
          <section
            className={`rounded-3xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              (referredBy.claimable_for_referee?.length ?? 0) > 0
                ? "bg-emerald-500/10 border-emerald-500/35"
                : "bg-card border-border/70"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-lg">🎉</span>
                <h2 className="font-display text-sm font-black text-foreground">
                  Invited by {referredBy.referrer_name || "your friend"}
                </h2>
                <span className="font-mono text-[10px] font-bold rounded bg-muted px-2 py-0.5 text-muted-foreground">
                  {referredBy.code_used}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {(referredBy.claimable_for_referee?.length ?? 0) > 0
                  ? `You completed your qualifying focus session! Claim your ${refereeLabel} welcome gift now.`
                  : (referredBy.referee_claims ?? []).includes("signup")
                    ? `Your ${refereeLabel} welcome gift has been claimed!`
                    : `Study for ${Math.max(
                        1,
                        Math.ceil(
                          (config.min_focus_minutes * 60 - (referredBy.referee_focus_seconds || 0)) / 60
                        )
                      )} more min in Focus to unlock your ${refereeLabel} welcome gift!`}
              </p>
            </div>

            {(referredBy.claimable_for_referee?.length ?? 0) > 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void handleClaim({
                    referralId: referredBy.id,
                    stage: "signup",
                    keyLabel: `welcome_${referredBy.id}`,
                  })
                }
                disabled={claimingKey !== null}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shrink-0 gap-1.5"
              >
                <Gift className="size-3.5" />
                {claimingKey === `welcome_${referredBy.id}`
                  ? "Claiming..."
                  : `Claim ${refereeLabel}`}
              </Button>
            ) : (referredBy.referee_claims ?? []).includes("signup") ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-black shrink-0">
                <CheckCircle2 className="size-3.5" />
                Claimed
              </span>
            ) : (
              <Button asChild size="sm" variant="secondary" className="rounded-xl text-xs font-bold shrink-0">
                <Link to="/focus">Start Focus Session →</Link>
              </Button>
            )}
          </section>
        )}

        {/* Share Link & 3-Step Milestones Overview */}
        <section className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display text-base font-black text-foreground">
              Invite Friends &amp; Earn Up to 3 Milestones
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground">
              Cap: {config.max_rewards_per_user} verified referrals (Beta)
            </span>
          </div>

          {/* 3-Step Reward Roadmap */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-muted/35 border border-border/60 p-4 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-brand">
                Step 1 · Perfect Referral
              </span>
              <p className="font-display text-sm font-black text-foreground">
                {referrerLabel} + {refereeLabel}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Friend signs up via your link &amp; completes {config.min_focus_minutes}m focus.
              </p>
            </div>

            {config.active_days_enabled && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Calendar className="size-3" /> Step 2 · {config.active_days_target}-Day Habit
                </span>
                <p className="font-display text-sm font-black text-foreground">
                  +{activeDaysLabel} Bonus
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Unlock when your invited friend uses Study Spark for {config.active_days_target} days.
                </p>
              </div>
            )}

            {config.pro_upgrade_enabled && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Crown className="size-3" /> Step 3 · SparkX Pro
                </span>
                <p className="font-display text-sm font-black text-foreground">
                  +{proUpgradeLabel} Mega Bonus
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Unlock instantly whenever your referred friend buys SparkX Pro!
                </p>
              </div>
            )}
          </div>

          {/* Share Bar */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleCopy(myCode, "code")}
              className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-muted/30 hover:bg-muted/60 px-4 py-2.5 text-xs font-mono font-black text-foreground transition"
            >
              <span>{myCode}</span>
              {copiedCode ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5 text-muted-foreground" />}
            </button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopy(inviteLink, "link")}
              className="flex-1 rounded-2xl font-bold text-xs gap-1.5 h-10"
            >
              {copiedLink ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              {copiedLink ? "Invite Link Copied!" : "Copy Personal Invite Link"}
            </Button>
            <Button
              type="button"
              onClick={() => void handleShareInvite()}
              className="rounded-2xl bg-brand text-brand-foreground font-bold text-xs gap-1.5 h-10 px-5"
            >
              <Share2 className="size-3.5" />
              Share Now
            </Button>
          </div>
        </section>

        {/* Referred Users Status List */}
        <section className="rounded-3xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-brand" />
              <h2 className="font-display text-base font-black text-foreground">
                Your Referred Friends ({made.length})
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${made.length})` },
                  { id: "ready", label: `Ready (${readyFriendsCount})` },
                  { id: "pending", label: `In Progress (${pendingCount})` },
                  {
                    id: "claimed",
                    label: `Completed (${Math.max(0, qualifiedCount - readyFriendsCount)})`,
                  },
                ] as { id: FilterKey; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    filter === tab.id
                      ? "bg-foreground text-background shadow-xs"
                      : "bg-muted/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {referralsQuery.isLoading ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Loading your referrals...</p>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-2xl bg-muted/25 border border-dashed border-border p-8 text-center space-y-2">
              <p className="text-2xl">🤝</p>
              <p className="text-sm font-bold text-foreground">
                {made.length === 0 ? "No friends referred yet" : "No friends match this filter"}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {made.length === 0
                  ? "Share your invite link with study partners. Their live focus progress & your claimable rewards will appear right here!"
                  : "Try switching filter tabs above to view other referrals."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRows.map((row) => {
                const name = row.referee_name || "Study Friend";
                const claimable = new Set(row.claimable_for_referrer ?? []);
                const claimed = new Set(row.referrer_claims ?? row.milestones_claimed ?? []);
                const focusMins = Math.floor((row.referee_focus_seconds || 0) / 60);
                const focusTarget = Math.max(1, config.min_focus_minutes);
                const focusPct = Math.min(100, Math.round((focusMins / focusTarget) * 100));
                const activeDays = row.referee_active_days ?? 0;
                const daysPct = Math.min(
                  100,
                  Math.round((activeDays / Math.max(1, config.active_days_target)) * 100)
                );

                return (
                  <div
                    key={row.id}
                    className={`rounded-2xl border p-4 space-y-3 transition ${
                      claimable.size > 0
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-border/70 bg-muted/15"
                    }`}
                  >
                    {/* Friend Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-10 rounded-full bg-brand/15 text-brand font-display font-black text-sm grid place-items-center shrink-0">
                          {initials(name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-black text-foreground truncate">
                            {name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Joined {new Date(row.created_at).toLocaleDateString()} · Code{" "}
                            <span className="font-mono">{row.code_used}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {row.status === "pending" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleNudgeFriend(row)}
                            className="h-7 rounded-xl text-[11px] font-bold gap-1"
                          >
                            <Send className="size-3" />
                            Remind Friend
                          </Button>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            claimable.size > 0
                              ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                              : row.status === "qualified"
                                ? "bg-brand/15 text-brand"
                                : row.status === "pending"
                                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                  : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {claimable.size > 0
                            ? `${claimable.size} Ready to Claim 🎁`
                            : row.status === "qualified"
                              ? "Verified Friend ✓"
                              : row.status === "pending"
                                ? "In Progress ⏳"
                                : "Revoked"}
                        </span>
                      </div>
                    </div>

                    {/* 3-Milestone Tracker Grid */}
                    {row.status !== "revoked" && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {/* Stage 1: First Focus */}
                        <div className="rounded-xl bg-background/80 border border-border/60 p-3 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-foreground">1. First Focus</span>
                              <span className="text-muted-foreground tabular-nums">
                                {Math.min(focusMins, config.min_focus_minutes)}/{config.min_focus_minutes}m
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-brand transition-all"
                                style={{ width: `${config.min_focus_minutes === 0 ? 100 : focusPct}%` }}
                              />
                            </div>
                          </div>

                          {claimed.has("signup") ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-500">
                              <CheckCircle2 className="size-3.5" /> Claimed ({referrerLabel})
                            </span>
                          ) : claimable.has("signup") ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={claimingKey !== null}
                              onClick={() =>
                                void handleClaim({
                                  referralId: row.id,
                                  stage: "signup",
                                  keyLabel: `${row.id}_signup`,
                                })
                              }
                              className="h-7 w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black"
                            >
                              {claimingKey === `${row.id}_signup`
                                ? "Claiming..."
                                : `🎁 Claim ${referrerLabel}`}
                            </Button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                              <Clock className="size-3" /> Reward: {referrerLabel}
                            </span>
                          )}
                        </div>

                        {/* Stage 2: 7-Day Active Usage */}
                        {config.active_days_enabled && (
                          <div className="rounded-xl bg-background/80 border border-border/60 p-3 flex flex-col justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="text-foreground">
                                  2. {config.active_days_target}-Day Habit
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                  {Math.min(activeDays, config.active_days_target)}/
                                  {config.active_days_target}d
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all"
                                  style={{ width: `${daysPct}%` }}
                                />
                              </div>
                            </div>

                            {claimed.has("active_days") ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-500">
                                <CheckCircle2 className="size-3.5" /> Claimed (+{activeDaysLabel})
                              </span>
                            ) : claimable.has("active_days") ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={claimingKey !== null}
                                onClick={() =>
                                  void handleClaim({
                                    referralId: row.id,
                                    stage: "active_days",
                                    keyLabel: `${row.id}_days`,
                                  })
                                }
                                className="h-7 w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black"
                              >
                                {claimingKey === `${row.id}_days`
                                  ? "Claiming..."
                                  : `🎁 Claim +${activeDaysLabel}`}
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                                <Calendar className="size-3" /> Bonus: +{activeDaysLabel}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Stage 3: SparkX Pro Upgrade */}
                        {config.pro_upgrade_enabled && (
                          <div className="rounded-xl bg-background/80 border border-border/60 p-3 flex flex-col justify-between gap-2">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-foreground">3. SparkX Pro</span>
                              <span
                                className={
                                  row.referee_is_pro
                                    ? "text-amber-500 font-black"
                                    : "text-muted-foreground"
                                }
                              >
                                {row.referee_is_pro ? "Pro Active ✓" : "Free Tier"}
                              </span>
                            </div>

                            {claimed.has("pro_upgrade") ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-500">
                                <CheckCircle2 className="size-3.5" /> Claimed (+{proUpgradeLabel})
                              </span>
                            ) : claimable.has("pro_upgrade") ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={claimingKey !== null}
                                onClick={() =>
                                  void handleClaim({
                                    referralId: row.id,
                                    stage: "pro_upgrade",
                                    keyLabel: `${row.id}_pro`,
                                  })
                                }
                                className="h-7 w-full rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black"
                              >
                                {claimingKey === `${row.id}_pro`
                                  ? "Claiming..."
                                  : `👑 Claim +${proUpgradeLabel}`}
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                                <Crown className="size-3 text-amber-500" /> Bonus: +{proUpgradeLabel}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* FAQ / Rules */}
        <section className="rounded-3xl border border-border/60 bg-muted/20 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
            <HelpCircle className="size-4" />
            Program Rules (Beta)
          </div>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
            <li>
              Your friend must sign up using your invite link or referral code at registration (1 referral per account; self-referrals are blocked).
            </li>
            <li>
              Once your friend completes at least{" "}
              <span className="font-bold text-foreground">{config.min_focus_minutes} min</span> of focus time, both of you unlock the starter reward to claim right here.
            </li>
            {config.active_days_enabled && (
              <li>
                Active Habit Bonus (+{activeDaysLabel}) unlocks automatically after your friend logs focus sessions across{" "}
                <span className="font-bold text-foreground">{config.active_days_target} distinct days</span>.
              </li>
            )}
            {config.pro_upgrade_enabled && (
              <li>
                SparkX Pro Bonus (+{proUpgradeLabel}) becomes claimable as soon as your invited friend upgrades to SparkX Pro
                {hasGiftReward(config.pro_upgrade_referee_gift)
                  ? ` (plus ${formatReferralGift(config.pro_upgrade_referee_gift, orbsEnabled)} for them!)`
                  : "."}
              </li>
            )}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
