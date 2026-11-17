/**
 * Study Spark Anti-Tamper, Anti-Inspection, and Anti-Reverse-Engineering Shield
 *
 * Prevents inspection, devtools tampering, code scraping, and unauthorized cloning.
 * Includes multiple detection layers:
 * 1. disable-devtool engine (detectors 0-7)
 * 2. Keyboard shortcut interceptions (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
 * 3. Right-click contextmenu lockdown
 * 4. Timing-based debugger execution traps
 * 5. Strike tracking and full-screen middle-finger enforcement
 */

export const DEVTOOLS_OPEN_EVENT = "spark-devtools-open";
const STRIKES_KEY = "spark_dt_strikes";
const OWNER_BYPASS_KEY = "spark_owner_debug_bypass";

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

export function isOwnerDebugBypass(): boolean {
  if (typeof window === "undefined") return false;
  try {
    // Check local storage or url param
    if (localStorage.getItem(OWNER_BYPASS_KEY) === "true") return true;
    const url = new URL(window.location.href);
    if (url.searchParams.get("debug_bypass") === "spark_owner_auth") {
      localStorage.setItem(OWNER_BYPASS_KEY, "true");
      return true;
    }
  } catch {}
  return false;
}

let isInitialized = false;

export function initAntiTamperProtection() {
  if (typeof window === "undefined" || isInitialized) return;
  isInitialized = true;

  if (isOwnerDebugBypass()) {
    console.info("👑 Study Spark: Owner Debug Bypass Active");
    return;
  }

  const triggerShield = () => {
    if (isOwnerDebugBypass()) return;
    const strikes = incrementDevToolsStrikes();
    window.dispatchEvent(
      new CustomEvent(DEVTOOLS_OPEN_EVENT, { detail: { strikes } })
    );
  };

  // 1. Block right-click context menu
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

  // 2. Block inspection and source viewing shortcuts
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
      if (cmdOrCtrl && (e.shiftKey || (isMac && e.altKey)) && (e.key === "I" || e.key === "i" || e.keyCode === 73)) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+Shift+J / Cmd+Option+J (Console)
      if (cmdOrCtrl && (e.shiftKey || (isMac && e.altKey)) && (e.key === "J" || e.key === "j" || e.keyCode === 74)) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+Shift+C / Cmd+Option+C (Element inspector)
      if (cmdOrCtrl && (e.shiftKey || (isMac && e.altKey)) && (e.key === "C" || e.key === "c" || e.keyCode === 67)) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+U / Cmd+U (View source)
      if (cmdOrCtrl && (e.key === "U" || e.key === "u" || e.keyCode === 85)) {
        e.preventDefault();
        e.stopPropagation();
        triggerShield();
        return false;
      }

      // Ctrl+S / Cmd+S (Save page)
      if (cmdOrCtrl && (e.key === "S" || e.key === "s" || e.keyCode === 83)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    },
    { capture: true }
  );

  // 3. Dynamic anti-debugger timing tripwire (immune to bundler dead-code drops)
  try {
    const checkDebugger = Function(`
      const start = performance.now();
      debugger;
      const delta = performance.now() - start;
      return delta > 100;
    `);

    setInterval(() => {
      if (isOwnerDebugBypass()) return;
      try {
        if (checkDebugger()) {
          triggerShield();
        }
      } catch {}
    }, 1200);
  } catch {}

  // 4. Load disable-devtool detector library dynamically
  import("disable-devtool")
    .then((mod) => {
      const DisableDevtool = (mod as any).default || mod;
      if (typeof DisableDevtool === "function") {
        DisableDevtool({
          disableMenu: true,
          clearLog: true,
          detectors: [0, 1, 2, 3, 4, 5, 6, 7],
          ondevtoolopen: () => {
            triggerShield();
          },
        });
      }
    })
    .catch(() => {});
}
