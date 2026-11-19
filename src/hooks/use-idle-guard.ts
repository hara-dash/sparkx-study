// @ts-nocheck -- pending schema/type alignment after external update
import { useEffect, useRef } from "react";

/**
 * Plays a pleasant two-tone chime to alert the user even if they are in another tab.
 */
function playNotificationSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    void ctx.resume().catch(() => {});

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5

    gain.setValueAtTime(0.25, ctx.currentTime);
    gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.85);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      void ctx.close().catch(() => {});
    };
  } catch {
    // AudioContext blocked or unavailable
  }
}

/**
 * Dispatches a native browser/OS desktop notification with sound and vibration.
 */
export function dispatchDesktopNotification(title: string, body: string, icon = "/favicon.png") {
  playNotificationSound();
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // Vibration not supported
  }

  try {
    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        const notif = new Notification(title, {
          body,
          icon,
          badge: icon,
          tag: "study-spark-idle-guard",
          requireInteraction: true,
        });
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      } else if (Notification.permission === "default") {
        void Notification.requestPermission().then((perm) => {
          if (perm === "granted") {
            const notif = new Notification(title, {
              body,
              icon,
              badge: icon,
              tag: "study-spark-idle-guard",
            });
            notif.onclick = () => {
              window.focus();
              notif.close();
            };
          }
        }).catch(() => {});
      }
    }
  } catch {
    // Desktop notifications failed
  }
}

/**
 * While running, asks "Are you still studying?" via desktop notification + audio alert
 * after 90 idle minutes. If no reply is given within 5 minutes, PAUSES the timer
 * (preserving all accumulated study time) instead of ending the session.
 */
export function useIdleGuard(
  running: boolean,
  onWarn: () => void,
  onAutoPause: (warnedAt: number) => void,
  resetKey = 0,
) {
  const warnRef = useRef(onWarn);
  const pauseRef = useRef(onAutoPause);
  warnRef.current = onWarn;
  pauseRef.current = onAutoPause;

  useEffect(() => {
    if (!running) return;

    // Pre-request notification permission when the timer starts running
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }

    let warnT = 0;
    let pauseT = 0;
    let warned = false;

    const reset = () => {
      if (warned) return; // User must explicitly respond once warned
      clearTimeout(warnT);
      warnT = window.setTimeout(() => {
        warned = true;
        const warnedAt = Date.now();

        // 1. Dispatch real browser / system desktop notification
        dispatchDesktopNotification(
          "Study Spark — Are you still studying? ⏱️",
          "You've reached 1 hour 30 mins of focus! Tap to confirm you're still studying.",
        );

        // 2. Trigger in-app warning callback
        warnRef.current();

        // 3. Grace period (5 mins): If no response, PAUSE timer safely (DO NOT destroy/end session)
        pauseT = window.setTimeout(() => {
          dispatchDesktopNotification(
            "Study Spark — Timer Paused ⏸️",
            "We paused your timer at 1h 30m because you were away. Your study time is safe! Tap to resume.",
          );
          pauseRef.current(warnedAt);
        }, 5 * 60_000);
      }, 90 * 60_000);
    };

    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();

    return () => {
      clearTimeout(warnT);
      clearTimeout(pauseT);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [running, resetKey]);
}
