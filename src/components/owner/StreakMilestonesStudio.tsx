import React, { useState, useEffect } from "react";
import {
  Flame,
  Shield,
  Sparkles,
  Award,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  CheckCircle2,
  Gift,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useConfigKey, useStreakUiVersion } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";
import {
  DEFAULT_STREAK_MILESTONES,
  StreakMilestoneReward,
} from "@/lib/streak-milestones";

export function StreakMilestonesStudio() {
  const uiVersion = useStreakUiVersion();
  const savedMilestones = useConfigKey<StreakMilestoneReward[]>(
    "streak_milestones",
    DEFAULT_STREAK_MILESTONES
  );
  const save = useSaveConfig();

  const [milestones, setMilestones] = useState<StreakMilestoneReward[]>(
    Array.isArray(savedMilestones) && savedMilestones.length > 0
      ? savedMilestones
      : DEFAULT_STREAK_MILESTONES
  );

  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (Array.isArray(savedMilestones) && savedMilestones.length > 0) {
      setMilestones(savedMilestones);
      setIsDirty(false);
    }
  }, [savedMilestones]);

  const handleUpdate = (
    index: number,
    field: keyof StreakMilestoneReward,
    value: string | number
  ) => {
    setIsDirty(true);
    const updated = [...milestones];
    const item = { ...updated[index]! };
    if (field === "days" || field === "orbs" || field === "streakSavers") {
      item[field] = Math.max(0, Number(value) || 0);
    } else {
      (item as any)[field] = value;
    }
    updated[index] = item;
    setMilestones(updated);
  };

  const handleAdd = () => {
    setIsDirty(true);
    const maxDay = milestones.reduce((acc, m) => Math.max(acc, m.days), 0);
    const newDay = maxDay > 0 ? maxDay + 7 : 7;
    const newMilestone: StreakMilestoneReward = {
      days: newDay,
      title: `${newDay}-Day Master`,
      badge: `🌟 ${newDay}-Day Master`,
      badgeIcon: "🌟",
      orbs: 100,
      streakSavers: newDay === 7 ? 1 : 0,
      description: `Incredible dedication! Reach ${newDay} continuous study days to claim this reward!`,
    };
    setMilestones([...milestones, newMilestone].sort((a, b) => a.days - b.days));
  };

  const handleDelete = (index: number) => {
    setIsDirty(true);
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleResetDefaults = () => {
    setIsDirty(true);
    setMilestones(DEFAULT_STREAK_MILESTONES);
    toast.info("Reset to standard streak milestones (1 saver at 7 days). Tap Save to apply.");
  };

  const handleSave = async () => {
    try {
      const sorted = [...milestones].sort((a, b) => a.days - b.days);
      await save.mutateAsync({
        key: "streak_milestones",
        value: sorted,
      });
      setIsDirty(false);
      toast.success("Streak Milestone prizes successfully saved and live across the app!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save streak milestones");
    }
  };

  const handleSwitchUiVersion = async (version: "modern" | "classic") => {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("sparkx_streak_ui_version", version);
      }
      await save.mutateAsync({
        key: "streak_ui_version",
        value: version,
      });
      toast.success(`Switched to ${version === "modern" ? "Matiks Dynamic Streak (Beta)" : "Classic OG Vault"}!`);
    } catch {
      toast.error("Failed to update streak UI mode");
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── UI Version Switcher & Revert Option ─── */}
      <div className="rounded-3xl border-2 border-orange-500/40 bg-card p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-orange-500/15 text-orange-500 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="size-3.5" /> App Experience Switch
              </span>
              <span className="rounded-full bg-zinc-800 text-zinc-300 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                Active: {uiVersion === "modern" ? "Matiks Dynamic (Beta)" : "Classic OG Vault"}
              </span>
            </div>
            <h3 className="font-display text-lg font-black text-foreground">
              Streak Page Style: Matiks Dynamic vs Classic OG Vault
            </h3>
            <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
              Choose the visual presentation of the Streaks section for all students. Switch to the modern Matiks-style dynamic streak hero with weekly day pills, spotlight card, and vertical quest roadmap, or revert instantly back to the classic OG vault anytime!
            </p>
          </div>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => void handleSwitchUiVersion("modern")}
            className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 cursor-pointer ${
              uiVersion === "modern"
                ? "bg-orange-500/10 border-orange-500 ring-2 ring-orange-500/30"
                : "bg-muted/20 border-border/80 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-black text-sm text-foreground flex items-center gap-2">
                <span>🔥</span> Matiks Dynamic Streak (Beta)
              </span>
              {uiVersion === "modern" && (
                <span className="rounded-full bg-orange-500 text-white text-[10px] font-black px-2 py-0.5">
                  Selected
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Large animated flame hero with overlapping streak number, 7-day progress pill strip, next milestone spotlight card with progress bar, and dedicated vertical quest roadmap with rewards & badges tabs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => void handleSwitchUiVersion("classic")}
            className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 cursor-pointer ${
              uiVersion === "classic"
                ? "bg-brand/10 border-brand ring-2 ring-brand/30"
                : "bg-muted/20 border-border/80 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-black text-sm text-foreground flex items-center gap-2">
                <span>🛡️</span> Classic OG Vault
              </span>
              {uiVersion === "classic" && (
                <span className="rounded-full bg-brand text-white text-[10px] font-black px-2 py-0.5">
                  Selected
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Original Study Spark streak vault with shield counter, status badge, progress-to-saver track, and grid of milestone cards at the bottom.
            </p>
          </button>
        </div>
      </div>

      {/* Hero Header */}
      <div className="rounded-3xl border-2 border-brand/30 bg-card p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-brand flex items-center gap-1.5">
              <Shield className="size-3.5" /> Streak Rewards Studio
            </span>
            {isDirty && (
              <span className="rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 text-[11px] font-black border border-amber-500/30 animate-pulse">
                Unsaved Edits
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl font-black text-foreground">
            Streak Milestone Prize & Saver Editor
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Control the exact prizes, Spark Orbs, badges, and Streak Savers students earn at each consecutive study milestone.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="rounded-2xl text-xs font-bold border-border/70"
          >
            <RotateCcw className="size-3.5 mr-1" /> Defaults
          </Button>
          <Button
            size="sm"
            onClick={handleAdd}
            className="rounded-2xl bg-card border border-brand/50 text-brand font-bold text-xs hover:bg-brand/10"
          >
            <Plus className="size-3.5 mr-1" /> Add Milestone
          </Button>
          <Button
            size="sm"
            disabled={save.isPending || !isDirty}
            onClick={handleSave}
            className="rounded-2xl bg-brand text-white font-extrabold text-xs shadow-md hover:bg-brand/90"
          >
            <Save className="size-3.5 mr-1.5" />
            {save.isPending ? "Saving…" : "Save Live Rewards"}
          </Button>
        </div>
      </div>

      {/* Policy Card Banner */}
      <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 flex items-start gap-3 text-xs leading-relaxed">
        <Shield className="size-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-foreground">Active Streak Saver Policy: </span>
          <span className="text-muted-foreground">
            Students receive <strong>exactly 1 Streak Saver upon reaching the 7-Day Streak milestone</strong>. 
            Free savers are restricted to protect vault rarity. You can customize the day targets, orbs, and bonus avatars below.
          </span>
        </div>
      </div>

      {/* Milestones Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-black text-foreground flex items-center gap-2">
            <Award className="size-4 text-brand" /> Configured Streak Milestones ({milestones.length})
          </h3>
          <span className="text-xs text-muted-foreground">Sorted chronologically by study day</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {milestones.map((m, idx) => (
            <div
              key={idx}
              className="rounded-3xl border-2 border-border/80 bg-card p-5 space-y-4 shadow-sm hover:border-brand/40 transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Header: Days + Delete */}
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-ink/10 dark:bg-white/10 px-2.5 py-1 font-mono text-xs font-black">
                      Day {m.days}
                    </span>
                    <span className="text-xl">{m.badgeIcon}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    className="p-1.5 text-muted-foreground hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition cursor-pointer"
                    title="Delete milestone"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                {/* Day Input & Title */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                      Day
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={m.days}
                      onChange={(e) => handleUpdate(idx, "days", e.target.value)}
                      className="w-full font-mono font-bold text-xs rounded-xl border border-border bg-background px-2.5 py-1.5 outline-none focus:border-brand text-foreground"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => handleUpdate(idx, "title", e.target.value)}
                      className="w-full font-bold text-xs rounded-xl border border-border bg-background px-2.5 py-1.5 outline-none focus:border-brand text-foreground"
                    />
                  </div>
                </div>

                {/* Badge Icon & Badge Name */}
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                      Icon
                    </label>
                    <input
                      type="text"
                      value={m.badgeIcon}
                      onChange={(e) => handleUpdate(idx, "badgeIcon", e.target.value)}
                      className="w-full text-center text-sm rounded-xl border border-border bg-background px-2 py-1.5 outline-none focus:border-brand"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={m.badge}
                      onChange={(e) => handleUpdate(idx, "badge", e.target.value)}
                      className="w-full text-xs font-semibold rounded-xl border border-border bg-background px-2.5 py-1.5 outline-none focus:border-brand text-foreground"
                    />
                  </div>
                </div>

                {/* Orbs & Streak Savers Prizes */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase flex items-center gap-1">
                      <span>🔮</span> Spark Orbs
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={m.orbs}
                      onChange={(e) => handleUpdate(idx, "orbs", e.target.value)}
                      className="w-full font-mono font-black text-sm rounded-lg border border-purple-500/30 bg-background px-2 py-1 outline-none focus:border-purple-500 text-foreground"
                    />
                  </div>

                  <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase flex items-center gap-1">
                      <Shield className="size-3" /> Streak Savers
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={m.streakSavers}
                      onChange={(e) => handleUpdate(idx, "streakSavers", e.target.value)}
                      className="w-full font-mono font-black text-sm rounded-lg border border-blue-500/30 bg-background px-2 py-1 outline-none focus:border-blue-500 text-foreground"
                    />
                  </div>
                </div>

                {/* Optional Avatar Reward */}
                <div className="space-y-1 pt-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <Gift className="size-3 text-brand" /> Bonus Avatar Unlock (Optional)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      placeholder="Avatar Name (e.g. Cyber Bot)"
                      value={m.avatarRewardName || ""}
                      onChange={(e) => handleUpdate(idx, "avatarRewardName", e.target.value)}
                      className="text-[11px] rounded-lg border border-border bg-background px-2 py-1 outline-none focus:border-brand text-foreground"
                    />
                    <input
                      type="text"
                      placeholder="Avatar ID (e.g. cyber_bot)"
                      value={m.avatarRewardId || ""}
                      onChange={(e) => handleUpdate(idx, "avatarRewardId", e.target.value)}
                      className="text-[11px] font-mono rounded-lg border border-border bg-background px-2 py-1 outline-none focus:border-brand text-foreground"
                    />
                  </div>
                </div>

                {/* Student Description Message */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block">
                    Student Description / Toast
                  </label>
                  <textarea
                    rows={2}
                    value={m.description}
                    onChange={(e) => handleUpdate(idx, "description", e.target.value)}
                    className="w-full text-xs rounded-xl border border-border bg-background p-2 outline-none focus:border-brand text-foreground resize-none"
                  />
                </div>
              </div>

              {/* Student Vault Preview Pill */}
              <div className="mt-3 pt-2 border-t border-border/50 text-[11px] flex items-center justify-between text-muted-foreground">
                <span>Vault Reward:</span>
                <span className="font-extrabold text-foreground">
                  +{m.orbs} Orbs{m.streakSavers > 0 ? ` · +${m.streakSavers} Saver` : ""}
                  {m.avatarRewardName ? ` · ${m.avatarRewardName}` : ""}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StreakMilestonesStudio;
