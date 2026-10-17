/**
 * Opens Monetag's Direct SmartLink and resolves once the user returns.
 * This is a redirect-based ad flow, not an in-page SDK.
 */
const MONETAG_DIRECT_LINK = "https://uplcm.com/4/12051930";

export async function showRewardedAd(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const popup = window.open(MONETAG_DIRECT_LINK, "_blank", "noopener,noreferrer");
  if (!popup) return false;

  return await new Promise<boolean>((resolve) => {
    const startedAt = Date.now();
    const timeoutMs = 90_000;
    let settled = false;

    const cleanup = () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };

    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const onVisibility = () => {
      if (!document.hidden) {
        finish(true);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    const timer = window.setInterval(() => {
      if (popup.closed) {
        finish(true);
        return;
      }

      if (Date.now() - startedAt > timeoutMs) {
        finish(false);
      }
    }, 500);
  });
}
