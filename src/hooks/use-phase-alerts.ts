import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "studyspark-alerts";

/** Keeps the screen awake while active and returns a chime() for Pomodoro phase ends. */
export function usePhaseAlerts(active: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null);
  const ac = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => { setEnabled(localStorage.getItem(KEY) !== "off"); }, []);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const take = async () => { try {
      if (document.visibilityState !== "visible" || (lock.current && !lock.current.released)) return;
      const next = (await navigator.wakeLock?.request("screen")) ?? null;
      if (cancelled) { void next?.release().catch(() => {}); return; }
      lock.current = next;
    } catch { /* unsupported */ } };
    void take();
    const onVis = () => { if (document.visibilityState === "visible") void take(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelled = true; document.removeEventListener("visibilitychange", onVis); lock.current?.release().catch(() => {}); lock.current = null; };
  }, [active]);

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(KEY, next ? "on" : "off");
    if (next && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  }, [enabled]);

  const ask = useCallback(() => {
    if (!enabled) return;
    try { const c = (ac.current ??= new AudioContext()); void c.resume().catch(() => {}); } catch { /* no audio */ }
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission().catch(() => {});
  }, [enabled]);

  useEffect(() => () => { void ac.current?.close().catch(() => {}); ac.current = null; }, []);

  const chime = useCallback((title: string) => {
    if (!enabled) return;
    try {
      const c = (ac.current ??= new AudioContext()); void c.resume().catch(() => {});
      const o = c.createOscillator(); const g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9);
      o.start(); o.stop(c.currentTime + 0.9);
      o.onended = () => { o.disconnect(); g.disconnect(); };
    } catch { /* no audio */ }
    try { navigator.vibrate?.([200, 100, 200]); } catch { /* unavailable */ }
    try { if ("Notification" in window && Notification.permission === "granted") new Notification(title); } catch { /* mobile may require push */ }
  }, [enabled]);

  return { chime, enabled, toggle, ask };
}
