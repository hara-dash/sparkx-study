/**
 * Shows a Monetag rewarded interstitial. Resolves true only when the ad finished.
 * Supports window.Monetag.showRewarded() or the zone function (window.show_<zone>) from Monetag's SDK tag.
 */
type AnyFn = (...a: unknown[]) => unknown;

export async function showRewardedAd(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown> & { Monetag?: Record<string, AnyFn> };
  const api = w.Monetag;
  const fn: AnyFn | undefined =
    api?.["showRewarded"] ?? api?.["showRewardedInterstitial"] ??
    (Object.keys(w).filter((k) => /^show_\d+$/.test(k)).map((k) => w[k] as AnyFn)[0]);
  if (typeof fn !== "function") return false;
  try {
    await fn.call(api ?? window);
    return true;
  } catch {
    return false;
  }
}
