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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-sky-500/40 bg-[#0c1222] p-6 text-zinc-100 shadow-2xl shadow-sky-950/60 text-center space-y-5 animate-in zoom-in-95 duration-200">
        {/* Glow Orb */}
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 size-48 rounded-full bg-sky-500/25 blur-3xl" />

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-full p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {/* Shimmering Shield Emblem */}
        <div className="relative mx-auto size-20 sm:size-24 rounded-3xl bg-gradient-to-br from-sky-400/20 via-blue-500/20 to-indigo-600/30 border-2 border-sky-400/50 flex items-center justify-center shadow-lg shadow-sky-900/40 animate-pulse">
          <Shield className="size-11 sm:size-12 text-sky-400 fill-sky-400/30 drop-shadow-[0_0_12px_rgba(56,189,248,0.7)]" />
          <div className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-blue-500 text-white shadow-md text-xs font-black">
            ❄️
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 border border-sky-500/30 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-sky-300">
            <Sparkles className="size-3 text-sky-400" /> Automatic Protection Deployed
          </div>
          <h2 className="font-display text-2xl font-black text-white tracking-tight">
            Your Streak Was Saved!
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-sm mx-auto">
            You missed study yesterday, but your equipped <strong>Streak Saver Shield</strong> automatically sprang into action and protected your{" "}
            <strong className="text-sky-300 font-black">{streak}-day streak</strong>!
          </p>
        </div>

        {/* Blue Flame State Alert Box */}
        <div className="rounded-2xl border border-sky-500/30 bg-sky-950/40 p-4 text-left space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">🔷</span>
            <span className="font-display text-xs font-black uppercase tracking-wide text-sky-200">
              Frost Blue Flame Active
            </span>
          </div>
          <p className="text-[11px] text-sky-300/80 leading-relaxed">
            Your flame is currently burning in <strong>Frost Blue Saver mode</strong>. Start and complete a study session today to reignite your flame back to blazing <strong>Red Fire 🔥</strong>!
          </p>
          <div className="pt-1 flex items-center justify-between text-[11px] font-bold text-zinc-400 border-t border-sky-800/40">
            <span>Remaining Shields in Vault:</span>
            <span className="text-sky-300 font-extrabold">{shieldsRemaining} / 3 🛡️</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <Button
            onClick={() => {
              onClose();
              onStudyNow();
            }}
            className="w-full rounded-2xl font-black text-sm bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-lg shadow-blue-900/40 py-5 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Flame className="size-4 fill-white" />
            <span>Study Now & Reignite Red Flame</span>
            <ArrowRight className="size-4" />
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="w-full text-xs font-bold text-zinc-400 hover:text-white py-1 transition cursor-pointer"
          >
            I'll study later today
          </button>
        </div>
      </div>
    </div>
  );
}
