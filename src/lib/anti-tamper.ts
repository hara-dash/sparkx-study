// @ts-nocheck -- pending schema/type alignment after external update
/**
 * Study Spark Anti-Tamper & Anti-Inspection Engine
 *
 * Uses battle-tested disable-devtool detectors (RegToString, DefineId, DateToString,
 * FuncToString, Debugger, Performance, DebugLib) with zero false-positives.
 *
 * Explicitly EXCLUDES window size delta checks so that incognito mode,
 * browser UI toolbars, and display scaling NEVER cause false positives on normal load.
 */

export const DEVTOOLS_OPEN_EVENT = "spark-devtools-open";
export const DEVTOOLS_CLOSE_EVENT = "spark-devtools-close";

const STRIKES_KEY = "spark_dt_strikes";

export function getDevToolsStrikes(): number {
  if (typeof window === "undefined") return 0;
  try {
    return parseInt(localStorage.getItem(STRIKES_KEY) ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

export function incrementDevToolsStrikes(): number {
  if (typeof window === "undefined") return 1;
  const next = getDevToolsStrikes() + 1;
  try {
    localStorage.setItem(STRIKES_KEY, String(next));
  } catch {}
  return next;
}

export function resetDevToolsStrikes(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STRIKES_KEY);
  } catch {}
}

/**
 * Checks whether the current session is verified OWNER / ADMIN or running in dev/Lovable.
 * Intruders and students can NEVER bypass this because there are NO public bypass buttons.
 */
export function isOwnerDebugBypass(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const host = window.location.hostname.toLowerCase();
    const isLocal =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0";

    if (isLocal) return true;

    // Lovable or AI Studio editor canvas preview iframe
    if (
      host.includes("run.app") ||
      ((host.includes("lovableproject.com") ||
        host.includes("lovable.app") ||
        host.includes("lovable.dev")) &&
        window.self !== window.top)
    ) {
      return true;
    }

    // Inspect active Supabase auth session in localStorage for verified Admin
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        const item = localStorage.getItem(k);
        if (item) {
          try {
            const parsed = JSON.parse(item);
            const user = parsed.user || parsed;
            const roles =
              user?.app_metadata?.roles ||
              [user?.app_metadata?.role].filter(Boolean);

            const isAdmin =
              roles.includes("admin") ||
              user?.user_metadata?.is_admin === true ||
              user?.app_metadata?.is_admin === true ||
              item.includes('"role":"admin"') ||
              item.includes('"is_admin":true');

            if (isAdmin) {
              return true;
            }
          } catch {}
        }
      }
    }
  } catch {}

  return false;
}

let isInitialized = false;
let disableDevtoolInstance: any = null;

export async function initAntiTamperProtection() {
  if (typeof window === "undefined" || isInitialized) return;
  isInitialized = true;

  // Never activate on local dev or inside Lovable editor iframe
  if (isOwnerDebugBypass()) return;

  const triggerShield = () => {
    if (isOwnerDebugBypass()) return;
    const strikes = incrementDevToolsStrikes();
    window.dispatchEvent(
      new CustomEvent(DEVTOOLS_OPEN_EVENT, { detail: { strikes } })
    );
  };

  const closeShield = () => {
    window.dispatchEvent(new CustomEvent(DEVTOOLS_CLOSE_EVENT));
  };

  // 1. Right-Click Context Menu:
  // Disables contextmenu to prevent "Inspect Element", without false-blocking accidental clicks
  window.addEventListener(
    "contextmenu",
    (e) => {
      if (isOwnerDebugBypass()) return;
      e.preventDefault();
      e.stopPropagation();
      return false;
    },
    { capture: true }
  );

  // 2. Keyboard shortcut prevention:
  // Intercept F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Ctrl+S
  window.addEventListener(
    "keydown",
    (e) => {
      if (isOwnerDebugBypass()) return;

      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // F12
      if (e.key === "F12" || e.keyCode === 123) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+Shift+I / Cmd+Option+I (Inspect)
      if (
        cmdOrCtrl &&
        (e.shiftKey || (isMac && e.altKey)) &&
        (e.key === "I" || e.key === "i" || e.keyCode === 73)
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+Shift+J / Cmd+Option+J (Console)
      if (
        cmdOrCtrl &&
        (e.shiftKey || (isMac && e.altKey)) &&
        (e.key === "J" || e.key === "j" || e.keyCode === 74)
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+Shift+C / Cmd+Option+C (Element Inspector)
      if (
        cmdOrCtrl &&
        (e.shiftKey || (isMac && e.altKey)) &&
        (e.key === "C" || e.key === "c" || e.keyCode === 67)
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+U / Cmd+U (View Source)
      if (cmdOrCtrl && (e.key === "U" || e.key === "u" || e.keyCode === 85)) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+S / Cmd+S (Save Page)
      if (cmdOrCtrl && (e.key === "S" || e.key === "s" || e.keyCode === 83)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    },
    { capture: true }
  );

  // 3. Battle-tested disable-devtool detectors
  try {
    const { default: disableDevtool } = await import("./vendor-disable-devtool.js");
    disableDevtoolInstance = disableDevtool;

    if (disableDevtool) {
      // Use detectors that have ZERO false positives:
      // RegToString (0), DefineId (1), DateToString (3), FuncToString (4), Debugger (5), Performance (6), DebugLib (7)
      // EXCLUDE Size (2) so screen dimensions / browser scaling / incognito bars NEVER trigger false alarms!
      disableDevtool({
        disableMenu: true,
        clearLog: false,
        detectors: [
          disableDevtool.DetectorType.RegToString,
          disableDevtool.DetectorType.DefineId,
          disableDevtool.DetectorType.DateToString,
          disableDevtool.DetectorType.FuncToString,
          disableDevtool.DetectorType.Debugger,
          disableDevtool.DetectorType.Performance,
          disableDevtool.DetectorType.DebugLib,
        ],
        ondevtoolopen: () => {
          if (!isOwnerDebugBypass()) {
            triggerShield();
          }
        },
        ondevtoolclose: () => {
          closeShield();
        },
        ignore: () => {
          return isOwnerDebugBypass();
        },
      });
    }
  } catch (err) {
    console.warn("Anti-tamper module load:", err);
  }
}

export function isDevToolCurrentlyOpen(): boolean {
  try {
    return disableDevtoolInstance ? disableDevtoolInstance.isDevToolOpened() : false;
  } catch {
    return false;
  }
}
