import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useMyStats, streakMilestones } from "@/lib/stats";
import { Button } from "@/components/ui/button";
import { Shield, Sparkles, Flame, Check, Info, AlertTriangle, Gift, Calendar } from "lucide-react";
import { Achievement } from "@/components/Achievement";
import { shareCard } from "@/lib/share-card";
import { formatDuration } from "@/lib/auth";

interface StreakVaultProps {
  displayName: string;
}

export function StreakVault({ displayName }: StreakVaultProps) {
  const { user } = useUser();
  const qc = useQueryClient();
  const myStats = useMyStats(user?.id);
  const [showInfo, setShowInfo] = useState(false);

  const streak = myStats.data?.current ?? 0;
  const bestStreak = myStats.data?.best ?? streak;
  const shieldsHeld = myStats.data?.shieldsHeld ?? 0;
  const maxShields = myStats.data?.maxShields ?? 2;
  const progressToNext = myStats.data?.progressToNext ?? 0;
  const savedDays = myStats.data?.savedDays ?? 0;
  const savedDates = myStats.data?.savedDates ?? [];
  const status = myStats.data?.status ?? "broken";
  const hasUsedMonthlyFreeze = myStats.data?.hasUsedMonthlyFreeze ?? false;

  const currentMonthName = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date());

  // Claim monthly freeze mutation
  const claimFreeze = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Must be signed in");
      const currentMonth = new Date().toISOString().slice(0, 7);
      const nowIso = new Date().toISOString();

      // 1. Immediately cache in localStorage
      try {
        localStorage.setItem(`study_spark_freeze_${user.id}`, currentMonth);
      } catch {}

      // 2. Call RPC if permitted
      try {
        await supabase.rpc("use_streak_freeze");
      } catch {}

      // 3. Try table insert
      try {
        await supabase.from("streak_freezes").insert({
          user_id: user.id,
          month: currentMonth,
          used_at: nowIso,
          covers_date: nowIso.slice(0, 10),
        });
      } catch (insertErr) {
        console.warn("streak_freezes table insert fallback:", insertErr);
      }

      // 4. Update profile focus_layout
      try {
        const { data: prof } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", user.id)
          .maybeSingle();

        const curFl = (prof?.focus_layout && typeof prof.focus_layout === "object") ? prof.focus_layout : {};
        await supabase
          .from("profiles")
          .update({
            focus_layout: {
              ...curFl,
              streak_freeze_month: currentMonth,
              streak_freeze_claimed_at: nowIso,
            },
          })
          .eq("id", user.id);
      } catch (profErr) {
        console.warn("profile metadata fallback:", profErr);
      }
    },
    onSuccess: () => {
      toast.success(`🎉 ${currentMonthName} Grace Shield claimed! Your streak is protected.`);
      void qc.invalidateQueries({ queryKey: ["my-server-stats", user?.id] });
      void qc.invalidateQueries({ queryKey: ["streak-freeze", user?.id] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not claim freeze");
    },
  });

  const nextMilestone = streakMilestones.find((n) => n > streak);
  const reached = streakMilestones.filter((n) => streak >= n).pop();

  return (
    <section className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border/60">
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
        <button
          type="button"
          aria-label="How streaks work"
          onClick={() => setShowInfo((v) => !v)}
          className="absolute right-5 top-5 grid size-9 place-items-center rounded-full bg-card/80 text-sm font-bold ring-1 ring-border shadow-sm hover:bg-card"
        >
          <Info className="size-4 text-ink/70" />
        </button>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative">
            <div className="grid size-24 place-items-center rounded-3xl bg-card text-5xl shadow-md ring-4 ring-brand/30">
              🔥
            </div>
            {shieldsHeld > 0 && (
              <div
                title={`${shieldsHeld} Streak Shield${shieldsHeld > 1 ? "s" : ""} Armed`}
                className="absolute -bottom-2 -right-2 grid size-8 place-items-center rounded-full bg-brand text-white shadow-md ring-2 ring-card text-xs font-bold"
              >
                🛡️
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-ink/50">
                Daily Study Streak
              </span>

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
                <span className="inline-flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-0.5 text-[11px] font-black text-mint">
                  <Shield className="size-3" /> Shield Saved Yesterday!
                </span>
              )}
            </div>

            <h2 className="font-display text-4xl sm:text-5xl font-black leading-none text-ink">
              {streak} <span className="text-lg font-bold text-ink/50">day{streak === 1 ? "" : "s"}</span>
            </h2>
            <p className="text-xs font-semibold text-ink/60">
              Personal Best: <strong className="text-ink">{bestStreak} days</strong>
            </p>
          </div>
        </div>

        {/* Status Callout Banner */}
        {status === "saved_yesterday" && (
          <div className="mt-4 rounded-2xl bg-mint/15 border border-mint/30 p-3.5 flex items-center gap-3 text-xs font-bold text-ink">
            <span className="text-2xl">🛡️</span>
            <div>
              <p className="font-black text-ink">Your streak was auto-protected yesterday!</p>
              <p className="text-[11px] text-ink/70 font-semibold">
                A Streak Shield covered your missed day. Study today to keep your run alive!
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
            <span className="rounded-full bg-card px-3 py-1 text-xs font-black ring-1 ring-border/60">
              {shieldsHeld} of {maxShields} Armed
            </span>
          </div>

          {/* Visual Shield Slots */}
          <div className="grid grid-cols-2 gap-3">
            {[1, 2].map((slotIdx) => {
              const isArmed = slotIdx <= shieldsHeld;
              return (
                <div
                  key={slotIdx}
                  className={`rounded-2xl p-4 flex items-center gap-3 transition-all ${
                    isArmed
                      ? "bg-card ring-2 ring-brand/40 shadow-sm"
                      : "bg-card/50 border-2 border-dashed border-ink/15 opacity-75"
                  }`}
                >
                  <div
                    className={`size-11 rounded-2xl grid place-items-center text-xl shrink-0 ${
                      isArmed ? "bg-brand/15 text-brand shadow-sm" : "bg-ink/5 text-ink/30"
                    }`}
                  >
                    🛡️
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-ink">
                      {isArmed ? `Shield ${slotIdx}: Ready` : `Slot ${slotIdx}: Empty`}
                    </p>
                    <p className="text-[10px] font-semibold text-ink/50 truncate">
                      {isArmed ? "Auto-protects 1 day" : "Earned at 5-day streak"}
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

        {/* ─── Monthly Grace Shield Card ──────────────────────────────── */}
        <div className="rounded-2xl bg-card p-4 sm:p-5 ring-1 ring-border/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-accent/20 text-accent-foreground grid place-items-center text-xl shrink-0">
              <Gift className="size-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-ink/50 uppercase tracking-wide">
                Monthly Grace Protection
              </p>
              <h4 className="font-display text-sm font-black text-ink">
                {currentMonthName} Safety Shield (1/Month)
              </h4>
              <p className="text-[11px] font-semibold text-ink/60">
                Complimentary monthly safety protection for school exams or emergencies.
              </p>
            </div>
          </div>

          {hasUsedMonthlyFreeze ? (
            <span className="rounded-full bg-mint/20 px-4 py-2 text-xs font-black text-mint shrink-0 flex items-center gap-1.5">
              <Check className="size-3.5" /> Claimed for {currentMonthName}
            </span>
          ) : (
            <Button
              size="sm"
              onClick={() => claimFreeze.mutate()}
              disabled={claimFreeze.isPending}
              className="rounded-2xl font-black text-xs shrink-0 shadow-sm"
            >
              {claimFreeze.isPending ? "Claiming..." : `🎁 Claim ${currentMonthName} Shield`}
            </Button>
          )}
        </div>

        {/* ─── Saved Days History ─────────────────────────────────────── */}
        {savedDays > 0 && (
          <div className="rounded-2xl bg-ink/5 p-4 space-y-2">
            <p className="text-xs font-bold text-ink/70 flex items-center gap-1.5">
              <Calendar className="size-3.5 text-brand" /> Days Protected by Shield:{" "}
              <strong className="text-ink">{savedDays} break{savedDays === 1 ? "" : "s"}</strong>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {savedDates.map((d) => (
                <span
                  key={d}
                  className="rounded-full bg-card px-3 py-1 text-[11px] font-bold text-ink/70 ring-1 ring-border/60"
                >
                  🛡️ {new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ─── How it works accordion ─────────────────────────────────── */}
        {showInfo && (
          <div className="rounded-2xl bg-muted/40 p-5 text-sm space-y-3 ring-1 ring-border/50">
            <p className="font-display font-black text-ink flex items-center gap-2">
              🛡️ The Streak Shield Rulebook
            </p>
            <ul className="space-y-2 text-xs font-semibold text-ink/70 leading-relaxed list-disc pl-4">
              <li>
                <strong>Automatic Protection:</strong> If you miss a single day, an available shield in your vault is automatically consumed to bridge that day. Your streak never resets to 0!
              </li>
              <li>
                <strong>Vault Capacity:</strong> You can hold up to <strong>2 Shields</strong> in your vault simultaneously.
              </li>
              <li>
                <strong>Earning Shields:</strong> Every 5 continuous days of study charges and arms a new shield in your vault.
              </li>
              <li>
                <strong>Monthly Grace Shield:</strong> Receive 1 free safety shield every calendar month for unexpected events.
              </li>
              <li>
                <strong>Double Misses:</strong> Missing 2 days consecutively without enough shields will break your streak.
              </li>
            </ul>
          </div>
        )}

        {/* ─── Share & Milestones ─────────────────────────────────────── */}
        <div className="space-y-4 pt-2 border-t border-ink/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-ink/60">
              {nextMilestone
                ? `${nextMilestone - streak} days until your ${nextMilestone}-day milestone.`
                : "Incredible consistency! Keep up the momentum."}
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

          <div className="flex flex-wrap gap-2">
            {streakMilestones.map((n) => (
              <span
                key={n}
                className={`rounded-full px-3 py-1 text-xs font-black transition-all ${
                  streak >= n
                    ? "bg-brand text-white shadow-sm scale-105"
                    : "bg-ink/5 text-ink/40 ring-1 ring-border/40"
                }`}
              >
                🔥 {n}
              </span>
            ))}
          </div>

          {reached && (
            <div className="mt-4">
              <Achievement
                achievementKey={`streak:${reached}`}
                kind="streak"
                value={reached}
                label={`${reached}-day streak`}
                name={displayName}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
