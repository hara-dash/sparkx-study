import React from "react";
import { Shield, Sparkles, Flame, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StreakSavedNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStudyNow: () => void;
  streak: number;
  shieldsRemaining: number;
}

export function StreakSavedNotificationModal({
  isOpen,
  onClose,
  onStudyNow,
  streak,
  shieldsRemaining,
}: StreakSavedNotificationModalProps) {
  if (!isOpen) return null;

  return (
    <aside
      aria-label="Streak protected notification"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] animate-in slide-in-from-bottom-5 fade-in duration-300"
    >
      <div className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-card/95 backdrop-blur-md p-4 text-foreground shadow-2xl ring-1 ring-sky-500/20">
        <div className="flex items-start gap-3">
          {/* Glowing Blue Flame Icon */}
          <div className="size-10 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center shrink-0">
            <Flame className="size-5 text-sky-400 fill-sky-400 dark:text-violet-400 dark:fill-violet-400 drop-shadow-[0_0_6px_rgba(56,189,248,0.6)] animate-pulse" />
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-extrabold text-xs">
              <Sparkles className="size-3 text-sky-400" />
              <span>Streak Protected!</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground leading-snug">
              Your shield saved your <strong className="text-foreground font-black">{streak}-day streak</strong>. Flame is burning blue — study today to rekindle red fire 🔥
            </p>

            <div className="mt-3 flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  onClose();
                  onStudyNow();
                }}
                className="h-7 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white gap-1 px-3 shadow-sm cursor-pointer"
              >
                <span>Study Now</span>
                <ArrowRight className="size-3" />
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground px-2 py-1 transition cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Dismiss"
            className="absolute top-3 right-3 text-muted-foreground hover:text-foreground p-1 rounded-lg transition cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
