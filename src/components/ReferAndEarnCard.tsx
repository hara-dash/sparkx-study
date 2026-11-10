import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Gift,
  Copy,
  Check,
  Share2,
  Sparkles,
  Crown,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useReferralConfig,
  useMyReferrals,
  formatReferralGift,
  fallbackReferralCode,
  hasGiftReward,
} from "@/lib/referrals";

interface ReferAndEarnCardProps {
  userId: string | undefined;
}

export function ReferAndEarnCard({ userId }: ReferAndEarnCardProps) {
  const { config, enabled, orbsEnabled } = useReferralConfig();
  const referralsQuery = useMyReferrals(userId, enabled && Boolean(userId));

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!enabled || !userId) return null;

  const summary = referralsQuery.data;
  const myCode = summary?.myCode || fallbackReferralCode(userId);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://sparkx-study.lovable.app";
  const inviteLink = `${origin}/auth?ref=${encodeURIComponent(myCode)}`;

  const referrerLabel = formatReferralGift(config.referrer_gift, orbsEnabled);
  const refereeLabel = formatReferralGift(config.referee_gift, orbsEnabled);
  const activeDaysLabel = formatReferralGift(config.active_days_gift, orbsEnabled);
  const proUpgradeLabel = formatReferralGift(config.pro_upgrade_gift, orbsEnabled);

  const handleCopy = async (text: string, type: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
        toast.success("Invite link copied!");
      } else {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
        toast.success("Referral code copied!");
      }
    } catch {
      toast.error("Could not copy automatically");
    }
  };

  const handleShare = async () => {
    const text = `Join me on Study Spark! Sign up with my link and complete ${
      config.min_focus_minutes > 0 ? `a ${config.min_focus_minutes}m focus session` : "signup"
    } — you get ${refereeLabel} and I get ${referrerLabel}! ${inviteLink}`;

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

  const claimableCount = summary?.claimableCount ?? 0;
  const qualifiedCount = summary?.qualifiedCount ?? 0;
  const pendingCount = summary?.pendingCount ?? 0;

  return (
    <section className="rounded-3xl border border-brand/25 bg-card p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 rounded-2xl bg-brand/15 text-brand grid place-items-center">
            <Gift className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-base font-black text-foreground">
                Refer &amp; Earn
              </h3>
              {config.beta_badge && (
                <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  BETA
                </span>
              )}
              {claimableCount > 0 && (
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300 animate-pulse">
                  {claimableCount} Ready to Claim!
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
              {config.headline}
            </p>
          </div>
        </div>

        <Link
          to="/referrals"
          className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-brand/10 hover:bg-brand/20 text-brand px-3 py-1.5 text-[11px] font-extrabold transition"
        >
          Status &amp; Claim
          <ChevronRight className="size-3.5" />
        </Link>
      </div>

      {/* Compact Milestone Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-muted/40 border border-border/60 p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            1. First Focus ({config.min_focus_minutes}m+)
          </p>
          <p className="font-display text-sm font-black text-foreground mt-0.5">
            You: {referrerLabel} · Friend: {refereeLabel}
          </p>
        </div>

        {config.active_days_enabled && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Calendar className="size-3" />
              2. Friend Active {config.active_days_target} Days
            </p>
            <p className="font-display text-sm font-black text-foreground mt-0.5">
              +{activeDaysLabel} Bonus
              {hasGiftReward(config.active_days_referee_gift) &&
                ` (+${formatReferralGift(config.active_days_referee_gift, orbsEnabled)} friend)`}
            </p>
          </div>
        )}
      </div>

      {config.pro_upgrade_enabled && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-purple-500/10 to-transparent border border-amber-500/30 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="size-4 text-amber-500 shrink-0" />
            <p className="text-xs font-extrabold text-foreground truncate">
              3. Friend buys SparkX Pro → <span className="text-amber-600 dark:text-amber-300">+{proUpgradeLabel} Mega Bonus!</span>
            </p>
          </div>
        </div>
      )}

      {/* Code & Share Actions + Dedicated Page CTA */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => void handleCopy(myCode, "code")}
          className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-muted/30 hover:bg-muted/60 px-3.5 py-2 text-xs font-mono font-black text-foreground transition"
          title="Copy referral code"
        >
          <span>{myCode}</span>
          {copiedCode ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5 text-muted-foreground" />}
        </button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopy(inviteLink, "link")}
          className="flex-1 rounded-2xl font-bold text-xs gap-1.5 h-9"
        >
          {copiedLink ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          {copiedLink ? "Link Copied" : "Copy Link"}
        </Button>

        <Button
          type="button"
          size="sm"
          onClick={() => void handleShare()}
          className="rounded-2xl bg-brand text-brand-foreground font-bold text-xs gap-1.5 h-9 hover:opacity-90"
        >
          <Share2 className="size-3.5" />
          Share
        </Button>
      </div>

      {/* Footer Link into /referrals */}
      <Button
        asChild
        variant={claimableCount > 0 ? "default" : "secondary"}
        className={`w-full rounded-2xl font-bold text-xs h-9 gap-1.5 ${
          claimableCount > 0 ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
        }`}
      >
        <Link to="/referrals">
          <Sparkles className="size-3.5" />
          {claimableCount > 0
            ? `Claim ${claimableCount} Ready Reward${claimableCount === 1 ? "" : "s"} Now →`
            : `Track Referred Friends (${qualifiedCount} Verified · ${pendingCount} Pending) →`}
        </Link>
      </Button>
    </section>
  );
}
