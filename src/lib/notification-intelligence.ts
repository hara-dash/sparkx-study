/**
 * Study Spark — Intelligent Notification & Adaptive Update Engine
 * 
 * Provides:
 * 1. Deep app awareness: catalog of all recent and core capabilities with their student impact.
 * 2. Persona-aware targeting: distinct onboarding for new students vs. high-yield crux for veteran students.
 * 3. Exam Radar: official exam updates (dates, admit cards, syllabus revisions) tailored strictly by exam choice.
 * 4. Emotional tone & visual urgency calibration with emojis, glowing effects, and instant action CTAs.
 */

export type NotificationPriority = "normal" | "important" | "urgent";

export type NotificationCategory = 
  | "onboarding" 
  | "app_update" 
  | "exam_radar" 
  | "streak_perk" 
  | "focus_tip" 
  | "announcement";

export interface SmartNotificationItem {
  id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  body: string;
  emoji: string;
  actionLabel?: string;
  actionUrl?: string;
  targetExam?: string; // e.g. "jee", "neet", "all"
  targetAudience?: "all" | "new_users" | "returning_users";
  createdAt: string;
  expiresAt?: string;
  glow?: boolean;
}

/**
 * Curated App Knowledge Base:
 * Represents the ground truth of capabilities, recent additions, and how they help students.
 */
export const APP_KNOWLEDGE_BASE = {
  version: "2.5.0",
  lastUpdated: "2026-11-18",
  features: [
    {
      id: "jeeprep_mocks",
      title: "71 NTA CBT Mock Papers",
      tag: "SparkPrep",
      desc: "Full-Length 75Q/180m timed mocks, 60m Subject drills, and Mini mocks extracted from JEEPrep with CBT test runner.",
      exams: ["jee", "neet"],
      url: "/hub?tab=mocks",
      addedIn: "v2.5",
    },
    {
      id: "chapterwise_pyq",
      title: "113 Chapter-Wise Practice Drills",
      tag: "SparkPrep",
      desc: "Detailed topic mastery across Physics, Chemistry, Math & Biology with subtopic clouds, weightages, and 1-click CBT practice.",
      exams: ["jee", "neet"],
      url: "/hub?tab=chapterwise",
      addedIn: "v2.5",
    },
    {
      id: "skore_engine",
      title: "Spark Engine 160-Chapter Bank",
      tag: "Practice",
      desc: "20,000+ deep conceptual and past-year questions with instant KaTeX math solutions.",
      exams: ["jee", "neet", "bitsat"],
      url: "/hub?tab=engine",
      addedIn: "v2.4",
    },
    {
      id: "timer_themes",
      title: "4 Next-Gen Timer Faces",
      tag: "Focus",
      desc: "Neon Eclipse with pulsing aura, Clean Chrono SVG sports gauge, Frosted Aura glass dial, and Classic Spark.",
      exams: ["all"],
      url: "/focus",
      addedIn: "v2.4",
    },
    {
      id: "formula_quick_drawer",
      title: "Formula Quick-Drawer",
      tag: "Tools",
      desc: "Instant slide-out reference for high-yield formulas and identities without leaving your study session.",
      exams: ["all"],
      url: "/materials",
      addedIn: "v2.3",
    },
    {
      id: "spark_orbs_bazaar",
      title: "Daily Spark Orbs & Avatar Bazaar",
      tag: "Gamification",
      desc: "Earn orbs on every 45-minute focus session, open the Daily Chest, and unlock mythical study companion avatars.",
      exams: ["all"],
      url: "/vault",
      addedIn: "v2.3",
    },
    {
      id: "google_sync",
      title: "AI Schedule Planner & Google Tasks Sync",
      tag: "Planning",
      desc: "Automatic study block scheduling with two-way Google Calendar and Google Tasks synchronization.",
      exams: ["all"],
      url: "/focus",
      addedIn: "v2.3",
    },
  ],
};

/**
 * Real-time Official Exam Radar Feed:
 * Verified official news bulletin data by target exam.
 */
