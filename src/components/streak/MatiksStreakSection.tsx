import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Share2, Calendar, HelpCircle, Shield, AlertTriangle, Check, Gift, ChevronRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { shareCard } from "@/lib/share-card";
import { useStreakMilestones, StreakMilestoneReward } from "@/lib/streak-milestones";
import {
  BigHeroFlame,
  SeroCakeArtwork,
  WidgetsArtwork,
  ShieldArtwork,
  OrbsBundleArtwork,
  MerchTShirtArtwork,
} from "./StreakArtwork";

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
  isGiftClaimed: boolean;
  displayName?: string;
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
  isGiftClaimed,
  displayName,
}: MatiksStreakSectionProps) {
  const [activeTab, setActiveTab] = useState<"you" | "squad">("you");
  const milestones = useStreakMilestones();

  // Find next upcoming milestone
  const nextMilestone = milestones.find((m) => m.days > streak) || milestones[milestones.length - 1] || {
    days: 100,
    title: "Centurion Scholar",
    description: "Spark Celebration Cake. Get the option to eat cake 😳",
    orbs: 500,
    streakSavers: 1,
    badge: "Centurion",
    badgeIcon: "🏆",
    rewardType: "cake",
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
    // Logged today check
    const isCheckedToday = isToday && (status === "active_today" || status === "saved_yesterday");
    // Prior days in streak (if user has streak >= current offset)
    const offsetFromToday = currentDayIndex - i;
    const isCheckedPast = isPast && offsetFromToday < streak;

    return {
      name,
      isToday,
      isChecked: isCheckedToday || isCheckedPast,
      isFuture,
    };
  });

  const renderSpotlightArtwork = (m: StreakMilestoneReward) => {
    if (m.rewardType === "cake" || m.days >= 100) {
      return <SeroCakeArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "merch" || m.days === 50) {
      return <MerchTShirtArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "shield" || m.days === 3) {
      return <ShieldArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "widgets" || m.days === 2) {
      return <WidgetsArtwork className="size-20 shrink-0" />;
    }
    return <OrbsBundleArtwork className="size-20 shrink-0" />;
  };

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl bg-[#121214] text-zinc-100 p-5 sm:p-7 shadow-2xl border border-zinc-800/80 space-y-6">
      {/* ─── Top Bar (Streaks Title & Info Help) ─────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl sm:text-2xl font-black text-white tracking-tight">
            Streaks
          </h2>
          {shieldsHeld > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-bold text-blue-400">
              <Shield className="size-3" /> {shieldsHeld}/{maxShields} Shields Armed
            </span>
          )}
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

      {/* ─── Top Tabs (YOU | SQUAD) ──────────────────────────────────── */}
      <div className="flex items-center gap-8 border-b border-zinc-800/60 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("you")}
          className={`relative pb-2.5 text-xs sm:text-sm font-black uppercase tracking-wider transition cursor-pointer ${
            activeTab === "you" ? "text-orange-500" : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          YOU
          {activeTab === "you" && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>

        <Link
          to="/circles"
          className="relative pb-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-zinc-500 hover:text-zinc-300 transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>SQUAD</span>
          <span className="rounded-full bg-zinc-800 border border-zinc-700 px-1.5 py-0.2 text-[10px] font-bold text-zinc-400">
            CIRCLES
          </span>
        </Link>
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
      <div className="py-4">
        <BigHeroFlame streak={streak} />

        {/* Status Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
          {status === "active_today" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-black text-emerald-400">
              <Check className="size-3.5" /> Logged Today
            </span>
          )}
          {status === "at_risk" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-black text-amber-400 animate-pulse">
              <AlertTriangle className="size-3.5" /> Complete a focus session today
            </span>
          )}
          {status === "saved_yesterday" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 border border-blue-500/40 px-3 py-1 text-xs font-black text-blue-400">
              <Shield className="size-3.5" /> Shield Protected Yesterday!
            </span>
          )}
          {shieldsHeld > 0 && (
            <span className="sm:hidden inline-flex items-center gap-1 rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-bold text-blue-400">
              <Shield className="size-3" /> {shieldsHeld} Shields
            </span>
          )}
        </div>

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

      {/* ─── STREAK MILESTONES Spotlight Card ─────────────────────────── */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
            STREAK MILESTONES
          </span>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="text-xs font-black uppercase tracking-wider text-orange-500 hover:text-orange-400 flex items-center gap-1 transition cursor-pointer"
          >
            <span>VIEW ALL</span>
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
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-2">
                {nextMilestone.description}
              </p>
              <div className="flex items-center gap-2 pt-1 text-[11px] font-bold text-orange-400">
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
              {renderSpotlightArtwork(nextMilestone)}
            </div>
          </div>

          {/* Interactive Progress Bar */}
          <div className="relative pt-2">
            <div className="relative h-4 w-full rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center">
              {/* Orange fill bar */}
              <div
                className="h-full bg-gradient-to-r from-orange-600 to-orange-500 rounded-full transition-all duration-700 relative"
                style={{ width: `${Math.max(6, progressPercent)}%` }}
              />
            </div>

            {/* Position Badges on/near bar */}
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
    </div>
  );
}
