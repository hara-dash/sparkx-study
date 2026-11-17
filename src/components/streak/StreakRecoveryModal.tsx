import React, { useState } from "react";
import { Flame, Shield, Sparkles, X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { restoreBrokenStreak } from "@/lib/stats";
import { deductUserOrbs } from "@/lib/spark-orbs";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface StreakRecoveryModalProps {
  userId: string;
  brokenDate?: string;
  streakBeforeBreak?: number;
  shieldsHeld: number;
  orbBalance?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const StreakRecoveryModal: React.FC<StreakRecoveryModalProps> = ({
  userId,
  brokenDate,
  streakBeforeBreak = 1,
  shieldsHeld,
  orbBalance = 0,
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  if (!isOpen || !brokenDate) return null;

  const handleRestoreWithShield = async () => {
    try {
      setLoading(true);
      await restoreBrokenStreak(userId, brokenDate, 0);
      await queryClient.invalidateQueries({ queryKey: ["stats", userId] });
      toast.success("Streak Restored! Your progress is safe and sound 🔥");
      onClose();
    } catch {
      toast.error("Failed to restore streak. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreWithOrbs = async () => {
    if (orbBalance < 50) {
      toast.error("You need 50 Spark Orbs to restore your streak!");
      return;
    }
    try {
      setLoading(true);
      const res = await deductUserOrbs(userId, 50, "Streak Emergency Recovery");
      if (!res.success) {
        toast.error("Not enough Orbs to restore streak!");
        return;
      }
      await restoreBrokenStreak(userId, brokenDate, 50);
      await queryClient.invalidateQueries({ queryKey: ["stats", userId] });
      await queryClient.invalidateQueries({ queryKey: ["spark-orbs", userId] });
      await queryClient.invalidateQueries({ queryKey: ["spark_orbs", userId] });
      toast.success("Streak Restored for 50 Orbs! Keep up the momentum 🔥");
      onClose();
    } catch {
      toast.error("Failed to restore streak. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/30 bg-card p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-2 text-muted-foreground hover:bg-muted transition cursor-pointer"
        >
          <X className="size-4" />
        </button>

        <div className="mx-auto size-16 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 animate-pulse">
          <Flame className="size-8 text-white" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-rose-500">
            ⚠️ Streak Recovery Window
          </span>
          <h2 className="font-display text-2xl font-black text-foreground">
            Don't Lose Your {streakBeforeBreak}-Day Streak!
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            You missed studying on <span className="font-bold text-foreground">{brokenDate}</span>. Don't worry—you can recover yesterday's run right now and keep your streak alive!
          </p>
        </div>

        {/* Options */}
        <div className="space-y-3 pt-2">
          {shieldsHeld > 0 ? (
            <Button
              onClick={handleRestoreWithShield}
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-extrabold shadow-md cursor-pointer py-6 flex items-center justify-center gap-2"
            >
              <Shield className="size-5" />
              Use 1 Streak Saver ({shieldsHeld} available)
            </Button>
          ) : (
            <Button
              onClick={handleRestoreWithOrbs}
              disabled={loading || orbBalance < 50}
              className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-extrabold shadow-md cursor-pointer py-6 flex items-center justify-center gap-2"
            >
              <Sparkles className="size-5" />
              Restore Streak for 🔮 50 Orbs (Balance: {orbBalance})
            </Button>
          )}

          <Button
            variant="ghost"
            onClick={onClose}
            className="w-full text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            <RotateCcw className="size-3.5 mr-1.5" /> Start fresh today (Reset streak to 0)
          </Button>
        </div>
      </div>
    </div>
  );
};

export default StreakRecoveryModal;
