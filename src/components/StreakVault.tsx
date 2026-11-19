import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useMyStats } from "@/lib/stats";
import { Button } from "@/components/ui/button";
import { Shield, Sparkles, Flame, Check, Info, AlertTriangle, Calendar, Gift, Award, X, Plus } from "lucide-react";
import { shareCard } from "@/lib/share-card";
import { useStreakMilestones, StreakMilestoneReward } from "@/lib/streak-milestones";
import { useStreakUiVersion } from "@/lib/app-config";
import { StreakCalendarModal } from "@/components/streak/StreakCalendarModal";
import { StreakRecoveryModal } from "@/components/streak/StreakRecoveryModal";
import { OnboardingGiftModal } from "@/components/streak/OnboardingGiftModal";
import { StreakSavedNotificationModal } from "@/components/streak/StreakSavedNotificationModal";
import { MatiksStreakSection } from "@/components/streak/MatiksStreakSection";
import { StreakAchievementsView } from "@/components/streak/StreakAchievementsView";
import { SparkBazaarModal } from "@/components/bazaar/SparkBazaarModal";
import { useIsPremium } from "@/components/PremiumGate";
import { creditUserOrbs } from "@/lib/spark-orbs";

interface StreakVaultProps {
  displayName: string;
  onOpenBazaar?: (tab?: string) => void;
}

