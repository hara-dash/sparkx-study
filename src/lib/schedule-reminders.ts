import { dispatchDesktopNotification } from "@/hooks/use-idle-guard";
import { UnifiedScheduleItem, getScheduleUserSettings } from "./study-schedule";

const NOTIFIED_ITEMS_KEY = "spark_reminders_notified_set";
const MORNING_BRIEF_DATE_KEY = "spark_morning_brief_date";
const EVENING_STREAK_DATE_KEY = "spark_evening_streak_alert_date";

function getNotifiedSet(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(NOTIFIED_ITEMS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function markNotified(id: string) {
  if (typeof window === "undefined") return;
  const set = getNotifiedSet();
  set.add(id);
  sessionStorage.setItem(NOTIFIED_ITEMS_KEY, JSON.stringify(Array.from(set)));
}

/**
 * Checks all upcoming schedule items and fires timed notifications & sound chimes.
 */
export function checkScheduleReminders(
  items: UnifiedScheduleItem[],
  streakStatus?: "active_today" | "at_risk" | "saved_yesterday" | "broken"
) {
  if (typeof window === "undefined") return;
  const settings = getScheduleUserSettings();
  if (!settings.remindersEnabled) return;

  const now = Date.now();
  const todayStr = new Date().toISOString().slice(0, 10);
  const notified = getNotifiedSet();

  // 1. Pre-Session Reminders (e.g., 15 minutes before scheduled start)
  const windowMs = settings.preSessionReminderMinutes * 60_000;

  for (const item of items) {
    if (!item.startTime || item.completed) continue;
    const startMs = new Date(item.startTime).getTime();
    if (isNaN(startMs)) continue;

    const diff = startMs - now;
    // If starting in (0, windowMs] and hasn't notified yet
    if (diff > 0 && diff <= windowMs && !notified.has(item.id)) {
      markNotified(item.id);
      const minutesLeft = Math.max(1, Math.round(diff / 60_000));
      dispatchDesktopNotification(
        `📚 Study Session in ${minutesLeft}m`,
        `Upcoming: "${item.title}". Tap to enter deep focus mode.`,
        "/favicon.png"
      );
    }
  }

  // 2. Morning Briefing (Between 6 AM and 10 AM)
  const hour = new Date().getHours();
  if (settings.morningBriefing && hour >= 6 && hour < 10) {
    const lastBriefDate = localStorage.getItem(MORNING_BRIEF_DATE_KEY);
    if (lastBriefDate !== todayStr) {
      localStorage.setItem(MORNING_BRIEF_DATE_KEY, todayStr);
      // Count today's items
      const todayItems = items.filter((it) => {
        if (it.startTime) return it.startTime.startsWith(todayStr);
        if (it.dueDate) return it.dueDate.startsWith(todayStr);
        return false;
      });

      if (todayItems.length > 0) {
        dispatchDesktopNotification(
          "🌅 Good Morning Scholar!",
          `You have ${todayItems.length} study block${todayItems.length === 1 ? "" : "s"} scheduled for today. Ready to build momentum?`,
          "/favicon.png"
        );
      }
    }
  }

  // 3. Evening Streak Protection Alert (Between 8 PM and 11 PM if streak is at risk)
  if (settings.streakProtectionAlert && hour >= 20 && hour < 23) {
    const lastStreakAlert = localStorage.getItem(EVENING_STREAK_DATE_KEY);
    if (lastStreakAlert !== todayStr && streakStatus === "at_risk") {
      localStorage.setItem(EVENING_STREAK_DATE_KEY, todayStr);
      dispatchDesktopNotification(
        "🔥 Protect Your Daily Study Streak!",
        "You haven't logged a study session today yet. Complete a quick focus session to keep your streak alive!",
        "/favicon.png"
      );
    }
  }
}