export const OFFICIAL_EXAM_RADAR: Record<string, SmartNotificationItem[]> = {
  jee: [
    {
      id: "exam_jee_session1_date",
      category: "exam_radar",
      priority: "urgent",
      title: "NTA JEE Main 2026/2027 Schedule",
      body: "Official NTA Session 1 & 2 exam window confirmed. City intimation slips and mock practice now open on the official portal.",
      emoji: "🔴",
      actionLabel: "Practice 71 CBT Mocks",
      actionUrl: "/hub?tab=mocks",
      targetExam: "jee",
      targetAudience: "all",
      createdAt: "2026-11-18T12:00:00Z",
      glow: true,
    },
    {
      id: "exam_jee_syllabus_advisory",
      category: "exam_radar",
      priority: "important",
      title: "JEE High-Yield Chapter Weightage",
      body: "Experimental Physics & Practical Chemistry chapters have increased weightage this year. Test your readiness in Chapter-Wise drills.",
      emoji: "🎯",
      actionLabel: "View 113 Chapters",
      actionUrl: "/hub?tab=chapterwise",
      targetExam: "jee",
      targetAudience: "all",
      createdAt: "2026-11-17T09:00:00Z",
    },
  ],
  neet: [
    {
      id: "exam_neet_advisory",
      category: "exam_radar",
      priority: "urgent",
      title: "NEET UG Syllabus Revision Notice",
      body: "NMC curriculum updates prioritize NCERT exemplars & experimental biology. 13 Biology chapters with subtopics now live.",
      emoji: "🔴",
      actionLabel: "Start Biology PYQs",
      actionUrl: "/hub?tab=chapterwise",
      targetExam: "neet",
      targetAudience: "all",
      createdAt: "2026-11-18T10:00:00Z",
      glow: true,
    },
  ],
  bitsat: [
    {
      id: "exam_bitsat_mock",
      category: "exam_radar",
      priority: "important",
      title: "BITSAT Speed & Accuracy Drill",
      body: "130 questions in 180 minutes: practice time management with BITSAT official past papers in SparkPrep.",
      emoji: "⚡",
      actionLabel: "Open BITSAT Papers",
      actionUrl: "/hub?tab=papers",
      targetExam: "bitsat",
      targetAudience: "all",
      createdAt: "2026-11-16T14:00:00Z",
    },
  ],
  gate: [
    {
      id: "exam_gate_dates",
      category: "exam_radar",
      priority: "important",
      title: "GATE PYQ Bank & Mock Tests",
      body: "Solve authentic multi-year GATE question papers across CS, EE, ME and EC in SparkPrep.",
      emoji: "🎓",
      actionLabel: "Explore GATE PYQs",
      actionUrl: "/hub?tab=papers",
      targetExam: "gate",
      targetAudience: "all",
      createdAt: "2026-11-15T08:00:00Z",
    },
  ],
  nda: [
    {
      id: "exam_nda_papers",
      category: "exam_radar",
      priority: "important",
      title: "UPSC NDA Past Question Papers",
      body: "Mathematics and General Ability Test (GAT) past-year papers are loaded and ready to solve.",
      emoji: "🎖️",
      actionLabel: "Start NDA Papers",
      actionUrl: "/hub?tab=papers",
      targetExam: "nda",
      targetAudience: "all",
      createdAt: "2026-11-15T08:00:00Z",
    },
  ],
  upsc: [
    {
      id: "exam_upsc_prelims",
      category: "exam_radar",
      priority: "important",
      title: "UPSC CSE Prelims PYQs & CSAT",
      body: "GS Paper 1 & CSAT past papers available with timed mode and full performance analytics.",
      emoji: "🏛️",
      actionLabel: "Practice Prelims",
      actionUrl: "/hub?tab=papers",
      targetExam: "upsc",
      targetAudience: "all",
      createdAt: "2026-11-14T08:00:00Z",
    },
  ],
};

/**
 * Onboarding Sequence for New Users (tenure < 7 days):
 * Introduces the platform gradually without overwhelming them.
 */
