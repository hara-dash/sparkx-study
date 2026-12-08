import { useEffect, useRef } from "react";

const LAST_ACTIVE_KEY = "spark-idle-last-active";
const WARNED_AT_KEY = "spark-idle-warned-at";
const IDLE_WARN_MS = 60 * 60_000; // 60 minutes of zero interaction
const GRACE_MS = 5 * 60_000; // 5 minutes to respond before auto-pause

/**
 * Plays a pleasant two-tone chime to alert the user even if they are in another tab.
 */
function playNotificationSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    void ctx.resume().catch(() => {});

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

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
        void Notification.requestPermission()
          .then((perm) => {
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
          })
          .catch(() => {});
      }
    }
  } catch {
    // Desktop notifications failed
  }
}

function readNum(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function writeNum(key: string, val: number | null) {
  try {
    if (val === null) localStorage.removeItem(key);
    else localStorage.setItem(key, String(val));
  } catch {}
}

/**
 * Wall-clock idle guard:
 * Tracks last interaction timestamp in localStorage so backgrounded tabs, mobile screen locks,
 * and route changes never reset or miss the "Are you still studying?" check.
 * After 60 idle minutes, triggers warning + sound + desktop notification.
 * If no response within 5 minutes, safely pauses the timer (preserving studied time).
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
    if (!running) {
      writeNum(LAST_ACTIVE_KEY, null);
      writeNum(WARNED_AT_KEY, null);
      return;
    }

    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }

    // Initialize or refresh on explicit start/resume/confirm (resetKey change)
    if (!readNum(LAST_ACTIVE_KEY) || resetKey > 0) {
      writeNum(LAST_ACTIVE_KEY, Date.now());
      writeNum(WARNED_AT_KEY, null);
    }

    let warned = readNum(WARNED_AT_KEY) !== null;
    let paused = false;

    const markActive = () => {
      if (warned || paused) return;
      writeNum(LAST_ACTIVE_KEY, Date.now());
    };

    const checkIdle = () => {
      if (paused) return;
      const now = Date.now();
      const warnedAt = readNum(WARNED_AT_KEY);
      if (warnedAt !== null) {
        warned = true;
        if (now - warnedAt >= GRACE_MS) {
          paused = true;
          writeNum(LAST_ACTIVE_KEY, null);
          writeNum(WARNED_AT_KEY, null);
          dispatchDesktopNotification(
            "Study SparkX — Timer Paused ⏸️",
            "We paused your timer because you stepped away. Your studied time is safe! Tap to resume.",
          );
          pauseRef.current(warnedAt);
        }
        return;
      }

      const lastActive = readNum(LAST_ACTIVE_KEY) ?? now;
      if (now - lastActive >= IDLE_WARN_MS) {
        warned = true;
        writeNum(WARNED_AT_KEY, now);
        dispatchDesktopNotification(
          "Study SparkX — Are you still studying? ⏱️",
          "No activity detected for 60 minutes. Tap to confirm you're still studying!",
        );
        warnRef.current();
      }
    };

    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, markActive, { passive: true }));
    window.addEventListener("focus", checkIdle);
    window.addEventListener("pageshow", checkIdle);
    document.addEventListener("visibilitychange", checkIdle);

    const interval = window.setInterval(checkIdle, 10_000);
    checkIdle();

    return () => {
      window.clearInterval(interval);
      evs.forEach((e) => window.removeEventListener(e, markActive));
      window.removeEventListener("focus", checkIdle);
      window.removeEventListener("pageshow", checkIdle);
      document.removeEventListener("visibilitychange", checkIdle);
    };
  }, [running, resetKey]);
}
