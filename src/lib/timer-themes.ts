import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type TimerThemeId =
  | "cosmic-halo"
  | "spark-core"
  | "zen-monolith"
  | "tactile-cockpit"
  | "classic";

export interface TimerThemeMeta {
  id: TimerThemeId;
  name: string;
  shortName: string;
  tagline: string;
  badge: string;
  icon: string;
  description: string;
  psychology: string;
  features: string[];
  accentColor: string;
}

export const TIMER_THEMES: Record<TimerThemeId, TimerThemeMeta> = {
  "cosmic-halo": {
    id: "cosmic-halo",
    name: "The Cosmic Halo / Orbital Chrono",
    shortName: "Cosmic Halo",
    tagline: "Modern, Kinetic & High-Tech",
    badge: "Most Popular ⚡",
    icon: "🪐",
    accentColor: "from-[#E85A3C] via-[#F4B838] to-[#10B981]",
    description:
      "Dual-ring SVG precision gauge with 60 micro-ticks, glowing gradient stroke, and an orbiting Spark bead that smoothly travels around the perimeter.",
    psychology:
      "Visual continuity reduces cognitive fatigue. The 60 bpm resting-heart ambient breath behind the digits gently entrains alpha brainwave states for uninterrupted deep work.",
    features: [
      "Dual-ring SVG gauge with 60 chronograph micro-ticks",
      "Orbiting Spark particle that rotates smoothly with elapsed time",
      "60 bpm ambient biometric breathing glow",
      "Floating tactile quick adjustment chips (-5m, +5m, +10m)",
    ],
  },
  "spark-core": {
    id: "spark-core",
    name: "The Spark Core / Elemental Reactor",
    shortName: "Spark Core",
    tagline: "Gamified, Dopamine & Reward-Driven",
    badge: "Dopamine Boost 🔥",
    icon: "🔥",
    accentColor: "from-[#F59E0B] via-[#E85A3C] to-[#EF4444]",
    description:
      "A dynamic energy reactor that evolves through stages (Ignition warm ember → Deep Focus plasma with rising ember sparks → Hyperdrive electric gold → Mint ripple break).",
    psychology:
      "Turns abstract passing seconds into tangible dopamine. Real-time live Spark accumulation rewards sustained effort and prevents session abandonment.",
    features: [
      "4 Dynamic visual energy stages (Ignition, Deep Focus, Hyperdrive, Break)",
      "Real-time Live Sparks Accumulator (+1 Spark every 6 mins)",
      "Floating CSS ember particle sparks",
      "Interactive Pomodoro Phase Timeline tracker",
    ],
  },
  "zen-monolith": {
    id: "zen-monolith",
    name: "Zen Monolith / Flow State",
    shortName: "Zen Monolith",
    tagline: "Clean, Minimalist & Distraction-Free",
    badge: "Zero Distraction 🧘",
    icon: "🧘",
    accentColor: "from-white/80 via-cream to-[#E85A3C]",
    description:
      "Massive, high-contrast Space Grotesk numerals taking center stage without circular constraints, featuring a sleek horizontal segmented ribbon and direct ambient audio toggles.",
    psychology:
      "Minimal cognitive load. Designed for students who find rotating circles overstimulating. Embedded soundscapes keep you inside flow state without switching apps.",
    features: [
      "Massive monolithic Space Grotesk tabular numerals",
      "Horizontal segmented progress ribbon with interval markers",
      "Embedded 1-click Ambient Audio soundscape bar (Rain, Noise, Cafe)",
      "Active task quote spotlight with zero eye-strain dark glass",
    ],
  },
  "tactile-cockpit": {
    id: "tactile-cockpit",
    name: "Tactile Cockpit / Studio Chronometer",
    shortName: "Tactile Cockpit",
    tagline: "Pro-Grade, Split HUD & Segmented",
    badge: "Pro Student 🎛️",
    icon: "🎛️",
    accentColor: "from-[#3B82F6] via-[#8B5CF6] to-[#E85A3C]",
    description:
      "Ergonomic split-cockpit layout. The left side features a 4-quadrant progressive arc gauge that permanently illuminates completed rounds, while the right side houses active task metadata and fast session intent tagging.",
    psychology:
      "Gives students full situational awareness over their entire 2-hour study block. Single-tap session tagging creates deliberate study intentions.",
    features: [
      "Split-cockpit layout with progressive 4-segment quadrant arcs",
      "Persistent round illumination (completed rounds stay lit)",
      "1-Click Session Intent Tagging (Theory, PYQs, Revision, Mocks)",
      "Integrated active task status HUD",
    ],
  },
  "classic": {
    id: "classic",
    name: "Classic Study Spark",
    shortName: "Classic Spark",
    tagline: "Original Beloved Pulse Ring",
    badge: "Classic ⏱️",
    icon: "⏱️",
    accentColor: "from-[#E85A3C] to-[#E85A3C]",
    description:
      "The classic circular pulse-ring design that powered Study Spark from day one. Clean, friendly, and familiar.",
    psychology:
      "Familiar and predictable. Guaranteed zero learning curve for students who love the traditional look.",
    features: [
      "Signature pulsating coral circle ring",
      "Clean center tabular clock with subject button",
      "Simple round indicator dots",
      "Lightweight and instant rendering",
    ],
  },
};

