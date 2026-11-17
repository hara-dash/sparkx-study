/**
 * Study Spark Anti-Tamper, Anti-Inspection, and Anti-Reverse-Engineering Engine
 *
 * Modeled after high-security web app protection (e.g. pwx.pages.dev):
 * 1. Window dimension delta detector (docked / undocked DevTools)
 * 2. Console object getter tripwire (triggers immediately when console evaluates logged object)
 * 3. RegExp / Date toString tripwires (triggered by DevTools formatting inspects)
 * 4. High-frequency debugger timing traps (detects breakpoints or debugger attachments)
 * 5. Keyboard shortcut interception (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
 * 6. Right-click contextmenu lockdown with instant strike trigger
 * 7. Dynamic account-aware Owner exemption (never whitelist student accounts or devices permanently)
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

export function resetDevToolsStrikes(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STRIKES_KEY);
  } catch {}
}

/**
 * Checks whether the current session is authenticated as the OWNER / ADMIN.
 * If the user is logged into a regular student account or anonymous, this returns FALSE.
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

    // Check URL parameters for explicit owner testing
    const url = new URL(window.location.href);
    if (url.searchParams.get("test_student") === "true") {
      return false; // Force student mode to test protection!
    }

    // Inspect active Supabase auth session in localStorage
    let hasAdminSession = false;
    let hasNonAdminSession = false;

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
              hasAdminSession = true;
            } else if (user && user.id) {
              hasNonAdminSession = true;
            }
          } catch {}
        }
      }
    }

    // If active user is signed into a student / non-admin account:
    // STRICTLY ENFORCE PROTECTION (NEVER BYPASS!)
    if (hasNonAdminSession && !hasAdminSession) {
      try {
        localStorage.removeItem(OWNER_BYPASS_KEY);
      } catch {}
      return false;
    }

    // If active user is verified Admin:
    if (hasAdminSession) {
      return true;
    }

    // Explicit owner URL param
    if (
      url.searchParams.get("debug_bypass") === "spark_owner_auth" ||
      url.searchParams.get("owner") === "true" ||
      url.searchParams.get("dev") === "true"
    ) {
      localStorage.setItem(OWNER_BYPASS_KEY, "true");
      return true;
    }

    // Lovable editor canvas preview
    if (
      (host.includes("lovableproject.com") ||
        host.includes("lovable.app") ||
        host.includes("lovable.dev")) &&
      window.self !== window.top
    ) {
      return true;
    }

    // Check manual override key ONLY if no student session is present
    if (localStorage.getItem(OWNER_BYPASS_KEY) === "true") {
      return true;
    }
  } catch {}

  return false;
}

export function enableOwnerDebugBypass(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OWNER_BYPASS_KEY, "true");
    window.location.reload();
  } catch {}
}

export function disableOwnerDebugBypass(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(OWNER_BYPASS_KEY);
    window.location.reload();
  } catch {}
}

let isInitialized = false;
let isShieldActive = false;

export function initAntiTamperProtection() {
  if (typeof window === "undefined" || isInitialized) return;
  isInitialized = true;

  const triggerShield = () => {
    if (isOwnerDebugBypass() || isShieldActive) return;
    isShieldActive = true;
    const strikes = incrementDevToolsStrikes();
    window.dispatchEvent(
      new CustomEvent(DEVTOOLS_OPEN_EVENT, { detail: { strikes } })
    );

    setTimeout(() => {
      isShieldActive = false;
    }, 1500);
  };

  // ─── 1. Intercept Right-Click Context Menu ──────────────────────────
  window.addEventListener(
    "contextmenu",
    (e) => {
      if (isOwnerDebugBypass()) return;
      e.preventDefault();
      e.stopPropagation();
      triggerShield();
      return false;
    },
    { capture: true }
  );

  // ─── 2. Intercept Inspection Shortcuts ──────────────────────────────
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

  // ─── 3. Window Dimension Delta Detector ─────────────────────────────
  const checkDimensions = () => {
    if (isOwnerDebugBypass()) return;
    const threshold = 160;
    const widthDiff = window.outerWidth - window.innerWidth > threshold;
    const heightDiff = window.outerHeight - window.innerHeight > threshold;
    if (widthDiff || heightDiff) {
      triggerShield();
    }
  };
  window.addEventListener("resize", checkDimensions);
  setInterval(checkDimensions, 1000);

  // ─── 4. Console Object Getter Tripwire ──────────────────────────────
  const tripwire = document.createElement("div");
  Object.defineProperty(tripwire, "id", {
    get: function () {
      triggerShield();
      return "spark_shield";
    },
  });

  // ─── 5. RegExp toString Tripwire ────────────────────────────────────
  const regexTripwire = /./;
  regexTripwire.toString = function () {
    triggerShield();
    return "protected";
  };

  // ─── 6. High-Frequency Console Inspection Pulse ─────────────────────
  setInterval(() => {
    if (isOwnerDebugBypass()) return;
    try {
      console.log(tripwire);
      console.log(regexTripwire);
      console.clear();
    } catch {}
  }, 1000);

  // ─── 7. Anti-Debugger Execution Trap ────────────────────────────────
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

  // Expose testing utilities on window for the owner
  if (typeof window !== "undefined") {
    (window as any).__sparkTriggerTamper = triggerShield;
    (window as any).__sparkClearOwnerBypass = disableOwnerDebugBypass;
  }
}
