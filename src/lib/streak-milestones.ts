import { useConfigKey } from "@/lib/app-config";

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
  rewardType?: "widgets" | "shield" | "orbs_bundle" | "merch" | "cake" | "avatar";
  actionLabel?: string;
}

export const DEFAULT_STREAK_MILESTONES: StreakMilestoneReward[] = [
  {
    days: 2,
    title: "Focus Spark Widgets",
    badge: "📱 Spark Widget Master",
    badgeIcon: "📱",
    orbs: 20,
    streakSavers: 0,
    rewardType: "widgets",
    description: "Cool Spark widgets helping you keep your streak active on your home screen.",
  },
  {
    days: 3,
    title: "Streak Shield Unleashed",
    badge: "🔥 Flame Starter",
    badgeIcon: "🔥",
    orbs: 35,
    streakSavers: 0,
    rewardType: "shield",
    description: "Streak Shield armed. Unlock hard daily mock tests and Study Spark battle arenas.",
  },
  {
    days: 7,
    title: "Weekly Titan & Orbs Bundle",
    badge: "🛡️ Weekly Shield Titan",
    badgeIcon: "🛡️",
    orbs: 60,
    streakSavers: 1, // EXACTLY 1 Streak Saver upon 7 day streak
    rewardType: "orbs_bundle",
    description: "A week of consistency deserves a reward! +60 Orbs & your 1st Streak Saver.",
  },
  {
    days: 14,
    title: "Fortnight Champion",
    badge: "⚔️ Fortnight Master",
    badgeIcon: "⚔️",
    orbs: 100,
    streakSavers: 0,
    avatarRewardId: "cyber_bot",
    avatarRewardName: "Cyber Bot 🤖",
    rewardType: "orbs_bundle",
    description: "Two weeks strong - your streak is building something real! +100 Orbs & Cyber Bot avatar.",
  },
  {
    days: 21,
    title: "Habit Formed",
    badge: "🧠 Deep Work Habit",
    badgeIcon: "🧠",
    orbs: 120,
    streakSavers: 0,
    rewardType: "orbs_bundle",
    description: "21 days: your study habit is now officially permanent. +120 Orbs!",
  },
  {
    days: 30,
    title: "Monthly Celestial",
    badge: "👑 30-Day Legend",
    badgeIcon: "👑",
    orbs: 200,
    streakSavers: 1,
    avatarRewardId: "flame_phoenix",
    avatarRewardName: "Flame Phoenix 🔥",
    rewardType: "orbs_bundle",
    description: "A month in - your habit is officially formidable! +200 Orbs, +1 Streak Saver & Flame Phoenix.",
  },
  {
    days: 50,
    title: "SparkX Squad Merch",
    badge: "🌟 50-Day Titan",
    badgeIcon: "🌟",
    orbs: 300,
    streakSavers: 0,
    rewardType: "merch",
    actionLabel: "Track Your Reward",
    description: "SparkX T-Shirt. Flex the inner nerd proudly. Having this will make you part of the squad.",
  },
  {
    days: 100,
    title: "Centurion Scholar Cake",
    badge: "🏆 100-Day Centurion",
    badgeIcon: "🏆",
    orbs: 500,
    streakSavers: 1,
    rewardType: "cake",
    description: "Spark Celebration Cake. Celebrate 100 days of legendary focus. Get the option to eat cake 😳",
  },
];

export function useStreakMilestones(): StreakMilestoneReward[] {
  const custom = useConfigKey<StreakMilestoneReward[]>("streak_milestones", DEFAULT_STREAK_MILESTONES);
  return Array.isArray(custom) && custom.length > 0 ? custom : DEFAULT_STREAK_MILESTONES;
}
