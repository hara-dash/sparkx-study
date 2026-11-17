import React, { useState, useEffect } from "react";
import { Sparkles, Gift, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { creditUserOrbs } from "@/lib/spark-orbs";
import { toast } from "sonner";

interface OnboardingGiftModalProps {
  userId?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClaim?: () => void;
  autoOpen?: boolean;
}

export const OnboardingGiftModal: React.FC<OnboardingGiftModalProps> = ({
  userId,
  isOpen: controlledIsOpen,
  onOpenChange,
  onClaim,
  autoOpen = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledIsOpen !== undefined;
  const open = isControlled ? controlledIsOpen : internalOpen;

  const setOpen = (val: boolean) => {
    if (isControlled) {
      onOpenChange?.(val);
    } else {
      setInternalOpen(val);
    }
  };

  useEffect(() => {
    // Only auto-open if explicitly requested by autoOpen prop (defaults to false)
    if (!autoOpen || !userId) return;
    try {
      const claimedKey = `spark_welcome_gift_claimed_${userId}`;
      const isClaimed = localStorage.getItem(claimedKey);
      if (!isClaimed) {
        const timer = setTimeout(() => setOpen(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {}
    return undefined;
  }, [userId, autoOpen]);

  const handleDismiss = () => {
    if (userId) {
      try {
        localStorage.setItem(`spark_welcome_gift_claimed_${userId}`, "true");
      } catch {}
    }
    setOpen(false);
  };

  const handleClaim = async () => {
    if (userId) {
      try {
        localStorage.setItem(`spark_welcome_gift_claimed_${userId}`, "true");
        await creditUserOrbs(userId, 35, "Welcome Cadet Reward (35 Orbs)");
        toast.success("🎉 Claimed 35 Welcome Orbs! Vault updated.");
      } catch {}
    }
    setOpen(false);
    onClaim?.();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleDismiss}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-card p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dismiss Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="size-5" />
        </button>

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
          <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4 flex flex-col items-center justify-center space-y-1.5">
            <span className="text-2xl">🔮</span>
            <span className="font-display text-lg font-black text-purple-600 dark:text-purple-400">+35 Orbs</span>
            <span className="text-[11px] font-semibold text-muted-foreground">Starter Orbs</span>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col items-center justify-center space-y-1.5">
            <Sparkles className="size-7 text-amber-500" />
            <span className="font-display text-lg font-black text-amber-600 dark:text-amber-400">Cadet Pass</span>
            <span className="text-[11px] font-semibold text-muted-foreground">Focus Starter</span>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          🛡️ Reach a 7-day continuous streak to unlock your first coveted Streak Saver Shield!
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
