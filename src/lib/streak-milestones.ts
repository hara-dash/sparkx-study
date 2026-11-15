export interface StreakMilestoneReward {
  days: number;
  title: string;
  badge: string;
  badgeIcon: string;
  orbs: number;
  streakSavers: number;
  avatarRewardId?: string;
  avatarRewardName?: string;
  description: string;
}

export const DEFAULT_STREAK_MILESTONES: StreakMilestoneReward[] = [
  {
    days: 3,
    title: "Ignition Flame",
    badge: "🔥 Flame Starter",
    badgeIcon: "🔥",
    orbs: 35,
    streakSavers: 0,
    description: "3 days locked in! You earned 35 Spark Orbs and the Flame Starter badge.",
  },
  {
    days: 5,
    title: "Iron Will",
    badge: "⚡ Iron Focus",
    badgeIcon: "⚡",
    orbs: 85, // 25 starter + 10x4 days + 35 + 85 = 185 orbs total, enough for an avatar!
    streakSavers: 1,
    description: "5 days of continuous study! Enough Spark Orbs to adopt your favorite Avatar + 1 bonus Streak Saver!",
  },
  {
    days: 7,
    title: "Weekly Titan",
    badge: "🛡️ Weekly Shield Titan",
    badgeIcon: "🛡️",
    orbs: 60,
    streakSavers: 1,
    description: "Full week conquered! +60 Orbs & +1 Streak Saver in your vault.",
  },
  {
    days: 14,
    title: "Fortnight Champion",
    badge: "⚔️ Fortnight Master",
    badgeIcon: "⚔️",
    orbs: 100,
    streakSavers: 1,
    avatarRewardId: "cyber_bot",
    avatarRewardName: "Cyber Bot 🤖",
    description: "2 solid weeks! +100 Orbs, +1 Streak Saver & exclusive Cyber Bot avatar unlock!",
  },
  {
    days: 21,
    title: "Habit Formed",
    badge: "🧠 Deep Work Habit",
    badgeIcon: "🧠",
    orbs: 120,
    streakSavers: 1,
    description: "21 days: your study habit is now second nature. +120 Orbs!",
  },
  {
    days: 30,
    title: "Monthly Celestial",
    badge: "👑 30-Day Legend",
    badgeIcon: "👑",
    orbs: 200,
    streakSavers: 2,
    avatarRewardId: "flame_phoenix",
    avatarRewardName: "Flame Phoenix 🔥",
    description: "A full month of non-stop focus! +200 Orbs, +2 Streak Savers & Flame Phoenix unlock!",
  },
  {
    days: 50,
    title: "Unstoppable Force",
    badge: "🌟 50-Day Titan",
    badgeIcon: "🌟",
    orbs: 300,
    streakSavers: 2,
    description: "50-Day Milestone reached! +300 Orbs & 2 Streak Savers.",
  },
  {
    days: 100,
    title: "Centurion Scholar",
    badge: "🏆 100-Day Centurion",
    badgeIcon: "🏆",
    orbs: 500,
    streakSavers: 3,
    description: "100 Days! Legendary scholar status achieved. +500 Orbs & 3 Streak Savers.",
  },
];
