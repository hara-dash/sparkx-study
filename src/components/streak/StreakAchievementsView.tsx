import React, { useState } from "react";
import { ArrowLeft, Check, Sparkles, Shield, Gift, Lock, ExternalLink, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useStreakMilestones, StreakMilestoneReward } from "@/lib/streak-milestones";
import {
  SeroCakeArtwork,
  WidgetsArtwork,
  ShieldArtwork,
  OrbsBundleArtwork,
  MerchTShirtArtwork,
} from "./StreakArtwork";

interface StreakAchievementsViewProps {
  onBack: () => void;
  streak: number;
  shieldsHeld: number;
  onClaimMilestone: (m: StreakMilestoneReward) => Promise<void>;
  isMilestoneClaimed: (days: number) => boolean;
  claiming: number | null;
}

export function StreakAchievementsView({
  onBack,
  streak,
  shieldsHeld,
  onClaimMilestone,
  isMilestoneClaimed,
  claiming,
}: StreakAchievementsViewProps) {
  const [activeTab, setActiveTab] = useState<"rewards" | "badges">("rewards");
  const milestones = useStreakMilestones();

  const renderRewardArtwork = (m: StreakMilestoneReward) => {
    if (m.rewardType === "widgets" || m.days === 2) {
      return <WidgetsArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "shield" || m.days === 3) {
      return <ShieldArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "merch" || m.days === 50) {
      return <MerchTShirtArtwork className="size-20 shrink-0" />;
    }
    if (m.rewardType === "cake" || m.days >= 100) {
      return <SeroCakeArtwork className="size-20 shrink-0" />;
    }
    // Default to Pi/Orbs Bundle treasure sack for days 7, 14, 21, 30
    return <OrbsBundleArtwork className="size-20 shrink-0" />;
  };

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl bg-[#121214] text-zinc-100 p-4 sm:p-6 shadow-2xl border border-zinc-800/80 animate-in fade-in duration-200">
      {/* ─── Top Header Navigation ──────────────────────────────────── */}
      <div className="flex items-center gap-3 pb-4 border-b border-zinc-800/60">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Streaks"
          className="grid size-9 place-items-center rounded-xl bg-zinc-800/70 hover:bg-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="size-4" />
        </button>
        <h2 className="font-display text-lg sm:text-xl font-black text-white tracking-tight">
          Streak Achievements
        </h2>
      </div>

      {/* ─── Tabs (REWARDS | BADGES) ─────────────────────────────────── */}
      <div className="flex items-center gap-8 pt-3 pb-6 px-2 border-b border-zinc-800/40">
        <button
          type="button"
          onClick={() => setActiveTab("rewards")}
          className={`relative pb-2 text-xs sm:text-sm font-black uppercase tracking-wider transition ${
            activeTab === "rewards"
              ? "text-orange-500"
              : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          REWARDS
          {activeTab === "rewards" && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("badges")}
          className={`relative pb-2 text-xs sm:text-sm font-black uppercase tracking-wider transition ${
            activeTab === "badges"
              ? "text-orange-500"
              : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          BADGES
          {activeTab === "badges" && (
            <span className="absolute bottom-0 inset-x-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>
      </div>

      {/* ─── TAB CONTENT ────────────────────────────────────────────── */}
      {activeTab === "rewards" && (
        <div className="relative pt-6">
          <div className="space-y-6">
            {milestones.map((m, index) => {
              const unlocked = streak >= m.days;
              const claimed = isMilestoneClaimed(m.days);
              const isNextTarget = !unlocked && (index === 0 || streak >= milestones[index - 1].days);
              const showCurrentStreakMarker =
                index > 0 &&
                streak >= milestones[index - 1].days &&
                streak < m.days;

              return (
                <div key={m.days} className="relative">
                  {/* Current Streak Position Indicator on the line between milestones */}
                  {showCurrentStreakMarker && (
                    <div className="flex items-center gap-3 my-2 -ml-0.5 sm:ml-0.5">
                      <div className="flex items-center justify-center">
                        <div className="px-2 py-0.5 rounded-full bg-orange-500 text-white font-black text-[10px] sm:text-xs shadow-lg shadow-orange-500/30 flex items-center gap-1 border border-orange-400">
                          <span>🔥</span>
                          <span>{streak} Days</span>
                        </div>
                      </div>
                      <div className="h-px flex-1 bg-gradient-to-r from-orange-500/50 to-transparent" />
                    </div>
                  )}

                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Left Timeline Path & Node */}
                    <div className="flex flex-col items-center shrink-0 pt-1">
                      {/* Checkpoint Node */}
                      {unlocked ? (
                        <div className="grid size-6 sm:size-7 place-items-center rounded-full bg-orange-500 text-white shadow-md shadow-orange-500/20 ring-4 ring-[#121214]">
                          <Check className="size-3.5 sm:size-4 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="grid size-6 sm:size-7 place-items-center rounded-full bg-zinc-800 text-zinc-500 ring-4 ring-[#121214] border border-zinc-700">
                          <Lock className="size-3" />
                        </div>
                      )}

                      {/* Connecting vertical line to next item */}
                      {index < milestones.length - 1 && (
                        <div
                          className={`w-0.5 min-h-[100px] flex-1 my-1 ${
                            streak >= milestones[index + 1]?.days
                              ? "bg-orange-500"
                              : "border-l-2 border-dashed border-zinc-700/80"
                          }`}
                        />
                      )}
                    </div>

                    {/* Milestone Card */}
                    <div
                      className={`flex-1 rounded-2xl p-4 sm:p-5 transition-all ${
                        claimed
                          ? "bg-[#18181b] border border-zinc-800"
                          : unlocked
                          ? "bg-[#1b1917] border border-orange-500/60 shadow-lg shadow-orange-950/20"
                          : "bg-[#161618] border border-zinc-800/60 opacity-80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          {/* DAY Header */}
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-xl sm:text-2xl font-black text-zinc-100 uppercase tracking-tight">
                              DAY {m.days}
                            </h3>
                          </div>

                          {/* Status Badge */}
                          <div>
                            {claimed ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-amber-500">
                                Redeemed
                              </span>
                            ) : unlocked ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-orange-400 animate-pulse">
                                Ready to Claim!
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800/80 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-zinc-400">
                                {m.days - streak} days remaining
                              </span>
                            )}
                          </div>

                          {/* Reward Description */}
                          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-1">
                            {m.description}
                          </p>

                          {/* Rewards Pill Row */}
                          <div className="flex flex-wrap items-center gap-2 pt-2">
                            {m.orbs > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-400 bg-purple-950/40 border border-purple-800/40 px-2 py-0.5 rounded-md">
                                🔮 +{m.orbs} Orbs
                              </span>
                            )}
                            {m.streakSavers > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 bg-blue-950/40 border border-blue-800/40 px-2 py-0.5 rounded-md">
                                🛡️ +{m.streakSavers} Saver
                              </span>
                            )}
                            {m.avatarRewardName && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-md">
                                🎭 {m.avatarRewardName}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dedicated Artwork */}
                        <div className="shrink-0 flex items-center justify-center pl-2">
                          {renderRewardArtwork(m)}
                        </div>
                      </div>

                      {/* Card Action Area (Claim / Track) */}
                      {unlocked && !claimed && (
                        <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-end">
                          {m.rewardType === "merch" || m.days === 50 ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                void onClaimMilestone(m);
                                toast.success("Merch unlocked! Check your email or notifications for tracking details.");
                              }}
                              disabled={claiming === m.days}
                              className="w-full sm:w-auto rounded-xl font-black text-xs uppercase tracking-wider bg-transparent border-2 border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-white transition py-2 h-auto cursor-pointer"
                            >
                              {claiming === m.days ? "Processing..." : "TRACK YOUR REWARD"}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => void onClaimMilestone(m)}
                              disabled={claiming === m.days}
                              className="w-full sm:w-auto rounded-xl font-black text-xs uppercase tracking-wider bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-500/20 py-2 h-auto cursor-pointer"
                            >
                              {claiming === m.days ? "Claiming..." : "CLAIM GIFT 🎁"}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── BADGES TAB ─────────────────────────────────────────────── */}
      {activeTab === "badges" && (
        <div className="pt-6 space-y-4">
          <p className="text-xs font-semibold text-zinc-400">
            Earn permanent collector badges for building relentless consistency.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {milestones.map((m) => {
              const unlocked = streak >= m.days;

              return (
                <div
                  key={m.days}
                  className={`flex items-center gap-3.5 rounded-2xl p-4 border transition ${
                    unlocked
                      ? "bg-[#18181b] border-orange-500/40 text-white"
                      : "bg-[#141416] border-zinc-800 text-zinc-500"
                  }`}
                >
                  <div
                    className={`grid size-12 place-items-center rounded-2xl text-2xl shrink-0 ${
                      unlocked
                        ? "bg-orange-500/15 border border-orange-500/30 text-orange-400"
                        : "bg-zinc-800/60 border border-zinc-700/60 opacity-60"
                    }`}
                  >
                    {m.badgeIcon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="font-display font-black text-sm truncate text-zinc-100">
                      {m.badge}
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      {unlocked ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="size-3" /> Unlocked ({m.days}d)
                        </span>
                      ) : (
                        <span>Requires {m.days}-day streak ({m.days - streak}d left)</span>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