export function getNewUserOnboardingCards(userExam: string, userName?: string, userCreatedAt?: string): SmartNotificationItem[] {
  const greeting = userName ? `Welcome, ${userName}! ` : "Welcome to Study Spark! ";
  const cardCreatedAt = userCreatedAt || "2026-11-18T00:00:00.000Z";
  return [
    {
      id: "onboard_welcome",
      category: "onboarding",
      priority: "important",
      title: `${greeting}🚀 Your Ranker Command Center`,
      body: "Track deep work sessions, unlock authentic exam PYQs, and compete in study circles with rankers across India.",
      emoji: "👋",
      actionLabel: "Set Daily Target",
      actionUrl: "/you",
      targetAudience: "new_users",
      createdAt: cardCreatedAt,
      glow: true,
    },
    {
      id: "onboard_timer_faces",
      category: "onboarding",
      priority: "normal",
      title: "Choose Your Focus Aesthetic ⏱️",
      body: "Switch between Neon Eclipse, Clean Chrono sports gauge, and Frosted Aura to match your study mood.",
      emoji: "✨",
      actionLabel: "Try Timer Faces",
      actionUrl: "/focus",
      targetAudience: "new_users",
      createdAt: cardCreatedAt,
    },
    {
      id: "onboard_exam_prep",
      category: "onboarding",
      priority: "important",
      title: `Personalized for ${userExam.toUpperCase()} 🎯`,
      body: userExam === "jee" || userExam === "neet"
        ? "Access 71 Full-Length NTA Mock tests and 113 Chapter-Wise practice sets calibrated specifically for your syllabus."
        : `Your ${userExam.toUpperCase()} past-year exam papers are organized in Exam Hub with full CBT simulation.`,
      emoji: "📚",
      actionLabel: "Enter Exam Hub",
      actionUrl: "/hub",
      targetAudience: "new_users",
      createdAt: cardCreatedAt,
    },
    {
      id: "onboard_streak_shield",
      category: "onboarding",
      priority: "normal",
      title: "Protect Your Daily Momentum 🔥",
      body: "Every day you study for 20+ minutes advances your streak. Keep a Streak Shield equipped so an emergency never breaks your streak.",
      emoji: "🛡️",
      actionLabel: "View Streak Vault",
      actionUrl: "/vault",
      targetAudience: "new_users",
      createdAt: cardCreatedAt,
    },
  ];
}

/**
 * Crux Updates for Returning / Veteran Users (tenure >= 7 days):
 * Skips basic onboarding and presents the latest power updates.
 */
export function getReturningUserCruxCards(userExam: string): SmartNotificationItem[] {
  const items: SmartNotificationItem[] = [
    {
      id: "crux_mock_and_chapterwise",
      category: "app_update",
      priority: "important",
      title: "✨ Crux of What's New in SparkPrep",
      body: userExam === "jee" || userExam === "neet"
        ? "71 JEEPrep Mock Papers (Full-Length & Subject) + 113 Chapter-Wise topic drills with weightage badges are now live!"
        : "855+ official past-year question papers are organized by year and shift in SparkPrep with instant CBT scoring.",
      emoji: "🚀",
      actionLabel: "Explore Mocks & PYQs",
      actionUrl: "/hub",
      targetAudience: "returning_users",
      createdAt: "2026-11-18T16:00:00Z",
      glow: true,
    },
    {
      id: "crux_zen_timers",
      category: "app_update",
      priority: "normal",
      title: "⚡ 4 Modern Timer Dial Faces Live",
      body: "Switch your timer dial in Focus: Neon Eclipse, Clean Chrono sports gauge, and Frosted Aura ambient glow.",
      emoji: "⏱️",
      actionLabel: "Switch Timer Face",
      actionUrl: "/focus",
      targetAudience: "returning_users",
      createdAt: "2026-11-17T12:00:00Z",
    },
    {
      id: "crux_formula_drawer",
      category: "focus_tip",
      priority: "normal",
      title: "📐 Formula Quick-Drawer Mid-Study",
      body: "Need quick reference? Pull out high-yield physics and math identities instantly with zero tab-switching.",
      emoji: "💡",
      actionLabel: "View Formula Sheets",
      actionUrl: "/materials",
      targetAudience: "returning_users",
      createdAt: "2026-11-16T12:00:00Z",
    },
  ];

  return items;
}

/**
 * Filter and assemble personalized notifications for the active user:
 */
