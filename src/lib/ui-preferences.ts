import type { TimerThemeId } from "@/lib/timer-themes";

export type UiPreset = "minimalist" | "classic";
export type AppAccentId = "coral" | "violet" | "indigo" | "emerald" | "rose" | "sky";

export const APP_ACCENTS: Record<
  AppAccentId,
  { id: AppAccentId; label: string; hex: string; oklch: string }
> = {
  violet: { id: "violet", label: "Violet", hex: "#7C3AED", oklch: "oklch(0.541 0.247 293)" },
  coral: { id: "coral", label: "SparkX Coral", hex: "#E85A3C", oklch: "oklch(0.686 0.188 33)" },
  indigo: { id: "indigo", label: "Indigo", hex: "#4F46E5", oklch: "oklch(0.511 0.232 276)" },
  emerald: { id: "emerald", label: "Emerald", hex: "#10B981", oklch: "oklch(0.696 0.17 162)" },
  rose: { id: "rose", label: "Rose", hex: "#E11D48", oklch: "oklch(0.586 0.225 17)" },
  sky: { id: "sky", label: "Sky Blue", hex: "#0284C7", oklch: "oklch(0.588 0.158 241)" },
};

export const UI_PRESET_KEY = "sparkx_ui_preset_v1";
export const NAV_DESKTOP_KEY = "sparkx_user_nav_desktop";
export const NAV_MOBILE_KEY = "sparkx_user_nav_mobile";
export const STREAK_UI_KEY = "sparkx_streak_ui_version";
export const TIMER_THEME_KEY = "spark-active-timer-theme";
export const APP_ACCENT_KEY = "sparkx_app_accent_color";
export const UI_PROMPT_DISMISSED_PREFIX = "sparkx_ui_preset_prompt_v1_";
export const UI_PREFS_EVENT = "sparkx-ui-prefs-changed";

export function emitUiPrefsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(UI_PREFS_EVENT));
  }
}

export function getStoredAppAccent(): AppAccentId {
  if (typeof window === "undefined") return "coral";
  try {
    const val = window.localStorage.getItem(APP_ACCENT_KEY) as AppAccentId | null;
    return val && val in APP_ACCENTS ? val : "coral";
  } catch {
    return "coral";
  }
}

export function applyAppAccentColor(id: AppAccentId) {
  if (typeof window === "undefined") return;
  const palette = APP_ACCENTS[id] || APP_ACCENTS.coral;
  try {
    window.localStorage.setItem(APP_ACCENT_KEY, palette.id);
    if (palette.id === "coral") {
      document.documentElement.style.removeProperty("--brand");
    } else {
      document.documentElement.style.setProperty("--brand", palette.oklch);
    }
  } catch {}
  emitUiPrefsChanged();
}

export function hydrateAppAccentOnBoot() {
  if (typeof window === "undefined") return;
  const stored = getStoredAppAccent();
  if (stored !== "coral") {
    document.documentElement.style.setProperty("--brand", APP_ACCENTS[stored].oklch);
  }
}

export function getStoredUiPreset(): UiPreset {
  if (typeof window === "undefined") return "minimalist";
  try {
    const val = window.localStorage.getItem(UI_PRESET_KEY);
    return val === "classic" ? "classic" : "minimalist";
  } catch {
    return "minimalist";
  }
}

export function applyUiPreset(preset: UiPreset) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(UI_PRESET_KEY, preset);
    if (preset === "classic") {
      window.localStorage.setItem(NAV_DESKTOP_KEY, "bottom_bar");
      window.localStorage.setItem(NAV_MOBILE_KEY, "bottom_bar");
      window.localStorage.setItem(TIMER_THEME_KEY, "classic");
      window.localStorage.setItem(STREAK_UI_KEY, "classic");
    } else {
      window.localStorage.setItem(NAV_DESKTOP_KEY, "topbar");
      window.localStorage.setItem(NAV_MOBILE_KEY, "floating_pill");
      window.localStorage.setItem(TIMER_THEME_KEY, "neon-eclipse");
      window.localStorage.setItem(STREAK_UI_KEY, "modern");
    }
  } catch {
    // ignore storage errors
  }
  emitUiPrefsChanged();
}

export function setUserDesktopNavMode(mode: "topbar" | "sidebar" | "classic_topbar" | "bottom_bar") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NAV_DESKTOP_KEY, mode);
  } catch {}
  emitUiPrefsChanged();
}

export function setUserMobileNavMode(mode: "bottom_bar" | "slidebar_drawer" | "floating_pill") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NAV_MOBILE_KEY, mode);
  } catch {}
  emitUiPrefsChanged();
}

export function setUserStreakUiVersion(version: "modern" | "classic") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STREAK_UI_KEY, version);
  } catch {}
  emitUiPrefsChanged();
}

export function setUserTimerTheme(themeId: TimerThemeId) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TIMER_THEME_KEY, themeId);
  } catch {}
  emitUiPrefsChanged();
}
