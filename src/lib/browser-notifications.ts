/**
 * Study Spark — Cross-Platform Browser & Out-of-App Notification Engine
 * 
 * Works reliably on:
 * - Desktop Chrome, Firefox, Edge, Safari (macOS & Windows)
 * - Android Chrome, Samsung Internet, and Android Installed PWA
 * - iOS Safari (iOS 16.4+ installed to Home Screen)
 * 
 * Uses ServiceWorkerRegistration.showNotification() for mobile compatibility,
 * falling back to new Notification() on desktop.
 */

export interface StudyNotificationOptions {
  title: string;
  body: string;
  tag?: string;
  icon?: string;
  badge?: string;
  url?: string;
  requireInteraction?: boolean;
  silent?: boolean;
}

const DEFAULT_ICON = "/brand/study-spark-icon.png";
const DEFAULT_BADGE = "/favicon.png";

/**
 * Checks if notifications are supported and permitted.
 */
export function getNotificationPermissionStatus(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

/**
 * Requests permission gracefully with user gesture.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  try {
    const res = await Notification.requestPermission();
    return res === "granted";
  } catch (err) {
    console.warn("[Notifications] Request permission failed:", err);
    return false;
  }
}

/**
 * Delivers an out-of-app notification via Service Worker or Desktop Notification API.
 */
export async function sendStudyNotification(options: StudyNotificationOptions): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") {
    return false;
  }

  const {
    title,
    body,
    tag = "spark-notification",
    icon = DEFAULT_ICON,
    badge = DEFAULT_BADGE,
    url = "/focus",
    silent = false,
  } = options;

  // 1. Try Service Worker first (Required on Android PWA & Chrome Mobile)
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          tag,
          icon,
          badge,
          data: { url },
          renotify: true,
          silent,
        } as any);
        return true;
      }
    } catch (swErr) {
      console.warn("[Notifications] SW showNotification failed, trying fallback:", swErr);
    }
  }

  // 2. Desktop Notification fallback
  try {
    const notif = new Notification(title, {
      body,
      tag,
      icon,
      badge,
      silent,
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    return true;
  } catch (err) {
    console.warn("[Notifications] Native Notification failed:", err);
    return false;
  }
}

/**
 * Tracks timer intervals and gently alerts users when running in background.
 */
const NOTIFIED_INTERVALS_KEY = "spark_timer_notified_intervals";

export function checkAndNotifyTimerInterval(elapsedSeconds: number, isPomo: boolean, subjectName: string) {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  // Only notify when tab is backgrounded / screen is locked to avoid distracting active view
  const isBackgrounded = document.visibilityState !== "visible";
  if (!isBackgrounded) return;

  const currentMinutes = Math.floor(elapsedSeconds / 60);

  let notifiedSet: number[] = [];
  try {
    notifiedSet = JSON.parse(sessionStorage.getItem(NOTIFIED_INTERVALS_KEY) || "[]");
  } catch {}

  const milestones = [
    { min: 30, title: "🔥 30 Minutes of Deep Work!", body: `Great pace in ${subjectName || "study"}. You are locked in — keep it going!` },
    { min: 60, title: "⚡ 1 Hour Completed!", body: `Incredible focus in ${subjectName || "study"}. Sip some water or take a deep stretch.` },
    { min: 90, title: "🎯 90-Minute Focus Milestone!", body: "Peak productivity achieved. Fantastic momentum today." },
    { min: 120, title: "🏆 2 Hours of Solid Study!", body: "Massive dedication! You are building formidable exam stamina." },
    { min: 180, title: "🌟 3 Hours of Deep Focus!", body: "Legendary discipline. Take a brief break when you reach a natural stopping point." },
    { min: 240, title: "👑 4 Hours Logged!", body: "Top 1% focus session today. Truly outstanding work." },
  ];

  for (const m of milestones) {
    if (currentMinutes >= m.min && !notifiedSet.includes(m.min)) {
      notifiedSet.push(m.min);
      try {
        sessionStorage.setItem(NOTIFIED_INTERVALS_KEY, JSON.stringify(notifiedSet));
      } catch {}

      void sendStudyNotification({
        title: m.title,
        body: m.body,
        tag: `spark-timer-milestone-${m.min}`,
        url: "/focus",
      });
      break;
    }
  }
}

/**
 * Clears interval notifications when timer stops or resets.
 */
export function resetTimerIntervalNotifications() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(NOTIFIED_INTERVALS_KEY);
  } catch {}
}

/**
 * Rare, non-intrusive major update or VIP feature highlight (max once every 30 days).
 */
export function maybeTriggerRareFeatureNotification(userName?: string) {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const PROMPT_KEY = "spark_notif_pro_spotlight_ts";
  const lastTs = parseInt(localStorage.getItem(PROMPT_KEY) || "0", 10);
  const now = Date.now();
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

  if (now - lastTs < THIRTY_DAYS_MS) {
    return; // Already notified recently
  }

  // Check if user has studied at least 2 sessions
  const sessionsCount = parseInt(localStorage.getItem("spark_completed_sessions_count") || "0", 10);
  if (sessionsCount < 2) return;

  localStorage.setItem(PROMPT_KEY, String(now));

  setTimeout(() => {
    void sendStudyNotification({
      title: "⚡ SparkX Pro Pass Spotlight",
      body: "71 NTA CBT Mocks, 10-Year PYQ Question Banks & Streak Saver Shields are ready for your prep.",
      tag: "spark-rare-feature",
      url: "/premium",
    });
  }, 10_000);
}
