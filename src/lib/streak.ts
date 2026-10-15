/**
 * Reference implementation of the streak rule used by the my_stats() database function.
 * Keep both in sync: consecutive study days count; once 5+ days have passed since the last
 * save, ONE missed day is bridged by the streak saver and the saver has to be re-earned.
 */
export const SAVER_DAYS = 5;

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

/** YYYY-MM-DD of an instant in a time zone. */
export function dayIn(instant: string | number | Date, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(instant));
}

/** Local date + HH:MM of an instant in a time zone. */
export function dayAndTimeIn(instant: string | number | Date, tz: string) {
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(instant));
  return { day: dayIn(instant, tz), time };
}

const toNum = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);

export type StreakResult = { current: number; best: number; saverReady: boolean; savedDays: number };

export function computeStreak(days: string[], today: string): StreakResult {
  const sorted = [...new Set(days)].map(toNum).sort((a, b) => a - b);
  const t = toNum(today);
  let prev: number | null = null, run = 0, since = 0, best = 0, saves = 0;
  for (const d of sorted) {
    if (prev === null) { run = 1; since = 1; }
    else if (d === prev + 1) { run++; since++; }
    else if (d === prev + 2 && since >= SAVER_DAYS) { run++; since = 1; saves++; }
    else { run = 1; since = 1; }
    best = Math.max(best, run);
    prev = d;
  }
  const current = prev === null ? 0 : prev >= t - 1 ? run : prev === t - 2 && since >= SAVER_DAYS ? run : 0;
  return { current, best, saverReady: current > 0 && since >= SAVER_DAYS, savedDays: saves };
}

export function streakFromSessions(endedAts: string[], tz: string, now: Date = new Date()) {
  return computeStreak(endedAts.map((e) => dayIn(e, tz)), dayIn(now, tz));
}