export function buildPersonalizedNotifications({
  userProfile,
  rawSystemNotifications,
  dismissedIds = [],
}: {
  userProfile?: {
    created_at?: string;
    onboarded_at?: string | null;
    exam_choice?: string | null;
    display_name?: string | null;
  } | null;
  rawSystemNotifications?: Array<{
    id: string;
    title: string;
    body: string;
    kind: string;
    image_path?: string | null;
    link_url?: string | null;
    created_at: string;
  }> | null;
  dismissedIds?: string[];
}): SmartNotificationItem[] {
  const exam = (userProfile?.exam_choice || "jee").toLowerCase();
  const createdAtMs = userProfile?.created_at ? new Date(userProfile.created_at).getTime() : Date.now();
  const tenureDays = Math.max(0, Math.floor((Date.now() - createdAtMs) / (1000 * 60 * 60 * 24)));
  const isNewUser = tenureDays < 7 || !userProfile?.onboarded_at;

  const result: SmartNotificationItem[] = [];

  // 1. Exam Radar Bulletins (Strictly relevant to user's exam)
  const examRadar = OFFICIAL_EXAM_RADAR[exam] || OFFICIAL_EXAM_RADAR["jee"] || [];
  for (const item of examRadar) {
    if (!dismissedIds.includes(item.id)) {
      result.push(item);
    }
  }

  // 2. Persona Adaptive Flow (Onboarding vs Crux)
  if (isNewUser) {
    const onboardingItems = getNewUserOnboardingCards(exam, userProfile?.display_name || undefined, userProfile?.created_at || undefined);
    for (const item of onboardingItems) {
      if (!dismissedIds.includes(item.id)) {
        result.push(item);
      }
    }
  } else {
    const cruxItems = getReturningUserCruxCards(exam);
    for (const item of cruxItems) {
      if (!dismissedIds.includes(item.id)) {
        result.push(item);
      }
    }
  }

  // 3. Raw System Notifications (Filtered by tags inside body or kind)
  if (rawSystemNotifications && rawSystemNotifications.length > 0) {
    for (const sys of rawSystemNotifications) {
      if (dismissedIds.includes(sys.id)) continue;

      const bodyUpper = sys.body.toUpperCase();
      const titleUpper = sys.title.toUpperCase();

      // Exam specificity checks
      const hasJeeTag = bodyUpper.includes("[JEE]") || titleUpper.includes("[JEE]");
      const hasNeetTag = bodyUpper.includes("[NEET]") || titleUpper.includes("[NEET]");
      const hasGateTag = bodyUpper.includes("[GATE]") || titleUpper.includes("[GATE]");
      const hasNdaTag = bodyUpper.includes("[NDA]") || titleUpper.includes("[NDA]");
      const hasUpscTag = bodyUpper.includes("[UPSC]") || titleUpper.includes("[UPSC]");

      if (hasJeeTag && exam !== "jee") continue;
      if (hasNeetTag && exam !== "neet") continue;
      if (hasGateTag && exam !== "gate") continue;
      if (hasNdaTag && exam !== "nda") continue;
      if (hasUpscTag && exam !== "upsc") continue;

      // Audience checks
      const hasNewUserTag = bodyUpper.includes("[NEW_USER]");
      const hasReturningTag = bodyUpper.includes("[RETURNING]");

      if (hasNewUserTag && !isNewUser) continue;
      if (hasReturningTag && isNewUser) continue;

      const isUrgent = sys.kind === "urgent" || bodyUpper.includes("[URGENT]") || titleUpper.includes("URGENT");
      const isUpdate = sys.kind === "update" || bodyUpper.includes("[UPDATE]");

      // Clean display text by stripping technical tags
      const cleanTitle = sys.title.replace(/\[(JEE|NEET|GATE|NDA|UPSC|NEW_USER|RETURNING|URGENT|UPDATE|ALL)\]/gi, "").trim();
      const cleanBody = sys.body.replace(/\[(JEE|NEET|GATE|NDA|UPSC|NEW_USER|RETURNING|URGENT|UPDATE|ALL)\]/gi, "").trim();

      result.push({
        id: sys.id,
        category: isUrgent ? "exam_radar" : isUpdate ? "app_update" : "announcement",
        priority: isUrgent ? "urgent" : "normal",
        title: cleanTitle || sys.title,
        body: cleanBody || sys.body,
        emoji: isUrgent ? "🔴" : isUpdate ? "✨" : "📢",
        actionLabel: sys.link_url ? "View details" : undefined,
        actionUrl: sys.link_url || undefined,
        createdAt: sys.created_at,
        glow: isUrgent,
      });
    }
  }

  // Sort by priority (urgent > important > normal) then by createdAt descending
  const priorityOrder = { urgent: 0, important: 1, normal: 2 };
  result.sort((a, b) => {
    const diff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (diff !== 0) return diff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return result;
}