export function StreakVault({ displayName, onOpenBazaar }: StreakVaultProps) {
  const { user } = useUser();
  const qc = useQueryClient();
  const isPremiumQuery = useIsPremium();
  const isPremium = Boolean(isPremiumQuery.data);
  const myStats = useMyStats(user?.id);
  const [showInfo, setShowInfo] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showRecovery, setShowRecovery] = useState(true);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [internalBazaarOpen, setInternalBazaarOpen] = useState(false);
  const [bazaarInitialTab, setBazaarInitialTab] = useState("buy");
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"overview" | "achievements">("overview");
  const streakMilestones = useStreakMilestones();
  const uiVersion = useStreakUiVersion();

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

  // Track claiming state
  const [claiming, setClaiming] = useState<number | null>(null);

  const handleClaimMilestone = async (m: StreakMilestoneReward) => {
    if (!user) return;
    try {
      setClaiming(m.days);
      const claimedKey = `streak_milestone_claimed_${user.id}_${m.days}`;
      localStorage.setItem(claimedKey, "true");

      // Give orbs with universal reactivity
      let updatedOrbs: any = null;
      if (m.orbs > 0) {
        try {
          updatedOrbs = await creditUserOrbs(
            user.id,
            m.orbs,
            `Streak Milestone (${m.days} Days): ${m.title}`
          );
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
          const { data: prof } = await supabase.from("profiles").select("focus_layout").eq("id", user.id).maybeSingle();
          const fl = (prof?.focus_layout as any) || {};
          const unlocked = Array.isArray(fl.unlocked_avatars) ? fl.unlocked_avatars : [];
          if (!unlocked.includes(`studyicon_${m.avatarRewardId}`)) {
            await supabase.from("profiles").update({
              focus_layout: {
                ...fl,
                unlocked_avatars: [...unlocked, `studyicon_${m.avatarRewardId}`],
              },
            }).eq("id", user.id);
          }
        } catch {}
      }

      if (updatedOrbs) {
        qc.setQueryData(["spark-orbs", user.id], updatedOrbs);
        qc.setQueryData(["spark_orbs", user.id], updatedOrbs);
      }
      toast.success(`🎉 Milestone Claimed! +${m.orbs} Orbs, ${m.streakSavers > 0 ? `+${m.streakSavers} Saver, ` : ""}${m.badge}`);
      void qc.invalidateQueries({ queryKey: ["stats", user.id] });
      void qc.invalidateQueries({ queryKey: ["spark-orbs", user.id] });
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

  const handleOpenBazaar = (tab = "survival") => {
    if (onOpenBazaar) {
      onOpenBazaar(tab);
    } else {
      setBazaarInitialTab(tab);
      setInternalBazaarOpen(true);
    }
  };

  useEffect(() => {
    if (user?.id && status === "saved_yesterday") {
      const dateKey = brokenYesterdayDate || new Date().toISOString().slice(0, 10);
      const seen = localStorage.getItem(`streak_saved_notified_${user.id}_${dateKey}`);
      if (!seen) {
        setSavedModalOpen(true);
      }
    }
  }, [user?.id, status, brokenYesterdayDate]);

  const handleDismissSavedModal = () => {
    if (user?.id) {
      const dateKey = brokenYesterdayDate || new Date().toISOString().slice(0, 10);
      localStorage.setItem(`streak_saved_notified_${user.id}_${dateKey}`, "true");
    }
    setSavedModalOpen(false);
  };

  return (
    <>
      {/* ─── Modern Dynamic Matiks View ───────────────────────────────── */}
      {uiVersion === "modern" ? (
        viewMode === "achievements" ? (
          <StreakAchievementsView
            onBack={() => setViewMode("overview")}
            streak={streak}
            shieldsHeld={shieldsHeld}
            onClaimMilestone={handleClaimMilestone}
            isMilestoneClaimed={isMilestoneClaimed}
            claiming={claiming}
          />
        ) : (
          <MatiksStreakSection
            streak={streak}
            bestStreak={bestStreak}
            shieldsHeld={shieldsHeld}
            maxShields={maxShields}
            status={status}
            savedDates={savedDates}
            onOpenCalendar={() => setShowCalendar(true)}
            onOpenInfo={() => setShowInfo(true)}
            onOpenRoadmap={() => setViewMode("achievements")}
            onOpenGift={() => setGiftModalOpen(true)}
            onOpenBazaar={handleOpenBazaar}
            isGiftClaimed={isGiftClaimed}
            displayName={displayName}
            onClaimMilestone={handleClaimMilestone}
            isMilestoneClaimed={isMilestoneClaimed}
            claiming={claiming}
          />
        )
      ) : (
        /* ─── Classic OG Vault Layout ──────────────────────────────────── */
        <section className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 border border-border/80">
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
            <div className="flex items-center justify-between gap-2 pb-4">
              <span className="text-xs font-extrabold uppercase tracking-widest text-ink/60">
                Daily Study Streak (OG Vault)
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

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-ink/70">
                <span>Progress to next Streak Saver</span>
                <span>{progressToNext}/7 days</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
                <div
                  className="h-full bg-brand transition-all duration-500"
                  style={{ width: `${Math.min(100, (progressToNext / 7) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-ink/60">
                  <div className="flex items-center gap-2">
                    <Shield className="size-4 text-blue-500" />
                    <span>Streak Savers Held</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenBazaar("survival")}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 hover:bg-blue-500/25 text-blue-500 dark:text-blue-400 px-2 py-0.5 text-[10px] font-black transition cursor-pointer active:scale-95"
                  >
                    <Plus className="size-3" /> Buy More
                  </button>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="font-display text-2xl font-black text-ink">
                    {shieldsHeld} <span className="text-xs text-ink/50">/ {maxShields} max</span>
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-ink/60">
                  <Sparkles className="size-4 text-amber-500" />
                  <span>Days Shield-Saved</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="font-display text-2xl font-black text-ink">
                    {savedDays} <span className="text-xs text-ink/50">rescued</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Classic Milestone Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-ink/60">
                  Milestone Rewards
                </span>
                <span className="text-xs text-ink/50 font-semibold">
                  Reach study targets to unlock gifts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            onClick={() => void handleClaimMilestone(m)}
                            disabled={claiming === m.days}
                            className="rounded-xl text-[11px] font-black bg-brand hover:bg-brand/90 text-white shadow-xs px-2.5 py-1 h-auto cursor-pointer"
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
        </section>
      )}

      {/* ─── INFO MODAL / DRAWER (Works in both modern and classic) ─── */}
      {showInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#18181b] border border-zinc-800 p-6 text-zinc-100 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-lg text-white flex items-center gap-2">
                🛡️ Streak Shield & Rulebook
              </h3>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="grid size-8 place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <ul className="space-y-3 text-xs font-semibold text-zinc-300 leading-relaxed list-disc pl-4">
              <li>
                <strong className="text-orange-400">Welcome Gift:</strong> Every new scholar gets <strong>+1 free Streak Saver</strong> and <strong>+25 Spark Orbs</strong> on initial setup!
              </li>
              <li>
                <strong className="text-blue-400">Automatic Protection:</strong> If you miss a day, an available shield in your vault is automatically consumed to protect your habit streak. Your counter never drops to 0!
              </li>
              <li>
                <strong className="text-amber-400">Emergency Recovery:</strong> If your streak broke due to 0 shields, you can rescue yesterday's streak within 24 hours using a Streak Saver or 50 Orbs.
              </li>
              <li>
                <strong className="text-purple-400">Milestone Rewards:</strong> Conquer 2, 3, 7, 14, 21, 30, 50, and 100 days to claim Orbs, permanent collector badges, Studyicon avatars, and elite merch!
              </li>
            </ul>

            <div className="pt-2 flex justify-end">
              <Button
                size="sm"
                onClick={() => setShowInfo(false)}
                className="rounded-xl font-bold text-xs bg-orange-500 hover:bg-orange-600 text-white px-4 cursor-pointer"
              >
                Got It
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── SHARED MODALS ─────────────────────────────────────────── */}
      {showCalendar && (
        <StreakCalendarModal
          isOpen={showCalendar}
          onClose={() => setShowCalendar(false)}
          studyDays={myStats.data?.studyDates ?? []}
          dailySecondsMap={myStats.data?.dailySecondsMap ?? {}}
          savedDates={savedDates}
          currentStreak={streak}
          bestStreak={bestStreak}
          shieldsHeld={shieldsHeld}
        />
      )}

      {/* Streak Saved Alert Modal (Automatic saver deployed alert) */}
      <StreakSavedNotificationModal
        isOpen={savedModalOpen}
        onClose={handleDismissSavedModal}
        onStudyNow={() => {
          handleDismissSavedModal();
          if (typeof window !== "undefined") {
            window.location.href = "/focus";
          }
        }}
        streak={streak}
        shieldsRemaining={shieldsHeld}
      />

      {internalBazaarOpen && user && (
        <SparkBazaarModal
          open={internalBazaarOpen}
          onOpenChange={setInternalBazaarOpen}
          userId={user.id}
          isPro={isPremium}
          initialTab={bazaarInitialTab}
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
            void qc.invalidateQueries({ queryKey: ["stats", user?.id] });
            void qc.invalidateQueries({ queryKey: ["spark_orbs", user?.id] });
          }}
        />
      )}
    </>
  );
}
