const SW_PATH = "/sw.js";

function isRefusedContext(): boolean {
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }

  const h = window.location.hostname;
  const previewHostPatterns = [
    /^id-preview--/i,
    /^preview--/i,
    /(^|\.)preview\./i,
    /(^|\.)preview--/i,
    /(^|\.)id-preview--/i,
    /\.(lovableproject|lovableproject-dev)\.com$/i,
    /\.beta\.lovable\.dev$/i,
    /^ais-(dev|pre)-.*\.run\.app$/i,
  ];

  if (previewHostPatterns.some((pattern) => pattern.test(h))) return true;

  const blocked = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
  if (blocked.some((d) => h === d || h.endsWith(`.${d}`))) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

async function unregisterAppWorkers() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    regs
      .filter((r) => (r.active ?? r.installing ?? r.waiting)?.scriptURL.endsWith(SW_PATH))
      .map((r) => r.unregister()),
  );
}

/** The only place the app service worker is registered. */
export async function setupServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    if (isRefusedContext()) {
      await unregisterAppWorkers();
      return;
    }
    await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
  } catch (e) {
    console.warn("Service worker setup failed", e);
  }
}