const STORAGE_KEY = "spark-active-timer-theme";
const DEFAULT_THEME: TimerThemeId = "cosmic-halo";

export function useTimerTheme() {
  const queryClient = useQueryClient();

  // Query app_config from Supabase
  const configQuery = useQuery({
    queryKey: ["app-config-timer-theme"],
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "timer_theme")
          .maybeSingle();

        if (error || !data) return null;
        const val = typeof data.value === "string" ? data.value : (data.value as any)?.id;
        return (val as TimerThemeId) || null;
      } catch {
        return null;
      }
    },
  });

  // Local state for instant preview or offline preference
  const [localTheme, setLocalTheme] = useState<TimerThemeId>(() => {
    if (typeof window === "undefined") return DEFAULT_THEME;
    const saved = localStorage.getItem(STORAGE_KEY) as TimerThemeId | null;
    return saved && saved in TIMER_THEMES ? saved : DEFAULT_THEME;
  });

  // Keep localTheme in sync if server config updates (unless user previewed locally)
  useEffect(() => {
    if (configQuery.data && configQuery.data in TIMER_THEMES) {
      setLocalTheme(configQuery.data);
      try {
        localStorage.setItem(STORAGE_KEY, configQuery.data);
      } catch {}
    }
  }, [configQuery.data]);

  const activeThemeId: TimerThemeId = localTheme in TIMER_THEMES ? localTheme : DEFAULT_THEME;
  const activeMeta = TIMER_THEMES[activeThemeId];

  // Preview a theme locally (for testing without publishing)
  const previewTheme = useCallback((themeId: TimerThemeId) => {
    if (themeId in TIMER_THEMES) {
      setLocalTheme(themeId);
      try {
        localStorage.setItem(STORAGE_KEY, themeId);
      } catch {}
    }
  }, []);

  // Mutation for owner to publish globally for all users
  const publishMutation = useMutation({
    mutationFn: async (themeId: TimerThemeId) => {
      const { error } = await supabase
        .from("app_config")
        .upsert({ key: "timer_theme", value: themeId });
      if (error) throw error;
      return themeId;
    },
    onSuccess: (themeId) => {
      setLocalTheme(themeId);
      try {
        localStorage.setItem(STORAGE_KEY, themeId);
      } catch {}
      queryClient.invalidateQueries({ queryKey: ["app-config-timer-theme"] });
      queryClient.invalidateQueries({ queryKey: ["app-config"] });
      toast.success(`Published "${TIMER_THEMES[themeId].name}" as the active app timer! 🎉`);
    },
    onError: (err: any) => {
      // If server write fails, still keep local preference
      toast.info(`Theme set locally: ${TIMER_THEMES[activeThemeId].name}`);
    },
  });

  return {
    activeThemeId,
    activeMeta,
    allThemes: Object.values(TIMER_THEMES),
    previewTheme,
    publishTheme: (themeId: TimerThemeId) => publishMutation.mutateAsync(themeId),
    isPublishing: publishMutation.isPending,
    serverThemeId: configQuery.data ?? activeThemeId,
  };
}
