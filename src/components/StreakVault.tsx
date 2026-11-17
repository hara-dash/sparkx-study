import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useMyStats } from "@/lib/stats";
import { Button } from "@/components/ui/button";
import { Shield, Sparkles, Flame, Check, Info, AlertTriangle, Calendar, Gift, Award } from "lucide-react";
import { shareCard } from "@/lib/share-card";
import { useStreakMilestones, StreakMilestoneReward } from "@/lib/streak-milestones";
import { StreakCalendarModal } from "@/components/streak/StreakCalendarModal";
import { StreakRecoveryModal } from "@/components/streak/StreakRecoveryModal";
import { OnboardingGiftModal } from "@/components/streak/OnboardingGiftModal";

interface StreakVaultProps {
  displayName: string;
}

export function StreakVault({ displayName }: StreakVaultProps) {
  const { user } = useUser();
  const qc = useQueryClient();
  const myStats = useMyStats(user?.id);
  const [showInfo, setShowInfo] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showRecovery, setShowRecovery] = useState(true);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const streakMilestones = useStreakMilestones();

  const streak = myStats.data?.current ?? 0;
  const bestStreak = myStats.data?.best ?? streak;
  const shieldsHeld = myStats.data?.shieldsHeld ?? 0;
  const maxShields = myStats.data?.maxShields ?? 3;
  const progressToNext = myStats.data?.progressToNext ?? 0;
  const savedDays = myStats.data?.savedDays ?? 0;
  const savedDates = myStats.data?.savedDates ?? [];
  const status = myStats.data?.status ?? "broken";
  const canRecoverWithSaver = myStats.data?.canRecoverWithSaver ?? false;
  const brokenYesterdayDate = myStats.data?.brokenYesterdayDate;
  const streakBeforeBreak = myStats.data?.streakBeforeBreak ?? 1;

  // Track claimed milestone rewards in user's profile
  const [claiming, setClaiming] = useState<number | null>(null);

  const handleClaimMilestone = async (m: StreakMilestoneReward) => {
    if (!user) return;
    try {
      setClaiming(m.days);
      const claimedKey = `streak_milestone_claimed_${user.id}_${m.days}`;
      localStorage.setItem(claimedKey, "true");

      // Give orbs
      if (m.orbs > 0) {
        try {
          await supabase.from("spark_orbs_ledger").insert({
            user_id: user.id,
            amount: m.orbs,
            reason: `Streak Milestone (${m.days} Days): ${m.title}`,
          });
        } catch {}
      }

      // Add streak savers to profile
      if (m.streakSavers > 0) {
        try {
          const { data: pData } = await supabase
            .from("profiles")
            .select("focus_layout")
            .eq("id", user.id)
            .maybeSingle();
          const fl = (pData?.focus_layout as any) || {};
          const curShields = typeof fl.streak_shields === "number" ? fl.streak_shields : 1;
          await supabase.from("profiles").update({
            focus_layout: {
              ...fl,
              streak_shields: Math.min(maxShields, curShields + m.streakSavers),
            },
          }).eq("id", user.id);
        } catch {}
      }

      // Add avatar reward if unlocked
      if (m.avatarRewardId) {
        try {
          await supabase.from("user_items").insert({
            user_id: user.id,
            item_id: `studyicon_${m.avatarRewardId}`,
          });
        } catch {}
      }

      toast.success(`🎉 Milestone Claimed! +${m.orbs} Orbs, ${m.streakSavers > 0 ? `+${m.streakSavers} Saver, ` : ""}${m.badge}`);
      void qc.invalidateQueries({ queryKey: ["stats", user.id] });
      void qc.invalidateQueries({ queryKey: ["spark_orbs", user.id] });
    } catch {
      toast.error("Failed to claim reward");
    } finally {
      setClaiming(null);
    }
  };

  const isMilestoneClaimed = (days: number) => {
    if (!user) return false;
    try {
      return localStorage.getItem(`streak_milestone_claimed_${user.id}_${days}`) === "true";
    } catch {
      return false;
    }
  };

  const isGiftClaimed = typeof window !== "undefined" && user?.id
    ? localStorage.getItem(`spark_welcome_gift_claimed_${user.id}`) === "true"
    : false;

  return (
    <section className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 border border-border/80">
      {/* ─── Hero Streak Status ───────────────────────────────────────── */}
      <div
        className={`relative p-6 sm:p-7 transition-colors ${
          status === "saved_yesterday"
            ? "bg-gradient-to-br from-mint/25 via-mint/10 to-transparent"
            : status === "at_risk"
            ? "bg-gradient-to-br from-accent/35 via-accent/15 to-transparent"
            : status === "active_today"
            ? "bg-gradient-to-br from-brand/25 via-brand/10 to-transparent"
            : "bg-gradient-to-br from-ink/10 via-transparent to-transparent"
        }`}
      >
        {/* Top Control Header (Replaces absolute collision on mobile) */}
        <div className="flex items-center justify-between gap-2 pb-4">
          <span className="text-xs font-extrabold uppercase tracking-widest text-ink/60">
            Daily Study Streak
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowCalendar(true)}
              className="rounded-full text-xs font-bold gap-1.5 shadow-sm bg-card hover:bg-card/80 cursor-pointer h-8 px-3 shrink-0"
            >
              <Calendar className="size-3.5 text-brand" />
              <span>Calendar</span>
            </Button>

            <button
              type="button"
              aria-label="How streaks work"
              onClick={() => setShowInfo((v) => !v)}
              className="grid size-8 place-items-center rounded-full bg-card/80 text-sm font-bold ring-1 border border-border shadow-sm hover:bg-card cursor-pointer shrink-0"
            >
              <Info className="size-4 text-ink/70" />
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative shrink-0">
            <div className="grid size-20 sm:size-24 place-items-center rounded-3xl bg-card text-4xl sm:text-5xl shadow-md ring-4 ring-brand/30">
              🔥
            </div>
            {shieldsHeld > 0 && (
              <div
                title={`${shieldsHeld} Streak Shield${shieldsHeld > 1 ? "s" : ""} Armed`}
                className="absolute -bottom-2 -right-2 grid size-7 sm:size-8 place-items-center rounded-full bg-brand text-white shadow-md ring-2 ring-card text-xs font-bold"
              >
                🛡️
              </div>
            )}
          </div>

          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-ink/50 sm:hidden">Status:</span>

              {/* Status pill */}
              {status === "active_today" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-0.5 text-[11px] font-black text-mint">
                  <Check className="size-3" /> Logged Today
                </span>
              )}
              {status === "at_risk" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-black text-accent-foreground animate-pulse">
                  <AlertTriangle className="size-3" /> Complete a session today
                </span>
              )}
              {status === "saved_yesterday" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-black text-blue-600 dark:text-blue-400">
                  <Shield className="size-3" /> Shield Auto-Protected Yesterday!
                </span>
              )}
            </div>

            <h2 className="font-display text-4xl sm:text-5xl font-black leading-none text-ink">
              {streak} <span className="text-lg font-bold text-ink/50">day{streak === 1 ? "" : "s"}</span>
            </h2>
            <p className="text-xs font-semibold text-ink/60">
              Personal Best: <strong className="text-ink">{bestStreak} days</strong> · Vault: <strong className="text-brand">{shieldsHeld} Streak Savers</strong>
            </p>
          </div>
        </div>

        {/* Status Callout Banner */}
        {status === "saved_yesterday" && (
          <div className="mt-4 rounded-2xl bg-blue-500/15 border border-blue-500/30 p-3.5 flex items-center gap-3 text-xs font-bold text-ink">
            <span className="text-2xl">🛡️</span>
            <div>
              <p className="font-black text-ink">Streak Shield Deployed Yesterday!</p>
              <p className="text-[11px] text-ink/70 font-semibold">
                You were inactive yesterday, but 1 Streak Saver was automatically consumed to keep your streak alive. Focus today to keep burning!
              </p>
            </div>
          </div>
        )}

        {status === "at_risk" && (
          <div className="mt-4 rounded-2xl bg-accent/25 border border-accent/40 p-3.5 flex items-center gap-3 text-xs font-bold text-ink">
            <span className="text-2xl">⚡</span>
            <div>
              <p className="font-black text-ink">Keep your flame alive!</p>
              <p className="text-[11px] text-ink/70 font-semibold">
                Finish any focus session before 11:59 PM to log today's progress.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ─── Shield Vault (Peak Defense Center) ──────────────────────── */}
      <div className="p-6 space-y-6">
        <div className="rounded-2xl bg-ink/5 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="size-5 text-brand" />
              <h3 className="font-display text-base font-black text-ink">
                Streak Shield Vault
              </h3>
            </div>
            <span className="rounded-full bg-card px-3 py-1 text-xs font-black ring-1 border border-border/80">
              {shieldsHeld} of {maxShields} Armed
            </span>
          </div>

          {/* Visual Shield Slots: Single column on mobile for full legibility, 3 columns on tablet/desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {[1, 2, 3].map((slotIdx) => {
              const isArmed = slotIdx <= shieldsHeld;
              return (
                <div
                  key={slotIdx}
                  className={`rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 transition-all ${
                    isArmed
                      ? "bg-card ring-2 ring-brand/40 shadow-sm"
                      : "bg-card/50 border-2 border-dashed border-ink/15 opacity-75"
                  }`}
                >
                  <div
                    className={`size-10 rounded-2xl grid place-items-center text-lg shrink-0 ${
                      isArmed ? "bg-brand/15 text-brand shadow-sm" : "bg-ink/5 text-ink/30"
                    }`}
                  >
                    🛡️
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-ink">
                      {isArmed ? `Shield ${slotIdx}: Ready` : `Slot ${slotIdx}: Empty`}
                    </p>
                    <p className="text-[11px] font-semibold text-ink/60 truncate">
                      {isArmed ? "Auto-protects 1 day" : "Earned at 7-day streak"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Progress bar toward next shield */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs font-bold text-ink/65">
              <span>Next Shield Progress</span>
              <span className="text-brand font-black">
                {shieldsHeld >= maxShields ? "Vault Full" : `${progressToNext} / 5 Days`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full bg-gradient-to-r from-brand to-accent transition-all duration-500 rounded-full"
                style={{
                  width:
                    shieldsHeld >= maxShields
                      ? "100%"
                      : `${Math.min(100, (progressToNext / 5) * 100)}%`,
                }}
              />
            </div>
            <p className="text-[11px] font-semibold text-ink/45">
              {shieldsHeld >= maxShields
                ? "Your shield vault is completely filled! Any missed day is automatically bridged."
                : `Study ${5 - progressToNext} more day${
                    5 - progressToNext === 1 ? "" : "s"
                  } in a row to earn your next shield.`}
            </p>
          </div>
        </div>

        {/* ─── STREAK MILESTONE GIFTS & REWARDS ──────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="size-5 text-amber-500" />
              <h3 className="font-display text-base font-black text-ink">
                Streak Milestone Rewards & Gifts
              </h3>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              Earn Orbs, Badges, Savers & Avatars
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Starter Gift Card */}
            <div
              className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition ${
                isGiftClaimed
                  ? "bg-mint/5 border-mint/30"
                  : "bg-card border-amber-500/40 ring-2 ring-amber-500/20 shadow-sm"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-500/10 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                    Starter Gift
                  </span>
                  <span className="text-lg">🎁</span>
                </div>
                <h4 className="font-display text-sm font-black text-foreground pt-1">
                  Cadet Starter Gift
                </h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                  +35 Spark Orbs & Cadet Pass to boost your study streak.
                </p>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <span className="text-purple-600 dark:text-purple-400">🔮 +35</span>
                  <span className="text-amber-600 dark:text-amber-400">⚡ Cadet</span>
                </div>

                {isGiftClaimed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-mint">
                    <Check className="size-3" /> Claimed
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setGiftModalOpen(true)}
                    className="rounded-xl text-[11px] font-black bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xs px-2.5 py-1 h-auto"
                  >
                    Claim Gift
                  </Button>
                )}
              </div>
            </div>

            {streakMilestones.map((m) => {
              const unlocked = streak >= m.days;
              const claimed = isMilestoneClaimed(m.days);

              return (
                <div
                  key={m.days}
                  className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition ${
                    claimed
                      ? "bg-mint/5 border-mint/30"
                      : unlocked
                      ? "bg-card border-brand ring-2 ring-brand/30 shadow-sm"
                      : "bg-muted/20 border-border/60 opacity-80"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-ink/10 dark:bg-white/10 px-2 py-0.5 text-[10px] font-black">
                        Day {m.days} Milestone
                      </span>
                      <span className="text-lg">{m.badgeIcon}</span>
                    </div>
                    <h4 className="font-display text-sm font-black text-foreground pt-1">
                      {m.title}
                    </h4>
                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                      {m.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black">
                      <span className="text-purple-600 dark:text-purple-400">🔮 +{m.orbs}</span>
                      {m.streakSavers > 0 && (
                        <span className="text-blue-600 dark:text-blue-400">🛡️ +{m.streakSavers}</span>
                      )}
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-mint">
                        <Check className="size-3" /> Claimed
                      </span>
                    ) : unlocked ? (
                      <Button
                        size="sm"
                        onClick={() => handleClaimMilestone(m)}
                        disabled={claiming === m.days}
                        className="rounded-xl text-[11px] font-black bg-brand hover:bg-brand/90 text-white shadow-xs px-2.5 py-1 h-auto"
                      >
                        {claiming === m.days ? "Claiming..." : "Claim Gift"}
                      </Button>
                    ) : (
                      <span className="text-[11px] font-bold text-muted-foreground">
                        {m.days - streak}d left
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── How it works accordion ─────────────────────────────────── */}
        {showInfo && (
          <div className="rounded-2xl bg-muted/40 p-5 text-sm space-y-3 border border-border/80">
            <p className="font-display font-black text-ink flex items-center gap-2">
              🛡️ The Streak Shield & Milestone Rulebook
            </p>
            <ul className="space-y-2 text-xs font-semibold text-ink/70 leading-relaxed list-disc pl-4">
              <li>
                <strong>Welcome Gift:</strong> Every new user gets <strong>+1 free Streak Saver</strong> and <strong>+25 Spark Orbs</strong> on onboarding!
              </li>
              <li>
                <strong>Automatic Protection:</strong> If you miss a single day, an available shield in your vault is automatically consumed to bridge that day. Your streak never resets to 0!
              </li>
              <li>
                <strong>Emergency Recovery:</strong> If your streak broke because you had 0 shields, you can recover yesterday's run within 24 hours using a Streak Saver or 50 Orbs!
              </li>
              <li>
                <strong>Milestone Gifts:</strong> Complete 3, 5, 7, 14, 21, 30, 50, and 100-day streaks to claim Orbs, Avatars, Badges, and bonus Streak Savers. By Day 5 you earn enough orbs to adopt an avatar!
              </li>
            </ul>
          </div>
        )}

        {/* ─── Share ─────────────────────────────────────────────────── */}
        <div className="pt-2 border-t border-ink/5 flex items-center justify-between">
          <p className="text-xs font-bold text-muted-foreground">
            Consistency is the foundation of mastery.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="rounded-2xl font-bold text-xs"
            onClick={() =>
              void shareCard({
                title: "My Streak on Study Spark",
                big: `${streak} Days`,
                lines: [
                  `Current streak: ${streak} days 🔥`,
                  `Shields armed: ${shieldsHeld} 🛡️`,
                  "Building unstoppable study habits",
                ],
              }).catch(() => toast.error("Could not share streak"))
            }
          >
            Share Streak ↗
          </Button>
        </div>
      </div>

      {/* ─── MODALS ──────────────────────────────────────────────────── */}
      {showCalendar && (
        <StreakCalendarModal
          isOpen={showCalendar}
          onClose={() => setShowCalendar(false)}
          savedDates={savedDates}
          currentStreak={streak}
          bestStreak={bestStreak}
          shieldsHeld={shieldsHeld}
        />
      )}

      {canRecoverWithSaver && brokenYesterdayDate && showRecovery && (
        <StreakRecoveryModal
          isOpen={showRecovery}
          onClose={() => setShowRecovery(false)}
          userId={user?.id || ""}
          brokenDate={brokenYesterdayDate}
          streakBeforeBreak={streakBeforeBreak}
          shieldsHeld={shieldsHeld}
        />
      )}

      {user && (
        <OnboardingGiftModal
          userId={user.id}
          isOpen={giftModalOpen}
          onOpenChange={setGiftModalOpen}
          autoOpen={false}
          onClaim={() => {
            void qc.invalidateQueries({ queryKey: ["vault", user?.id] });
            void qc.invalidateQueries({ queryKey: ["spark-orbs", user?.id] });
          }}
        />
      )}
    </section>
  );
}
