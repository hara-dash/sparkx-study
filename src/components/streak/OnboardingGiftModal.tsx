import React, { useState, useEffect } from "react";
import { Sparkles, Shield, Gift, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnboardingGiftModalProps {
  userId?: string;
  onClaim?: () => void;
}

export const OnboardingGiftModal: React.FC<OnboardingGiftModalProps> = ({ userId, onClaim }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!userId) return;
    try {
      const claimedKey = `spark_welcome_gift_claimed_${userId}`;
      const isClaimed = localStorage.getItem(claimedKey);
      if (!isClaimed) {
        // Show after a brief delay so the page loads
        const timer = setTimeout(() => setIsOpen(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {}
    return undefined;
  }, [userId]);

  const handleClaim = () => {
    if (userId) {
      try {
        localStorage.setItem(`spark_welcome_gift_claimed_${userId}`, "true");
      } catch {}
    }
    setIsOpen(false);
    onClaim?.();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-card p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200">
        {/* Glow backdrop */}
        <div className="absolute -top-16 -left-16 size-40 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 size-40 rounded-full bg-purple-500/15 blur-3xl pointer-events-none" />

        <div className="mx-auto size-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20 animate-bounce">
          <Gift className="size-8 text-white" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <Sparkles className="size-3.5" /> Welcome Cadet Reward
          </span>
          <h2 className="font-display text-2xl font-black text-foreground">
            A Starter Gift for You!
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Every great journey begins with protection. We've equipped your vault so you never lose momentum!
          </p>
        </div>

        {/* Gift Cards */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 flex flex-col items-center justify-center space-y-1.5">
            <Shield className="size-7 text-blue-500" />
            <span className="font-display text-lg font-black text-blue-600 dark:text-blue-400">+1 Shield</span>
            <span className="text-[11px] font-semibold text-muted-foreground">Streak Saver</span>
          </div>

          <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4 flex flex-col items-center justify-center space-y-1.5">
            <span className="text-2xl">🔮</span>
            <span className="font-display text-lg font-black text-purple-600 dark:text-purple-400">+25 Orbs</span>
            <span className="text-[11px] font-semibold text-muted-foreground">Starter Orbs</span>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          🛡️ If you ever miss a day, your Streak Saver automatically deploys to keep your streak intact!
        </p>

        <Button
          onClick={handleClaim}
          className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold shadow-md cursor-pointer transition active:scale-95 py-6"
        >
          Claim Gifts & Start Learning <ArrowRight className="size-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
};

export default OnboardingGiftModal;
