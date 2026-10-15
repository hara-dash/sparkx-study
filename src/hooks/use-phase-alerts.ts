import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "studyspark-alerts";

/** Keeps the screen awake while active and returns a chime() for Pomodoro phase ends. */
export function usePhaseAlerts(active: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => { setEnabled(localStorage.getItem(KEY) !== "off"); }, []);

  useEffect(() => {
    if (!active) return;
    const take = async () => { try { lock.current = (await navigator.wakeLock?.request("screen")) ?? null; } catch { /* unsupported */ } };
    void take();
    const onVis = () => { if (document.visibilityState === "visible") void take(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock.current?.release().catch(() => {}); lock.current = null; };
  }, [active]);

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(KEY, next ? "on" : "off");
    if (next && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  }, [enabled]);

  const chime = useCallback((title: string) => {
    if (!enabled) return;
    try {
      const c = new AudioContext(); const o = c.createOscillator(); const g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9);
      o.start(); o.stop(c.currentTime + 0.9);
    } catch { /* no audio */ }
    navigator.vibrate?.([200, 100, 200]);
    if ("Notification" in window && Notification.permission === "granted") new Notification(title);
  }, [enabled]);

  return { chime, enabled, toggle };
}
