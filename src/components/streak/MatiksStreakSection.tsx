import React, { useState } from "react";
import { Share2, Calendar, HelpCircle, Shield, AlertTriangle, Check, Gift, ChevronRight, Award, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { shareCard } from "@/lib/share-card";
import { useStreakMilestones, StreakMilestoneReward } from "@/lib/streak-milestones";
import { BigHeroFlame, MilestoneEmblemArtwork } from "./StreakArtwork";

interface MatiksStreakSectionProps {
  streak: number;
  bestStreak: number;
  shieldsHeld: number;
  maxShields?: number;
  status: "active_today" | "at_risk" | "saved_yesterday" | "broken";
  savedDates: string[];
  onOpenCalendar: () => void;
  onOpenInfo: () => void;
  onOpenRoadmap: () => void;
  onOpenGift: () => void;
  onOpenBazaar?: (tab?: string) => void;
  isGiftClaimed: boolean;
  displayName?: string;
  onClaimMilestone?: (m: StreakMilestoneReward) => Promise<void>;
  isMilestoneClaimed?: (days: number) => boolean;
  claiming?: number | null;
}

export function MatiksStreakSection({
  streak,
  bestStreak,
  shieldsHeld,
  maxShields = 3,
  status,
  savedDates,
  onOpenCalendar,
  onOpenInfo,
  onOpenRoadmap,
  onOpenGift,
  onOpenBazaar,
  isGiftClaimed,
  displayName,
  onClaimMilestone,
  isMilestoneClaimed,
  claiming,
}: MatiksStreakSectionProps) {
  const milestones = useStreakMilestones();
  const [milestoneTab, setMilestoneTab] = useState<"badges" | "rewards">("badges");

  // Find next upcoming milestone from user's Study Spark milestones
  const nextMilestone = milestones.find((m) => m.days > streak) || milestones[milestones.length - 1] || {
    days: 7,
    title: "Weekly Titan",
    badge: "🛡️ Weekly Shield Titan",
    badgeIcon: "🛡️",
    orbs: 60,
    streakSavers: 1,
    description: "Full week conquered! +60 Orbs & your 1st Streak Saver safely deposited in your vault.",
  };

  // Find previous milestone to calculate segment progress
  const prevMilestoneDays = milestones
    .filter((m) => m.days <= streak)
    .reduce((max, m) => Math.max(max, m.days), 0);

  const segmentRange = Math.max(1, nextMilestone.days - prevMilestoneDays);
  const segmentProgress = Math.min(1, Math.max(0, (streak - prevMilestoneDays) / segmentRange));
  const progressPercent = Math.min(100, Math.round(segmentProgress * 100));

  // 7-day weekly progress strip (Monday to Sunday)
  const today = new Date();
  const currentDayIndex = (today.getDay() + 6) % 7; // 0 = Mon, 6 = Sun
  const dayNames = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

  // Determine checked status for the week
  const weekDays = dayNames.map((name, i) => {
    const isToday = i === currentDayIndex;
    const isPast = i < currentDayIndex;
    const isFuture = i > currentDayIndex;
    const isCheckedToday = isToday && (status === "active_today" || status === "saved_yesterday");
    const offsetFromToday = currentDayIndex - i;
    const isCheckedPast = isPast && offsetFromToday < streak;

    return {
      name,
      isToday,
      isChecked: isCheckedToday || isCheckedPast,
      isFuture,
    };
  });

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl bg-[#121214] text-zinc-100 p-5 sm:p-7 shadow-2xl border border-zinc-800/80 space-y-6">
      {/* ─── Top Bar (Streaks Title & Shields/Rules) ────────────────── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl sm:text-2xl font-black text-white tracking-tight">
            Streaks
          </h2>
          <div className="flex items-center gap-1.5">
            <span
              title={`${shieldsHeld} Streak Saver${shieldsHeld === 1 ? "" : "s"} armed in vault`}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                shieldsHeld > 0
                  ? "bg-blue-500/15 border border-blue-500/35 text-blue-400"
                  : "bg-zinc-800 border border-zinc-700 text-zinc-400"
              }`}
            >
              <Shield className="size-3 text-blue-400" />
              <span>{shieldsHeld}/{maxShields} Savers</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenBazaar?.("survival")}
              title="Get more Streak Savers in Bazaar"
              className="grid size-6 place-items-center rounded-full bg-blue-500 hover:bg-blue-600 text-white font-black text-xs shadow-sm shadow-blue-500/30 transition cursor-pointer active:scale-95"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isGiftClaimed && (
            <Button
              size="sm"
              onClick={onOpenGift}
              className="rounded-full text-xs font-black bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-sm px-3 py-1 h-8 cursor-pointer"
            >
              <Gift className="size-3.5 mr-1" />
              <span>Claim Gift</span>
            </Button>
          )}

          <button
            type="button"
            onClick={onOpenInfo}
            aria-label="How streaks work"
            className="grid size-9 place-items-center rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <HelpCircle className="size-4" />
          </button>
        </div>
      </div>

      {/* ─── Weekly Day Progress Strip ───────────────────────────────── */}
      <div className="rounded-2xl bg-[#18181b] border border-zinc-800/80 p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
          {weekDays.map((d, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2">
              <span
                className={`text-[10px] sm:text-xs font-black tracking-wider ${
                  d.isToday
                    ? "text-orange-500"
                    : d.isChecked
                    ? "text-zinc-300"
                    : "text-zinc-500"
                }`}
              >
                {d.name}
              </span>

              <div className="flex items-center justify-center">
                {d.isChecked ? (
                  <div className="grid size-7 sm:size-8 place-items-center rounded-full bg-orange-500 text-white shadow-md shadow-orange-500/25">
                    <Check className="size-4 stroke-[3]" />
                  </div>
                ) : d.isToday ? (
                  <div className="grid size-7 sm:size-8 place-items-center rounded-full border-2 border-orange-500/80 bg-orange-500/10 text-orange-400 animate-pulse">
                    <span className="size-2 rounded-full bg-orange-500" />
                  </div>
                ) : (
                  <div className="size-6 sm:size-7 rounded-full bg-zinc-800/70 border border-zinc-700/40" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Center Hero (Big Flame + Huge Streak Number) ────────────── */}
      <div className="py-2">
        <BigHeroFlame streak={streak} isFrost={status === "saved_yesterday"} />

        {/* Status Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {status === "active_today" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-black text-emerald-400">
              <Check className="size-3.5" /> Logged Today • Red Flame Lit 🔥
            </span>
          )}
          {status === "at_risk" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-black text-amber-400 animate-pulse">
              <AlertTriangle className="size-3.5" /> Complete a focus session today
            </span>
          )}
          {status === "saved_yesterday" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 border border-sky-500/40 px-3 py-1 text-xs font-black text-sky-400">
              <Shield className="size-3.5" /> Shield Protected Yesterday • Frost Flame ❄️
            </span>
          )}
        </div>

        {/* Frost Saver Notice Banner */}
        {status === "saved_yesterday" && (
          <div className="mx-auto mt-3 max-w-md rounded-2xl border border-sky-500/40 bg-sky-950/40 p-3.5 text-center space-y-1">
            <p className="font-display text-xs font-black text-sky-200 uppercase tracking-wider flex items-center justify-center gap-1.5">
              <span>❄️</span> Frost Shield Active — Streak Saved Yesterday!
            </p>
            <p className="text-[11px] text-sky-300/80 font-medium">
              Your flame is burning blue. Study today to complete your streak check-in and reignite the blazing Red Flame 🔥!
            </p>
          </div>
        )}

        {/* Action Buttons: Share & Calendar */}
        <div className="flex items-center justify-center gap-3 pt-5">
          <Button
            size="sm"
            onClick={() =>
              void shareCard({
                title: "My Study Spark Streak",
                big: `${streak} Days`,
                lines: [
                  `Current Streak: ${streak} Days Consistent 🔥`,
                  `Vault: ${shieldsHeld} Shields Armed 🛡️`,
                  "Consistency is the foundation of mastery",
                ],
              }).catch(() => toast.error("Could not share streak"))
            }
            className="rounded-2xl font-black text-xs px-5 py-2 h-9 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-100 border border-zinc-700/80 shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="size-3.5" />
            <span>Share</span>
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={onOpenCalendar}
            className="rounded-2xl font-bold text-xs px-4 py-2 h-9 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80 flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="size-3.5 text-orange-500" />
            <span>Calendar</span>
          </Button>
        </div>
      </div>

      {/* ─── NEXT MILESTONE SPOTLIGHT CARD ───────────────────────────── */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
            NEXT STREAK MILESTONE
          </span>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="text-xs font-black uppercase tracking-wider text-orange-500 hover:text-orange-400 flex items-center gap-1 transition cursor-pointer"
          >
            <span>FULL ROADMAP</span>
            <ChevronRight className="size-3.5" />
          </button>
        </div>

        {/* Next Milestone Card */}
        <div
          onClick={onOpenRoadmap}
          className="group relative rounded-2xl bg-[#18181b] hover:bg-[#1f1f23] border border-zinc-800 hover:border-orange-500/50 p-4 sm:p-5 transition cursor-pointer shadow-lg space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h3 className="font-display text-2xl sm:text-3xl font-black text-zinc-100 uppercase tracking-tight">
                DAY {nextMilestone.days}
              </h3>
              <p className="font-semibold text-xs text-orange-400">
                {nextMilestone.title}
              </p>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-2">
                {nextMilestone.description}
              </p>
              <div className="flex items-center gap-2 pt-1 text-[11px] font-bold text-zinc-400">
                <span>{nextMilestone.days - streak} days remaining</span>
                <span>•</span>
                <span className="text-purple-400">+{nextMilestone.orbs} Orbs</span>
                {nextMilestone.streakSavers > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-blue-400">+{nextMilestone.streakSavers} Saver</span>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 group-hover:scale-105 transition-transform">
              <MilestoneEmblemArtwork days={nextMilestone.days} badgeIcon={nextMilestone.badgeIcon} />
            </div>
          </div>

          {/* Interactive Progress Bar */}
          <div className="relative pt-2">
            <div className="relative h-4 w-full rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center">
              <div
                className="h-full bg-gradient-to-r from-orange-600 to-orange-500 rounded-full transition-all duration-700"
                style={{ width: `${Math.max(6, progressPercent)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-black pt-1.5 px-0.5">
              <span className="text-orange-500 font-bold">
                {streak} Days Active
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <span>Day {nextMilestone.days}</span>
                <span>🎁</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── STREAK MILESTONE BADGES & REWARDS SECTION ───────────────── */}
      <div className="space-y-4 pt-3 border-t border-zinc-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1">
          <div>
            <h3 className="font-display text-base sm:text-lg font-black text-white flex items-center gap-2">
              <Award className="size-4 text-orange-500" />
              <span>Streak Milestone Badges</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30">
                {milestones.filter((m) => streak >= m.days).length}/{milestones.length} Unlocked
              </span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Reach consistent streak milestones to earn permanent collector badges and bonus Orbs.
            </p>
          </div>

          {/* Tab Selector: Badges vs Rewards */}
          <div className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setMilestoneTab("badges")}
              className={`rounded-lg px-3 py-1 text-xs font-black transition cursor-pointer ${
                milestoneTab === "badges"
                  ? "bg-orange-500 text-white shadow-xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              🏅 Badges
            </button>
            <button
              type="button"
              onClick={() => setMilestoneTab("rewards")}
              className={`rounded-lg px-3 py-1 text-xs font-black transition cursor-pointer ${
                milestoneTab === "rewards"
                  ? "bg-orange-500 text-white shadow-xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              🎁 Rewards
            </button>
          </div>
        </div>

        {/* ─── VIEW 1: MILESTONE BADGES GRID ─── */}
        {milestoneTab === "badges" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-in fade-in duration-150">
            {milestones.map((m) => {
              const unlocked = streak >= m.days;

              return (
                <div
                  key={m.days}
                  className={`group relative rounded-2xl p-3.5 border transition-all ${
                    unlocked
                      ? "bg-[#18181b] border-orange-500/40 text-white shadow-sm hover:border-orange-500/80"
                      : "bg-[#141416] border-zinc-800 text-zinc-500 opacity-80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`grid size-12 place-items-center rounded-2xl text-2xl shrink-0 ${
                        unlocked
                          ? "bg-orange-500/15 border border-orange-500/35 text-orange-400 shadow-sm"
                          : "bg-zinc-800/60 border border-zinc-700/60 opacity-60"
                      }`}
                    >
                      {m.badgeIcon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[9px] font-black uppercase text-zinc-300">
                          Day {m.days}
                        </span>
                        {unlocked ? (
                          <span className="text-[10px] font-black text-emerald-400 flex items-center gap-0.5">
                            <Check className="size-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-zinc-400">
                            {m.days - streak}d left
                          </span>
                        )}
                      </div>
                      <h4 className="font-display font-black text-xs sm:text-sm truncate text-zinc-100 mt-0.5">
                        {m.badge}
                      </h4>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {m.title}
                      </p>
                    </div>

                    {unlocked && (
                      <button
                        type="button"
                        onClick={() =>
                          void shareCard({
                            title: `Study Spark Milestone Badge: ${m.badge}`,
                            big: `${m.badgeIcon} ${m.days} Days Streak!`,
                            lines: [
                              m.title,
                              `Earned by ${displayName || "Scholar"} on Study Spark`,
                              "Relentless daily discipline",
                            ],
                          }).catch(() => toast.error("Could not share badge"))
                        }
                        title="Share Milestone Badge"
                        className="grid size-8 place-items-center rounded-xl bg-zinc-800/80 hover:bg-orange-500 hover:text-white text-zinc-400 transition cursor-pointer shrink-0"
                      >
                        <Share2 className="size-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Progress Bar for Locked Milestone */}
                  {!unlocked && (
                    <div className="mt-2.5 pt-2 border-t border-zinc-800/60 space-y-1">
                      <div className="flex justify-between text-[9px] font-bold text-zinc-500">
                        <span>{streak} / {m.days} days</span>
                        <span>{Math.min(100, Math.round((streak / m.days) * 100))}%</span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-orange-500/70 rounded-full"
                          style={{ width: `${Math.min(100, (streak / m.days) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ─── VIEW 2: MILESTONE REWARDS TRACK ─── */}
        {milestoneTab === "rewards" && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {milestones.map((m) => {
              const unlocked = streak >= m.days;
              const claimed = isMilestoneClaimed ? isMilestoneClaimed(m.days) : false;

              return (
                <div
                  key={m.days}
                  className={`rounded-2xl p-4 border transition-all ${
                    claimed
                      ? "bg-[#18181b] border-zinc-800/80"
                      : unlocked
                      ? "bg-[#1d1916] border-orange-500/60 shadow-md shadow-orange-950/20"
                      : "bg-[#141416] border-zinc-800/60 opacity-80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-orange-400">
                          DAY {m.days}
                        </span>
                        {claimed ? (
                          <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-md">
                            Redeemed ✓
                          </span>
                        ) : unlocked ? (
                          <span className="text-[10px] font-black text-orange-400 bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 rounded-md animate-pulse">
                            Ready to Claim!
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-zinc-400">
                            {m.days - streak} days remaining
                          </span>
                        )}
                      </div>

                      <h4 className="font-display text-sm font-bold text-zinc-100 pt-0.5">
                        {m.title}
                      </h4>
                      <p className="text-xs text-zinc-300 line-clamp-2">
                        {m.description}
                      </p>

                      {/* Reward pills */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                        {m.orbs > 0 && (
                          <span className="text-[10px] font-bold text-purple-300 bg-purple-950/40 border border-purple-800/40 px-2 py-0.5 rounded-md">
                            🔮 +{m.orbs} Orbs
                          </span>
                        )}
                        {m.streakSavers > 0 && (
                          <span className="text-[10px] font-bold text-blue-300 bg-blue-950/40 border border-blue-800/40 px-2 py-0.5 rounded-md">
                            🛡️ +{m.streakSavers} Saver
                          </span>
                        )}
                        {m.avatarRewardName && (
                          <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-md">
                            🎭 {m.avatarRewardName}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center justify-center pl-2">
                      <MilestoneEmblemArtwork days={m.days} badgeIcon={m.badgeIcon} />
                    </div>
                  </div>

                  {/* Claim Button */}
                  {unlocked && !claimed && onClaimMilestone && (
                    <div className="mt-3 pt-3 border-t border-zinc-800/80 flex items-center justify-end">
                      <Button
                        size="sm"
                        onClick={() => void onClaimMilestone(m)}
                        disabled={claiming === m.days}
                        className="rounded-xl font-black text-xs bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 h-auto cursor-pointer shadow-sm shadow-orange-500/25"
                      >
                        {claiming === m.days ? "Claiming..." : "CLAIM GIFT 🎁"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
