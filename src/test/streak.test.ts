import { describe, expect, it } from "vitest";
import { computeStreak, streakFromSessions } from "@/lib/streak";

const day = (offset: number) => new Date(Date.UTC(2026, 9, 15 + offset)).toISOString().slice(0, 10);
const today = day(0);

describe("streak rules", () => {
  it("a missed day breaks a streak shorter than 7 days", () => {
    expect(computeStreak([day(-5), day(-4), day(-3), day(-1), day(0)], today).current).toBe(2);
  });

  it("the streak saver bridges one missed day after a 7-day streak", () => {
    const r = computeStreak([day(-9), day(-8), day(-7), day(-6), day(-5), day(-4), day(-3), day(-1), day(0)], today);
    expect(r.current).toBe(10); // the saved day counts toward the streak
    expect(r.savedDays).toBe(1);
  });

  it("two missed days in a row always break the streak", () => {
    expect(computeStreak([day(-8), day(-7), day(-6), day(-5), day(-4), day(-1)], today).current).toBe(1);
  });

  it("a held streak saver automatically covers yesterday being missed", () => {
    const run = [day(-8), day(-7), day(-6), day(-5), day(-4), day(-3), day(-2)];
    const r = computeStreak(run, today, [], 1);
    expect(r.current).toBe(7);
    expect(r.autoUsedShield).toBe(true);
    expect(r.shieldsHeld).toBe(0);
  });

  it("without a held saver, missing yesterday breaks the streak but it can be recovered", () => {
    const r = computeStreak([day(-8), day(-7), day(-6), day(-5), day(-4), day(-3), day(-2)], today);
    expect(r.current).toBe(0);
    expect(r.canRecoverWithSaver).toBe(true);
    expect(r.streakBeforeBreak).toBe(7);
  });

  it("a session crossing midnight counts on the day it ended", () => {
    const r = streakFromSessions(["2026-10-13T18:00:00Z", "2026-10-14T18:45:00Z"], "Asia/Kolkata", new Date("2026-10-15T05:00:00Z"));
    // 18:45Z on the 14th is 00:15 IST on the 15th → days 13th(23:30 IST) and 15th → not consecutive without saver
    expect(r.current).toBe(1);
  });

  it("the same sessions give different days after a timezone change", () => {
    const sessions = ["2026-10-14T20:00:00Z", "2026-10-15T03:00:00Z"];
    const now = new Date("2026-10-15T04:00:00Z");
    expect(streakFromSessions(sessions, "UTC", now).current).toBe(2);
    expect(streakFromSessions(sessions, "Asia/Kolkata", now).current).toBe(1);
  });

  it("handles more than 1000 sessions without a row limit", () => {
    const sessions: string[] = [];
    for (let i = 0; i < 400; i++) for (let k = 0; k < 3; k++) sessions.push(`${day(-i)}T0${k + 1}:00:00Z`);
    expect(sessions.length).toBe(1200);
    const r = streakFromSessions(sessions, "UTC", new Date(`${today}T12:00:00Z`));
    expect(r.current).toBe(400);
    expect(r.best).toBe(400);
  });
});
