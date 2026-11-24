/**
 * Peak Streak & Streak Shield System for Study Spark.
 *
 * Principles:
 * 1. Consecutive study days increment the streak.
 * 2. Exactly 1 Streak Saver is awarded upon reaching a 7-day streak milestone.
 * 3. Automatic shield protection: When a student misses a single day, an available
 *    shield is automatically consumed to bridge the gap and keep the streak alive.
 * 4. Google Play-style post-break recovery: If a student had no shield and streak broke yesterday,
 *    they can use an acquired Streak Saver to heal yesterday's gap and restore their run.
 * 5. Timezone-accurate calculations across midnight boundaries.
 */

export const SAVER_DAYS = 5;
export const MAX_SHIELDS = 3;

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

/** YYYY-MM-DD of an instant in a time zone. */
export function dayIn(instant: string | number | Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

/** Local date + HH:MM of an instant in a time zone. */
export function dayAndTimeIn(instant: string | number | Date, tz: string): { day: string; time: string } {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
  return { day: dayIn(instant, tz), time };
}

export const toNum = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
export const toDay = (num: number) => new Date(num * 86400000).toISOString().slice(0, 10);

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
  autoUsedShield?: boolean;
  canRecoverWithSaver?: boolean;
  brokenYesterdayDate?: string;
  streakBeforeBreak?: number;
};

export function computeStreak(
  days: string[],
  today: string,
  frozenDays: string[] = [],
  inventoryShields = 0,
): StreakResult {
  const sortedStudy = [...new Set(days)].map(toNum).sort((a, b) => a - b);
  const frozenSet = new Set(frozenDays.map(toNum));
  const t = toNum(today);

  let prev: number | null = null;
  let run = 0;
  let since = 0;
  let best = 0;
  let saves = 0;
  const savedDates: string[] = [...frozenDays];

  for (const d of sortedStudy) {
    if (prev === null) {
      run = 1;
      since = 1;
    } else if (d === prev + 1) {
      run++;
      since++;
    } else if (d === prev + 2 && (frozenSet.has(prev + 1) || since >= SAVER_DAYS)) {
      // 1 missed day bridged by explicit saver/freeze or earned saver
      run++;
      since = 1;
      saves++;
      const savedDate = toDay(prev + 1);
      if (!savedDates.includes(savedDate)) {
        savedDates.push(savedDate);
      }
    } else {
      // Break in streak
      run = 1;
      since = 1;
    }
    best = Math.max(best, run);
    prev = d;
  }

  // Calculate current status relative to today
  let current = 0;
  let status: StreakStatus = "broken";
  let autoUsedShield = false;
  let canRecoverWithSaver = false;
  let brokenYesterdayDate: string | undefined = undefined;
  let streakBeforeBreak: number | undefined = undefined;

  let currentShields = inventoryShields;

  if (prev === null) {
    current = 0;
    status = "broken";
  } else if (prev >= t) {
    // Studied today!
    current = run;
    status = "active_today";
  } else if (prev === t - 1) {
    // Studied yesterday, streak is at risk until a session is done today
    current = run;
    status = "at_risk";
  } else if (prev === t - 2) {
    // Missed yesterday (t - 1)
    const yesterdayDate = toDay(t - 1);
    if (frozenSet.has(t - 1) || savedDates.includes(yesterdayDate) || since >= SAVER_DAYS) {
      // Already covered by a streak saver or earned saver!
      current = run;
      status = "saved_yesterday";
      if (!savedDates.includes(yesterdayDate)) {
        savedDates.push(yesterdayDate);
        saves++;
      }
    } else if (currentShields > 0) {
      // AUTOMATICALLY USE STREAK SAVER to protect yesterday!
      currentShields = Math.max(0, currentShields - 1);
      saves++;
      savedDates.push(yesterdayDate);
      frozenSet.add(t - 1);
      current = run;
      status = "saved_yesterday";
      autoUsedShield = true;
    } else {
      // No shield available, streak broke yesterday, but can be recovered!
      current = 0;
      status = "broken";
      canRecoverWithSaver = true;
      brokenYesterdayDate = yesterdayDate;
      streakBeforeBreak = run;
    }
  } else {
    // Missed 2 or more days
    current = 0;
    status = "broken";
  }

  const progressToNext = current > 0 ? current % SAVER_DAYS : 0;
  const saverReady = current > 0 && progressToNext === 0;

  return {
    current,
    best: Math.max(best, current),
    saverReady,
    savedDays: savedDates.length,
    shieldsHeld: Math.min(MAX_SHIELDS, currentShields),
    maxShields: MAX_SHIELDS,
    progressToNext,
    savedDates,
    status,
    studiedToday: prev !== null && prev >= t,
    autoUsedShield,
    canRecoverWithSaver,
    brokenYesterdayDate,
    streakBeforeBreak,
  };
}

export function streakFromSessions(
  endedAts: string[],
  tz: string,
  now: Date = new Date(),
  frozenDays: string[] = [],
  inventoryShields = 0,
): StreakResult {
  return computeStreak(
    endedAts.map((e) => dayIn(e, tz)),
    dayIn(now, tz),
    frozenDays,
    inventoryShields,
  );
}
