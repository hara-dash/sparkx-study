import React from "react";
import { Shield, Sparkles, Flame, Zap, Award, Crown, Trophy, Bot, Swords, Brain } from "lucide-react";

/**
 * Premium SVG artwork tailored specifically for Study Spark milestones:
 * Flame Starter, Iron Will, Shield Titan, Cyber Bot, Habit Formed, Celestial Phoenix, Titan Star, Centurion.
 */

export function MilestoneEmblemArtwork({
  days,
  badgeIcon,
  className = "size-20",
}: {
  days: number;
  badgeIcon: string;
  className?: string;
}) {
  if (days === 3) {
    // Ignition Flame
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/20 to-red-500/10 border border-orange-500/40 flex items-center justify-center shadow-lg shadow-orange-950/30">
          <Flame className="size-9 text-orange-500 drop-shadow animate-pulse" />
        </div>
      </div>
    );
  }

  if (days === 5) {
    // Iron Will / Lightning
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-yellow-500/20 via-amber-500/20 to-zinc-900 border border-yellow-500/40 flex items-center justify-center shadow-lg shadow-yellow-950/30">
          <Zap className="size-9 text-yellow-400 drop-shadow" />
        </div>
      </div>
    );
  }

  if (days === 7) {
    // Weekly Shield Titan
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-blue-500/25 via-cyan-500/20 to-indigo-900/40 border border-blue-500/50 flex items-center justify-center shadow-lg shadow-blue-950/40">
          <Shield className="size-9 text-blue-400 drop-shadow" />
        </div>
      </div>
    );
  }

  if (days === 14) {
    // Fortnight Champion / Cyber Bot
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-purple-500/25 via-fuchsia-500/20 to-zinc-900 border border-purple-500/50 flex items-center justify-center shadow-lg shadow-purple-950/40">
          <Bot className="size-9 text-purple-400 drop-shadow" />
        </div>
      </div>
    );
  }

  if (days === 21) {
    // Habit Formed / Deep Work
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-emerald-500/25 via-teal-500/20 to-zinc-900 border border-emerald-500/50 flex items-center justify-center shadow-lg shadow-emerald-950/40">
          <Brain className="size-9 text-emerald-400 drop-shadow" />
        </div>
      </div>
    );
  }

  if (days === 30) {
    // Monthly Celestial
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-amber-500/30 via-yellow-500/25 to-orange-900/40 border border-amber-500/60 flex items-center justify-center shadow-lg shadow-amber-950/50">
          <Crown className="size-9 text-amber-400 drop-shadow" />
        </div>
      </div>
    );
  }

  if (days === 50) {
    // Unstoppable Force Titan
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-rose-500/25 via-orange-500/25 to-zinc-900 border border-rose-500/50 flex items-center justify-center shadow-lg shadow-rose-950/40">
          <Award className="size-9 text-rose-400 drop-shadow" />
        </div>
      </div>
    );
  }

  // Day 100 Centurion Scholar
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <div className="size-16 sm:size-18 rounded-2xl bg-gradient-to-br from-yellow-400/30 via-amber-500/30 to-purple-900/40 border border-yellow-400/60 flex items-center justify-center shadow-xl shadow-yellow-950/50">
        <Trophy className="size-9 text-yellow-300 drop-shadow" />
      </div>
    </div>
  );
}

