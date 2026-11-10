import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Gift, Copy, Check, Share2, Users, Sparkles, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useReferralConfig,
  useMyReferrals,
  formatReferralGift,
  claimReferralCode,
  fallbackReferralCode,
} from "@/lib/referrals";

interface ReferAndEarnCardProps {
  userId: string | undefined;
}

export function ReferAndEarnCard({ userId }: ReferAndEarnCardProps) {
  const qc = useQueryClient();
  const { config, enabled, orbsEnabled } = useReferralConfig();
  const referralsQuery = useMyReferrals(userId, enabled && Boolean(userId));

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [claimInput, setClaimInput] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [showList, setShowList] = useState(false);

  if (!enabled || !userId) return null;

  const summary = referralsQuery.data;
  const myCode = summary?.myCode || fallbackReferralCode(userId);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://sparkx-study.lovable.app";
  const inviteLink = `${origin}/auth?ref=${encodeURIComponent(myCode)}`;

  const referrerLabel = formatReferralGift(config.referrer_gift, orbsEnabled);
  const refereeLabel = formatReferralGift(config.referee_gift, orbsEnabled);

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
    const text = `Join me on Study Spark! Use my code ${myCode} when signing up and complete ${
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
      } catch {
        // User cancelled or unsupported; fallback to copy
      }
    }
    await handleCopy(text, "link");
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimInput.trim()) return;
    setClaiming(true);
    try {
      const res = await claimReferralCode(claimInput);
      if (!res.success) {
        toast.error(res.error || "Could not apply code");
        return;
      }
      toast.success(res.message || "Referral code applied!");
      setClaimInput("");
      await qc.invalidateQueries({ queryKey: ["my-referrals", userId] });
      await qc.invalidateQueries({ queryKey: ["spark-orbs", userId] });
      await qc.invalidateQueries({ queryKey: ["premium-status"] });
    } finally {
      setClaiming(false);
    }
  };

  const referredBy = summary?.referredBy;
  const made = summary?.referralsMade ?? [];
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
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
              {config.headline}
            </p>
          </div>
        </div>

        {(qualifiedCount > 0 || pendingCount > 0) && (
          <button
            type="button"
            onClick={() => setShowList((v) => !v)}
            className="shrink-0 rounded-xl bg-muted/60 hover:bg-muted px-2.5 py-1.5 text-[11px] font-bold text-foreground flex items-center gap-1 transition"
          >
            <Users className="size-3.5 text-brand" />
            {qualifiedCount} Verified{pendingCount > 0 ? ` · ${pendingCount} Pending` : ""}
          </button>
        )}
      </div>

      {/* Rewards Breakdown */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-muted/40 border border-border/60 p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            You Get Per Referral
          </p>
          <p className="font-display text-sm font-black text-foreground mt-0.5">
            {referrerLabel}
          </p>
        </div>
        <div className="rounded-2xl bg-muted/40 border border-border/60 p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Your Friend Gets
          </p>
          <p className="font-display text-sm font-black text-foreground mt-0.5">
            {refereeLabel}
          </p>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        {config.description}{" "}
        {config.min_focus_minutes > 0 && (
          <span className="font-bold text-foreground">
            Qualifies automatically once your friend studies for {config.min_focus_minutes}+ min.
          </span>
        )}
      </p>

      {/* Referral Code & Share Link Actions */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => handleCopy(myCode, "code")}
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
          onClick={() => handleCopy(inviteLink, "link")}
          className="flex-1 rounded-2xl font-bold text-xs gap-1.5 h-9"
        >
          {copiedLink ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
          {copiedLink ? "Link Copied" : "Copy Invite Link"}
        </Button>

        <Button
          type="button"
          size="sm"
          onClick={handleShare}
          className="rounded-2xl bg-brand text-brand-foreground font-bold text-xs gap-1.5 h-9 hover:opacity-90"
        >
          <Share2 className="size-3.5" />
          Share Invite
        </Button>
      </div>

      {/* Friend's Code Status / Claim Input */}
      {referredBy ? (
        <div
          className={`rounded-2xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 ${
            referredBy.status === "qualified"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
              : referredBy.status === "pending"
                ? "bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300"
                : "bg-muted border-border text-muted-foreground"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {referredBy.status === "qualified" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <Clock className="size-4 shrink-0" />
            )}
            <span className="font-semibold truncate">
              {referredBy.status === "qualified"
                ? `Referred by ${referredBy.referrer_name || "Friend"} · Reward Credited!`
                : `Linked to ${referredBy.referrer_name || "Friend"} · Focus ${Math.max(
                    1,
                    Math.ceil(
                      (config.min_focus_minutes * 60 - (referredBy.referee_focus_seconds || 0)) / 60
                    )
                  )}m more to unlock both gifts!`}
            </span>
          </div>
          <span className="font-mono text-[10px] font-black shrink-0">{referredBy.code_used}</span>
        </div>
      ) : (
        <form onSubmit={handleClaim} className="flex items-center gap-2 pt-1">
          <Input
            value={claimInput}
            onChange={(e) => setClaimInput(e.target.value.toUpperCase())}
            placeholder="Have a friend's code? (e.g. SPK-A1B2C3D4)"
            className="h-9 rounded-xl text-xs font-mono uppercase"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={claiming || claimInput.trim().length < 5}
            className="h-9 rounded-xl font-bold text-xs shrink-0 px-3.5"
          >
            {claiming ? "Applying..." : "Apply"}
          </Button>
        </form>
      )}

      {/* Expandable Referral Activity */}
      {showList && made.length > 0 && (
        <div className="pt-2 border-t border-border/60 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
            <span>Your Invited Friends ({made.length})</span>
            {(summary?.totalOrbsEarned ?? 0) > 0 && (
              <span className="text-purple-500 flex items-center gap-1">
                <Sparkles className="size-3" /> +{summary?.totalOrbsEarned} 🔮 earned
              </span>
            )}
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {made.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-muted/30 border border-border/50 px-3 py-2 text-xs"
              >
                <span className="font-bold text-foreground truncate">
                  {row.referee_name || "Study Friend"}
                </span>
                {row.status === "qualified" ? (
                  <span className="shrink-0 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-black">
                    Verified · {formatReferralGift(row.referrer_gift || config.referrer_gift, orbsEnabled)}
                  </span>
                ) : row.status === "pending" ? (
                  <span className="shrink-0 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2 py-0.5 text-[10px] font-black">
                    Pending Focus
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px] font-bold">
                    Revoked
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
