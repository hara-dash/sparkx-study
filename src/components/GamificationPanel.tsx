import { useState, useMemo } from "react";
import { useUser } from "@/lib/auth";
import {
  useUserLevel,
  useEvaluatedBadges,
  getLevelInfo,
  LEVEL_PROGRESSION,
  EvaluatedBadgeItem,
} from "@/lib/gamification";
import { Award, Lock, CheckCircle2, Share2, ArrowLeft, ChevronRight, Sparkles, Trophy, Flame, Clock, Moon } from "lucide-react";
import { shareCard } from "@/lib/share-card";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function GamificationPanel({
  name,
  sparks = 0,
  initialView = "overview",
}: {
  name: string;
  sparks?: number;
  initialView?: "overview" | "all_badges";
}) {
  const { user } = useUser();
  const levelQuery = useUserLevel(user?.id);
  const badgesQuery = useEvaluatedBadges(user?.id);
  const [viewMode, setViewMode] = useState<"overview" | "all_badges">(initialView);
  const [selectedBadge, setSelectedBadge] = useState<EvaluatedBadgeItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "unlocked" | "locked">("all");

  const currentSparks = Math.max(levelQuery.data?.sparks || 0, sparks);
  const levelInfo = getLevelInfo(currentSparks);
  const badges = badgesQuery.data?.all || [];
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const unlockedCount = badgesQuery.data?.unlockedCount || unlockedBadges.length;
  const totalCount = badgesQuery.data?.totalCount || badges.length;

  const totalOrbsWon = useMemo(() => {
    return unlockedBadges.reduce((sum, b) => sum + (b.orbReward || 0), 0);
  }, [unlockedBadges]);

  // Next badge in progress (highest progress among locked badges)
  const nextBadgeToUnlock = useMemo(() => {
    const locked = badges.filter((b) => !b.unlocked);
    if (locked.length === 0) return null;
    return [...locked].sort((a, b) => (b.progressPercent || 0) - (a.progressPercent || 0))[0];
  }, [badges]);

  // Filtered badges for the dedicated all-badges catalog view
  const filteredBadges = useMemo(() => {
    return badges.filter((b) => {
      if (categoryFilter !== "all" && b.category !== categoryFilter) return false;
      if (statusFilter === "unlocked" && !b.unlocked) return false;
      if (statusFilter === "locked" && b.unlocked) return false;
      return true;
    });
  }, [badges, categoryFilter, statusFilter]);

  if (!user) return null;

  const activeInspectBadge = selectedBadge || (unlockedBadges[0] || badges[0]);

  // ═════════════════════════════════════════════════════════════════════════
  // VIEW MODE: ALL BADGES (DEDICATED FULL VIEW - MATCHES STREAK MILESTONES)
  // ═════════════════════════════════════════════════════════════════════════
  if (viewMode === "all_badges") {
    return (
      <div className="w-full max-w-3xl mx-auto space-y-5 animate-in fade-in duration-200">
        {/* Top Header Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-border/70">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewMode("overview")}
              aria-label="Back to Levels & Overview"
              className="grid size-9 place-items-center rounded-xl bg-muted hover:bg-muted/80 text-foreground transition cursor-pointer"
            >
              <ArrowLeft className="size-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-lg sm:text-xl font-black text-foreground">
                  Scholar Badges Catalog
                </h3>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand/15 text-brand">
                  {unlockedCount} / {totalCount}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Complete study feats and streaks to claim permanent badges and Spark Orbs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
              <span>+{totalOrbsWon} Orbs Won</span>
              <span>🔮</span>
            </span>
          </div>
        </div>

        {/* Filter Controls: Status Toggle & Category Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border/60">
            {[
              { id: "all", label: `All (${badges.length})` },
              { id: "unlocked", label: `Earned (${unlockedCount})` },
              { id: "locked", label: `Locked (${totalCount - unlockedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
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
                      Unlocked · +{b.orbReward} 🔮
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
                <span className="font-bold text-foreground">Requirement:</span>
                <span className="text-muted-foreground">
                  {activeInspectBadge.target} {activeInspectBadge.unit} ({activeInspectBadge.unlocked ? "Completed" : `${activeInspectBadge.max - activeInspectBadge.progress} ${activeInspectBadge.unit} remaining`})
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-purple-600 dark:text-purple-400">
                <span>Reward:</span>
                <span>+{activeInspectBadge.orbReward} Spark Orbs 🔮</span>
              </div>
            </div>
          </div>
        )}

        {/* Back Button Footer */}
        <div className="pt-2 text-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode("overview")}
            className="rounded-xl text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="size-3.5 mr-1.5" />
            <span>Back to Level & Overview</span>
          </Button>
        </div>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════
  // VIEW MODE: OVERVIEW (COMPACT & SLEEK - PREVENTS PAGE FROM GETTING TOO LONG)
  // ═════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ─── Level Progression Banner (7 Tiers Ladder) ─── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#11192e] via-[#0d1424] to-[#1a1226] p-5 sm:p-6 text-white shadow-xl ring-1 ring-brand/30">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 size-40 rounded-full bg-accent/20 blur-3xl" />

        {/* Level Banner Header */}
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

        {/* ─── 7-Stage Interactive Level Progression Ladder ─── */}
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

      {/* ─── Compact Badges & Feats Preview Card (Keeps Main Page Clean) ─── */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand">
              <Award className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-display text-base font-bold text-foreground">
                  Scholar Badges & Feats
                </h4>
                <span className="text-xs font-black px-2 py-0.5 rounded-full bg-brand/15 text-brand">
                  {unlockedCount} / {totalCount}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Earn permanent achievement badges and bonus Spark Orbs.
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-flex rounded-full bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 text-xs font-bold text-purple-600 dark:text-purple-400">
            +{totalOrbsWon} 🔮 Earned
          </span>
        </div>

        {/* Top Badges Highlights (Chips of unlocked badges) */}
        {unlockedBadges.length > 0 ? (
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Recent Badges Earned
            </span>
            <div className="flex flex-wrap gap-2">
              {unlockedBadges.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-2 rounded-xl bg-muted/60 border border-border/80 px-2.5 py-1.5 shadow-2xs"
                >
                  <span className="text-lg leading-none">{b.icon}</span>
                  <span className="text-xs font-bold text-foreground">{b.name}</span>
                  <CheckCircle2 className="size-3.5 text-emerald-500 stroke-[2.5]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-muted/30 p-3 text-center text-xs text-muted-foreground">
            Complete your first focused study session to unlock your first badge! 🌱
          </div>
        )}

        {/* Next Badge In Progress Teaser */}
        {nextBadgeToUnlock && (
          <div className="rounded-2xl bg-muted/40 border border-border/60 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl shrink-0">{nextBadgeToUnlock.icon}</span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">
                  Next: {nextBadgeToUnlock.name}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">
                  {nextBadgeToUnlock.progress} / {nextBadgeToUnlock.max} {nextBadgeToUnlock.unit} ({nextBadgeToUnlock.progressPercent}%)
                </p>
              </div>
            </div>
            <div className="w-24 shrink-0">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-300"
                  style={{ width: `${nextBadgeToUnlock.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* View All Badges Trigger Button */}
        <Button
          type="button"
          onClick={() => setViewMode("all_badges")}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-brand to-purple-600 hover:from-brand/90 hover:to-purple-600/90 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-98 cursor-pointer"
        >
          <Award className="size-4" />
          <span>View All Badges ({totalCount - unlockedCount} to unlock)</span>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
