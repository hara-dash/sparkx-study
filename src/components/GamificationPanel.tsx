import { useState } from "react";
import { useUser } from "@/lib/auth";
import {
  useUserLevel,
  useEvaluatedBadges,
  getLevelInfo,
  LEVEL_PROGRESSION,
  EvaluatedBadgeItem,
} from "@/lib/gamification";
import { Achievement, useSharedAchievements } from "@/components/Achievement";
import { Sparkles, Award, Lock, CheckCircle2, Share2, Flame, Clock, Moon, Trophy } from "lucide-react";
import { shareCard } from "@/lib/share-card";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function GamificationPanel({
  name,
  periodSparks = 0,
}: {
  name: string;
  periodSparks?: number;
}) {
  const { user } = useUser();
  const levelQuery = useUserLevel(user?.id);
  const badgesQuery = useEvaluatedBadges(user?.id);
  const shared = useSharedAchievements();
  const [selectedBadge, setSelectedBadge] = useState<EvaluatedBadgeItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  if (!user) return null;

  const currentSparks = Math.max(levelQuery.data?.sparks || 0, periodSparks);
  const levelInfo = getLevelInfo(currentSparks);
  const badges = badgesQuery.data?.all || [];
  const unlockedCount = badgesQuery.data?.unlockedCount || 0;
  const totalCount = badgesQuery.data?.totalCount || badges.length;

  const filteredBadges = categoryFilter === "all"
    ? badges
    : badges.filter((b) => b.category === categoryFilter);

  const activeInspectBadge = selectedBadge || (badges.find((b) => b.unlocked) || badges[0]);
  const streakMilestoneBadges = badges.filter((b) => b.category === "streak");

  return (
    <div className="space-y-6">
      {/* ─── Level Progression Component (Shifted from Sparks Section) ─── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#11192e] via-[#0d1424] to-[#1a1226] p-5 sm:p-6 text-white shadow-xl ring-1 ring-brand/30">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 size-40 rounded-full bg-accent/20 blur-3xl" />

        {/* Level Banner */}
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-brand/25 border border-brand/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-brand-foreground">
                Rank {levelInfo.level} of {LEVEL_PROGRESSION.length}
              </span>
              <span className="text-xs text-cream/60 font-bold tabular-nums">
                {currentSparks.toLocaleString()} Sparks ✦
              </span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-white mt-1">
              {levelInfo.current.name}
            </h3>
            <p className="text-xs text-cream/70 font-medium mt-0.5">
              {levelInfo.next
                ? `${levelInfo.next.min - currentSparks} sparks needed to unlock ${levelInfo.next.name}`
                : "Maximum Celestial Mastery Reached! 🌌"}
            </p>
          </div>

          <div className="relative flex items-center justify-center shrink-0">
            <div className="size-16 sm:size-20 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg text-4xl sm:text-5xl">
              {levelInfo.current.icon}
            </div>
          </div>
        </div>

        {/* Level Progress Bar */}
        <div className="relative mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] font-bold text-cream/80">
            <span>{levelInfo.current.name}</span>
            <span>{Math.round(levelInfo.progress)}%</span>
            <span>{levelInfo.next ? levelInfo.next.name : "Celestial"}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand via-accent to-amber-400 transition-all duration-700 shadow-sm"
              style={{ width: `${levelInfo.progress}%` }}
            />
          </div>
        </div>

        {/* ─── 7-Stage Interactive Level Progression Ladder ("Sprout, Seedling, Tree") ─── */}
        <div className="relative mt-5 pt-4 border-t border-white/10">
          <p className="text-[11px] font-bold uppercase tracking-wider text-cream/60 mb-2">
            Progression Ladder (7 Tiers)
          </p>
          <div className="flex sm:grid sm:grid-cols-7 gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {LEVEL_PROGRESSION.map((lvlTier, idx) => {
              const isCurrent = levelInfo.level === idx + 1;
              const isUnlocked = currentSparks >= lvlTier.min;

              return (
                <div
                  key={lvlTier.name}
                  title={`${lvlTier.name} · ${lvlTier.min} sparks`}
                  className={`min-w-[68px] sm:min-w-0 flex-1 shrink-0 rounded-2xl p-2 text-center transition-all ${
                    isCurrent
                      ? "bg-brand/30 ring-2 ring-brand text-white shadow-md scale-105"
                      : isUnlocked
                      ? "bg-white/10 text-white hover:bg-white/15"
                      : "bg-white/5 opacity-40"
                  }`}
                >
                  <p className="text-xl sm:text-2xl leading-none select-none">{lvlTier.icon}</p>
                  <p className="mt-1 text-[10px] font-black leading-tight truncate">
                    {lvlTier.name}
                  </p>
                  <p className="text-[9px] font-semibold text-cream/70 tabular-nums">
                    {lvlTier.min}✨
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── Streak Milestone Style Badges Showcase ─── */}
      <div className="rounded-3xl bg-card border border-border/80 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
          <div>
            <h4 className="font-display text-base sm:text-lg font-black text-foreground flex items-center gap-2">
              <Flame className="size-4 text-orange-500" />
              <span>Streak Milestone Badges</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30">
                {streakMilestoneBadges.filter((b) => b.unlocked).length} / {streakMilestoneBadges.length} Unlocked
              </span>
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Habit milestones earned by maintaining your daily study streak.
            </p>
          </div>
        </div>

        {/* 8 Milestone Badges Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {streakMilestoneBadges.map((b) => {
            const isSelected = activeInspectBadge?.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBadge(b)}
                className={`relative rounded-2xl border p-3 text-left transition flex flex-col justify-between space-y-2 cursor-pointer active:scale-95 ${
                  b.unlocked
                    ? isSelected
                      ? "bg-orange-500/15 border-orange-500 ring-2 ring-orange-500/40 shadow-sm"
                      : "bg-card border-orange-500/30 hover:border-orange-500/60 shadow-xs"
                    : isSelected
                    ? "bg-muted/40 border-border ring-2 ring-border/80 opacity-80"
                    : "bg-muted/20 border-border/60 opacity-65 hover:opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-1 w-full">
                  <span className="text-2xl select-none">{b.icon}</span>
                  {b.unlocked ? (
                    <span className="grid size-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-muted-foreground">
                      {b.target}d
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full">
                  <h5 className="font-display text-xs font-bold text-foreground leading-tight truncate">
                    {b.name}
                  </h5>
                  <p className="text-[10px] text-muted-foreground line-clamp-1">
                    {b.description}
                  </p>
                </div>

                <div className="w-full pt-1 border-t border-border/40">
                  {b.unlocked ? (
                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                      Unlocked ✓
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-bold text-muted-foreground">
                        <span>{b.progress}/{b.max}d</span>
                        <span>{b.progressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-orange-500 rounded-full transition-all duration-300"
                          style={{ width: `${b.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Overhauled Badges Showcase Section ─── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h4 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
              <Award className="size-5 text-brand" />
              <span>Scholar Badges & Feats</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-brand/15 text-brand">
                {unlockedCount} / {totalCount}
              </span>
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Complete study feats and streaks to earn permanent badges and virtual Spark Orbs.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1">
            {[
              { id: "all", label: "All" },
              { id: "streak", label: "🔥 Streak" },
              { id: "focus", label: "⏱️ Focus" },
              { id: "habit", label: "🌙 Habits" },
              { id: "milestone", label: "🏆 Feats" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition active:scale-95 cursor-pointer ${
                  categoryFilter === cat.id
                    ? "bg-brand text-white shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {filteredBadges.map((b) => {
            const isSelected = activeInspectBadge?.id === b.id;

            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBadge(b)}
                className={`relative rounded-2xl border p-3 text-left transition flex flex-col justify-between space-y-2 cursor-pointer active:scale-95 ${
                  b.unlocked
                    ? isSelected
                      ? "bg-brand/15 border-brand ring-2 ring-brand/40 shadow-sm"
                      : "bg-card border-border hover:border-brand/50 shadow-xs"
                    : isSelected
                    ? "bg-muted/40 border-border ring-2 ring-border/80 opacity-80"
                    : "bg-muted/20 border-border/60 opacity-65 hover:opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-1 w-full">
                  <span className="text-2xl select-none">{b.icon}</span>
                  {b.unlocked ? (
                    <span className="grid size-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : (
                    <span className="grid size-5 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Lock className="size-3" />
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full">
                  <h5 className="font-display text-xs font-bold text-foreground leading-tight truncate">
                    {b.name}
                  </h5>
                  <p className="text-[10px] text-muted-foreground line-clamp-1">
                    {b.description}
                  </p>
                </div>

                {/* Progress bar or Unlocked Tag */}
                <div className="w-full pt-1 border-t border-border/40">
                  {b.unlocked ? (
                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                      Unlocked ✓
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-bold text-muted-foreground">
                        <span>{b.progress}/{b.max} {b.unit}</span>
                        <span>{b.progressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-brand rounded-full transition-all duration-300"
                          style={{ width: `${b.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Badge Inspector / Detail Card */}
        {activeInspectBadge && (
          <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`size-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-sm ${
                  activeInspectBadge.unlocked
                    ? "bg-brand/15 border border-brand/30"
                    : "bg-muted/50 border border-border"
                }`}>
                  {activeInspectBadge.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h5 className="font-display text-base font-bold text-foreground">
                      {activeInspectBadge.name}
                    </h5>
                    {activeInspectBadge.unlocked ? (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        Achieved
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                        In Progress
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {activeInspectBadge.description}
                  </p>
                </div>
              </div>

              {activeInspectBadge.unlocked && (
                <Button
                  size="sm"
                  onClick={() => {
                    void shareCard({
                      title: "Study Spark Achievement",
                      big: `${activeInspectBadge.icon} ${activeInspectBadge.name}`,
                      lines: [
                        activeInspectBadge.description,
                        `Earned by ${name} on Study Spark`,
                        "Consistent habits breed extraordinary results",
                      ],
                    }).catch(() => toast.error("Could not share badge"));
                  }}
                  className="rounded-xl font-bold text-xs bg-brand hover:bg-brand/90 text-white shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="size-3.5" />
                  <span>Share</span>
                </Button>
              )}
            </div>

            {/* Task Requirement & Reward Info */}
            <div className="rounded-2xl bg-muted/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground">Task Requirement:</span>
                <span className="text-muted-foreground">
                  {activeInspectBadge.target} {activeInspectBadge.unit} ({activeInspectBadge.unlocked ? "Completed" : `${activeInspectBadge.max - activeInspectBadge.progress} ${activeInspectBadge.unit} remaining`})
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-amber-500">
                <span>Prestige Level:</span>
                <span>Honorary Trophy 🏆</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
