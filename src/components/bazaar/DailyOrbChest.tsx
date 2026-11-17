import React, { useState, useEffect } from "react";
import { Gift, Sparkles, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { creditUserOrbs } from "@/lib/spark-orbs";
import { toast } from "sonner";

interface DailyOrbChestProps {
  userId?: string;
  onClaimed?: () => void;
}

const CLAIM_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const DAILY_FREE_ORBS = 10;

export function DailyOrbChest({ userId, onClaimed }: DailyOrbChestProps) {
  const [lastClaimedAt, setLastClaimedAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isClaimable, setIsClaimable] = useState<boolean>(false);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);

  useEffect(() => {
    if (!userId) return;
    const storageKey = `spark_daily_orb_claim_${userId}`;
    const stored = localStorage.getItem(storageKey);
    const ts = stored ? parseInt(stored, 10) : 0;
    setLastClaimedAt(ts > 0 ? ts : null);
  }, [userId]);

  useEffect(() => {
    const updateCountdown = () => {
      if (!lastClaimedAt) {
        setIsClaimable(true);
        setTimeLeft("");
        return;
      }

      const elapsed = Date.now() - lastClaimedAt;
      if (elapsed >= CLAIM_COOLDOWN_MS) {
        setIsClaimable(true);
        setTimeLeft("");
      } else {
        setIsClaimable(false);
        const remaining = CLAIM_COOLDOWN_MS - elapsed;
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [lastClaimedAt]);

  const handleClaim = async () => {
    if (!userId || !isClaimable || isClaiming) return;
    setIsClaiming(true);
    try {
      const now = Date.now();
      localStorage.setItem(`spark_daily_orb_claim_${userId}`, String(now));
      setLastClaimedAt(now);
      setIsClaimable(false);

      await creditUserOrbs(userId, DAILY_FREE_ORBS, "Daily Free Study Check-in Bonus");
      toast.success(`🎉 +${DAILY_FREE_ORBS} Free Spark Orbs Claimed! Keep your streak burning!`);
      onClaimed?.();
    } catch {
      toast.error("Failed to claim daily reward. Please try again.");
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/40 bg-gradient-to-r from-purple-950/40 via-card to-amber-950/20 p-4 shadow-sm transition hover:border-purple-500/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-600 to-amber-500 text-white shadow-md shadow-purple-500/20">
            <Gift className={`size-6 ${isClaimable ? "animate-bounce" : "opacity-80"}`} />
            {isClaimable && (
              <span className="absolute -top-1 -right-1 flex size-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex size-3 rounded-full bg-amber-500"></span>
              </span>
            )}
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-sm font-black text-foreground flex items-center gap-1.5">
                Daily Study Check-in Chest
                <Sparkles className="size-3.5 text-amber-500" />
              </span>
              <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-black text-purple-400 uppercase tracking-wider">
                100% Free
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-snug">
              {isClaimable
                ? `Ready to open! Claim your free daily drop of ${DAILY_FREE_ORBS} Orbs.`
                : "Check back every 24 hours to collect free Orbs for your study vault."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {isClaimable ? (
            <Button
              size="sm"
              disabled={isClaiming || !userId}
              onClick={handleClaim}
              className="rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-700 hover:to-amber-600 text-white font-extrabold text-xs shadow-md cursor-pointer px-4 py-2 transition active:scale-95 flex items-center gap-1.5"
            >
              <Gift className="size-3.5" />
              {isClaiming ? "Opening..." : `Claim +${DAILY_FREE_ORBS} Orbs 🎁`}
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-bold text-muted-foreground">
              <Clock className="size-3.5 text-amber-500" />
              <span>Next drop in {timeLeft}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
