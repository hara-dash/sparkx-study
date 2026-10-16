import { useEffect, useRef } from "react";

/** While running, warn after 90 min without interaction; auto-end 5 min after the warning. */
export function useIdleGuard(
  running: boolean,
  onWarn: () => void,
  onAutoEnd: (warnedAt: number) => void,
  resetKey = 0,
) {
  const warnRef = useRef(onWarn);
  const endRef = useRef(onAutoEnd);
  warnRef.current = onWarn;
  endRef.current = onAutoEnd;
  useEffect(() => {
    if (!running) return;
    let warnT = 0;
    let endT = 0;
    let warned = false;
    const reset = () => {
      if (warned) return; // only the dialog's "Still studying" clears a warning
      clearTimeout(warnT);
      warnT = window.setTimeout(() => {
        warned = true;
        const warnedAt = Date.now();
        warnRef.current();
        endT = window.setTimeout(() => endRef.current(warnedAt), 5 * 60_000);
      }, 90 * 60_000);
    };
    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(warnT);
      clearTimeout(endT);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [running, resetKey]);
}
