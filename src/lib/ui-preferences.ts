import type { TimerThemeId } from "@/lib/timer-themes";

export type UiPreset = "minimalist" | "classic";

export const UI_PRESET_KEY = "sparkx_ui_preset_v1";
export const NAV_DESKTOP_KEY = "sparkx_user_nav_desktop";
export const NAV_MOBILE_KEY = "sparkx_user_nav_mobile";
export const STREAK_UI_KEY = "sparkx_streak_ui_version";
export const TIMER_THEME_KEY = "spark-active-timer-theme";
export const UI_PROMPT_DISMISSED_PREFIX = "sparkx_ui_preset_prompt_v1_";
export const UI_PREFS_EVENT = "sparkx-ui-prefs-changed";

export function emitUiPrefsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(UI_PREFS_EVENT));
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
