/**
 * Peak Streak & Streak Shield System for Study Spark.
 *
 * Principles:
 * 1. Consecutive study days increment the streak.
 * 2. Every 5 continuous study days mints +1 Streak Shield (up to 2 in vault).
 * 3. Monthly grace freezes and ad savers explicitly bridge missed days.
 * 4. Automatic shield protection: When a student misses a single day, an available
 *    shield is consumed to auto-protect the streak.
 * 5. Timezone-accurate calculations across midnight boundaries.
 */

export const SAVER_DAYS = 5;
export const MAX_SHIELDS = 2;

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

/** YYYY-MM-DD of an instant in a time zone. */
export function dayIn(instant: string | number | Date, tz: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

/** Local date + HH:MM of an instant in a time zone. */
export function dayAndTimeIn(instant: string | number | Date, tz: string) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
  return { day: dayIn(instant, tz), time };
}

const toNum = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
const toDay = (num: number) => new Date(num * 86400000).toISOString().slice(0, 10);

export type StreakStatus = "active_today" | "at_risk" | "saved_yesterday" | "broken";

export type StreakResult = {
  current: number;
  best: number;
  saverReady: boolean;
  savedDays: number;
  shieldsHeld: number;
  maxShields: number;
  progressToNext: number;
  savedDates: string[];
  status: StreakStatus;
  studiedToday: boolean;
};

export function computeStreak(
  days: string[],
  today: string,
  frozenDays: string[] = [],
): StreakResult {
  const sortedStudy = [...new Set(days)].map(toNum).sort((a, b) => a - b);
  const frozenSet = new Set(frozenDays.map(toNum));
  const t = toNum(today);

  let prev: number | null = null;
  let run = 0;
  let since = 0;
  let best = 0;
  let saves = 0;
  const savedDates: string[] = [];

  for (const d of sortedStudy) {
    if (prev === null) {
      run = 1;
      since = 1;
    } else if (d === prev + 1) {
      run++;
      since++;
    } else if (d === prev + 2 && (since >= SAVER_DAYS || frozenSet.has(prev + 1))) {
      // 1 missed day bridged by earned saver or explicit freeze
      run++;
      since = 1;
      saves++;
      savedDates.push(toDay(prev + 1));
    } else {
      // 2 or more missed days or gap without protection resets streak
      run = 1;
      since = 1;
    }
    best = Math.max(best, run);
    prev = d;
  }

  // Calculate current status relative to today
  let current = 0;
  let status: StreakStatus = "broken";

  if (prev === null) {
    current = 0;
    status = "broken";
  } else if (prev >= t) {
    current = run;
    status = "active_today";
  } else if (prev === t - 1) {
    current = run;
    status = "at_risk"; // Studied yesterday, requires session today before midnight
  } else if (prev === t - 2 && (since >= SAVER_DAYS || frozenSet.has(t - 1))) {
    current = run;
    status = "saved_yesterday"; // Missed yesterday, but Shield protected it
  } else {
    current = 0;
    status = "broken";
  }

  const saverReady = current > 0 && since >= SAVER_DAYS;
  const progressToNext = current > 0 ? since % SAVER_DAYS : 0;
  const shieldsHeld = Math.min(
    MAX_SHIELDS,
    (saverReady ? 1 : 0) + (frozenSet.size > 0 ? 1 : 0),
  );

  return {
    current,
    best,
    saverReady,
    savedDays: saves,
    shieldsHeld,
    maxShields: MAX_SHIELDS,
    progressToNext,
    savedDates,
    status,
    studiedToday: prev !== null && prev >= t,
  };
}

export function streakFromSessions(
  endedAts: string[],
  tz: string,
  now: Date = new Date(),
  frozenDays: string[] = [],
) {
  return computeStreak(
    endedAts.map((e) => dayIn(e, tz)),
    dayIn(now, tz),
    frozenDays,
  );
}