export function BigHeroFlame({ streak, isFrost = false }: { streak: number; isFrost?: boolean }) {
  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Glowing background halo */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${
          isFrost
            ? "bg-gradient-to-tr from-sky-500/30 via-blue-500/40 to-indigo-600/30"
            : "bg-gradient-to-tr from-amber-500/25 via-orange-500/35 to-rose-500/20"
        }`}
      />

      {/* Layered Animated Flame SVG */}
      <div className="relative w-40 h-44 sm:w-44 sm:h-48 flex items-center justify-center">
        <svg
          viewBox="0 0 160 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full transform transition-transform duration-700 hover:scale-105"
        >
          {/* Subtle floating spark embers */}
          <circle
            cx="48"
            cy="46"
            r="2.5"
            fill={isFrost ? "#38BDF8" : "#F59E0B"}
            className="animate-pulse"
          />
          <circle
            cx="112"
            cy="52"
            r="3"
            fill={isFrost ? "#67E8F9" : "#FB923C"}
            className="animate-pulse"
            style={{ animationDelay: "300ms" }}
          />
          <circle
            cx="80"
            cy="18"
            r="2"
            fill={isFrost ? "#E0F2FE" : "#FEF08A"}
            className="animate-ping"
            style={{ animationDuration: "3s" }}
          />

          {/* Outer Layer: Deep Crimson or Royal Blue */}
          <path
            d="M80 14 C105 48 142 80 142 120 C142 152 114 172 80 172 C46 172 18 152 18 120 C18 80 55 48 80 14 Z"
            fill={isFrost ? "url(#frostOuterGrad)" : "url(#fireOuterGrad)"}
          />

          {/* Mid Layer: Bright Orange Flame or Cyan Ice */}
          <path
            d="M80 34 C98 62 130 92 130 126 C130 152 108 168 80 168 C52 168 30 152 30 126 C30 92 62 62 80 34 Z"
            fill={isFrost ? "url(#frostMidGrad)" : "url(#fireMidGrad)"}
          />

          {/* Inner Layer: Golden Sun Core or Diamond Ice Core */}
          <path
            d="M80 72 C94 92 116 112 116 136 C116 156 100 166 80 166 C60 166 44 156 44 136 C44 112 66 92 80 72 Z"
            fill={isFrost ? "url(#frostCoreGrad)" : "url(#fireCoreGrad)"}
          />

          {/* Heart of Fire: Pure Bright White-Yellow or Crystalline White */}
          <path
            d="M80 102 C88 116 100 128 100 142 C100 156 91 162 80 162 C69 162 60 156 60 142 C60 128 72 116 80 102 Z"
            fill={isFrost ? "#F0F9FF" : "#FEF9C3"}
          />

          <defs>
            {/* Red / Orange Fire Gradients */}
            <linearGradient id="fireOuterGrad" x1="80" y1="14" x2="80" y2="172" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F97316" />
              <stop offset="0.5" stopColor="#EA580C" />
              <stop offset="1" stopColor="#C2410C" />
            </linearGradient>
            <linearGradient id="fireMidGrad" x1="80" y1="34" x2="80" y2="168" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FBBF24" />
              <stop offset="0.6" stopColor="#F97316" />
              <stop offset="1" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="fireCoreGrad" x1="80" y1="72" x2="80" y2="166" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.6" stopColor="#FDE047" />
              <stop offset="1" stopColor="#F59E0B" />
            </linearGradient>

            {/* Frost Blue Shield Gradients */}
            <linearGradient id="frostOuterGrad" x1="80" y1="14" x2="80" y2="172" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284C7" />
              <stop offset="0.5" stopColor="#0369A1" />
              <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id="frostMidGrad" x1="80" y1="34" x2="80" y2="168" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="0.6" stopColor="#0284C7" />
              <stop offset="1" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="frostCoreGrad" x1="80" y1="72" x2="80" y2="166" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0F2FE" />
              <stop offset="0.6" stopColor="#BAE6FD" />
              <stop offset="1" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
        </svg>

        {/* Huge White Overlapping Streak Number */}
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-display text-6xl sm:text-7xl font-black text-white tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] leading-none">
            {streak}
          </span>
        </div>
      </div>

      {/* Subtitle Underneath */}
      <div className="mt-2 text-center space-y-0.5">
        <p
          className={`text-xs sm:text-sm font-black uppercase tracking-[0.2em] transition-colors ${
            isFrost ? "text-sky-400" : "text-zinc-400"
          }`}
        >
          {isFrost ? "FROST SHIELD PROTECTED ❄️" : "DAYS CONSISTENT 🔥"}
        </p>
        {isFrost && (
          <p className="text-[11px] font-bold text-sky-200/80 animate-pulse">
            Study today to reignite your Red Flame 🔥
          </p>
        )}
      </div>
    </div>
  );
}
