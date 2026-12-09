import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type TimerThemeId =
  | "neon-eclipse"
  | "clean-chrono"
  | "frosted-aura"
  | "classic";

export interface TimerThemeMeta {
  id: TimerThemeId;
  name: string;
  shortName: string;
  tagline: string;
  badge: string;
  icon: string;
  description: string;
  accentColor: string;
}

export const TIMER_THEMES: Record<TimerThemeId, TimerThemeMeta> = {
  "neon-eclipse": {
    id: "neon-eclipse",
    name: "The Neon Eclipse",
    shortName: "Neon Eclipse",
    tagline: "Sleek Minimalist Dark Dial",
    badge: "Modern Luxury ⚡",
    icon: "🌑",
    accentColor: "from-[#E85A3C] via-[#F4B838] to-[#E85A3C]",
    description:
      "Ultra-deep charcoal disc surrounded by a razor-thin luminous coral-and-gold neon halo with a soft ambient backlight that pulses when active. Pure 1:1 OG controls.",
  },
  "clean-chrono": {
    id: "clean-chrono",
    name: "The Clean Chrono",
    shortName: "Clean Chrono",
    tagline: "Technical & Modern SVG Gauge",
    badge: "Precision ⏱️",
    icon: "⏱️",
    accentColor: "from-[#E85A3C] to-[#F4B838]",
    description:
      "High-precision SVG progress ring that fills smoothly clockwise as session time elapses over a clean micro-ring track. Roomy, open, and distraction-free.",
  },
  "frosted-aura": {
    id: "frosted-aura",
    name: "The Frosted Aura",
    shortName: "Frosted Aura",
    tagline: "Soft Glass & Ambient Bloom",
    badge: "Calm & Premium 🫧",
    icon: "🫧",
    accentColor: "from-white/20 via-brand/30 to-accent/20",
    description:
      "Translucent frosted-glass circular lens with a warm coral bloom that softly breathes behind the glass when timer is running. Gentle on the eyes.",
  },
  classic: {
    id: "classic",
    name: "Classic Study Spark",
    shortName: "Classic OG",
    tagline: "Original Signature Pulse Ring",
    badge: "Original 🎯",
    icon: "🔴",
    accentColor: "from-[#E85A3C] to-[#E85A3C]",
    description:
      "The exact original solid coral disc with outer pulse-ring that powered Study Spark from day one.",
  },
};

const STORAGE_KEY = "spark-active-timer-theme";
const DEFAULT_THEME: TimerThemeId = "neon-eclipse";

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

  // Sync with UI preference broadcasts (e.g. Focus preset popup or Settings)
  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY) as TimerThemeId | null;
        if (saved && saved in TIMER_THEMES) {
          setLocalTheme(saved);
        }
      } catch {}
    };
    window.addEventListener("sparkx-ui-prefs-changed", syncFromStorage);
    return () => window.removeEventListener("sparkx-ui-prefs-changed", syncFromStorage);
  }, []);

  // Keep localTheme in sync with server config ONLY if user hasn't set a personal preference
  useEffect(() => {
    if (configQuery.data && configQuery.data in TIMER_THEMES) {
      try {
        const userSaved = localStorage.getItem(STORAGE_KEY);
        if (userSaved && userSaved in TIMER_THEMES) return;
        localStorage.setItem(STORAGE_KEY, configQuery.data);
      } catch {}
      setLocalTheme(configQuery.data);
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
    onError: () => {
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
