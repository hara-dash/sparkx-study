import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  getStoredGoogleSync,
  fetchGoogleCalendarEvents,
  fetchGoogleTasks,
  toggleGoogleTask,
  GoogleCalendarEvent,
  GoogleTaskItem,
} from "./google-sync";

export type ScheduleItemSource = "local" | "google_calendar" | "google_tasks" | "spark_ai";

export interface UnifiedScheduleItem {
  id: string;
  source: ScheduleItemSource;
  title: string;
  description?: string;
  startTime?: string;      // ISO string
  endTime?: string;        // ISO string
  dueDate?: string;        // ISO string for task deadline
  completed: boolean;
  externalId?: string;
  subject?: "Physics" | "Chemistry" | "Maths" | "Biology" | "General";
  estimatedMinutes?: number;
}

export interface ScheduleUserSettings {
  viewMode: "list" | "timeline";
  googleSyncEnabled: boolean;
  remindersEnabled: boolean;
  preSessionReminderMinutes: number;
  morningBriefing: boolean;
  streakProtectionAlert: boolean;
  syncGoogleCalendar?: boolean;
  syncGoogleTasks?: boolean;
  remindBeforeMinutes?: number;
}

const DEFAULT_SETTINGS: ScheduleUserSettings = {
  viewMode: "list",
  googleSyncEnabled: true,
  remindersEnabled: true,
  preSessionReminderMinutes: 15,
  morningBriefing: true,
  streakProtectionAlert: true,
};

const SETTINGS_KEY = "spark_schedule_user_settings";

export function getScheduleUserSettings(): ScheduleUserSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveScheduleUserSettings(settings: Partial<ScheduleUserSettings>) {
  if (typeof window === "undefined") return;
  const current = getScheduleUserSettings();
  const next = { ...current, ...settings };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("spark-schedule-settings-change"));
}

export function useScheduleUserSettings() {
  const [settings, setSettings] = useState<ScheduleUserSettings>(getScheduleUserSettings());

  useEffect(() => {
    const handleSync = () => setSettings(getScheduleUserSettings());
    window.addEventListener("spark-schedule-settings-change", handleSync);
    return () => window.removeEventListener("spark-schedule-settings-change", handleSync);
  }, []);

  const update = (partial: Partial<ScheduleUserSettings>) => {
    saveScheduleUserSettings(partial);
  };

  return { settings, update };
}

/**
 * Custom hook to get unified study items (Local Tasks + Google Tasks + Google Calendar + Spark AI blocks).
 */
export function useUnifiedSchedule(userId: string | undefined) {
  const qc = useQueryClient();
  const { settings } = useScheduleUserSettings();

  return useQuery({
    queryKey: ["unified-schedule", userId, settings.googleSyncEnabled],
    enabled: !!userId,
    refetchInterval: 60_000, // Sync every minute
    queryFn: async (): Promise<UnifiedScheduleItem[]> => {
      const items: UnifiedScheduleItem[] = [];

      // 1. Fetch Local Supabase Tasks
      try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const { data: localTasks, error } = await supabase
          .from("tasks")
          .select("id, title, done, created_at, done_at")
          .eq("user_id", userId!)
          .or(`done.eq.false,done_at.gte.${todayStart.toISOString()}`)
          .order("created_at", { ascending: true })
          .limit(50);

        if (!error && Array.isArray(localTasks)) {
          for (const t of localTasks) {
            items.push({
              id: `local_${t.id}`,
              source: "local",
              title: t.title,
              completed: !!t.done,
              dueDate: t.created_at,
              externalId: t.id,
            });
          }
        }
      } catch {}

      // 2. Fetch Google Calendar Events & Google Tasks if connected & enabled
      const googleSync = getStoredGoogleSync();
      if (googleSync.connected && settings.googleSyncEnabled) {
        try {
          const [calEvents, gTasks] = await Promise.all([
            fetchGoogleCalendarEvents(),
            fetchGoogleTasks(),
          ]);

          for (const ev of calEvents) {
            const start = ev.start?.dateTime || ev.start?.date;
            const end = ev.end?.dateTime || ev.end?.date;
            items.push({
              id: `gcal_${ev.id}`,
              source: "google_calendar",
              title: ev.summary || "Study Session",
              description: ev.description,
              startTime: start,
              endTime: end,
              completed: false,
              externalId: ev.id,
            });
          }

          for (const gt of gTasks) {
            items.push({
              id: `gtask_${gt.id}`,
              source: "google_tasks",
              title: gt.title,
              description: gt.notes,
              dueDate: gt.due,
              completed: gt.status === "completed",
              externalId: gt.id,
            });
          }
        } catch {}
      }

      // 3. Fetch Local AI-Generated Study Blocks
      try {
        const savedAiBlocks = localStorage.getItem(`spark_ai_study_blocks_${userId}`);
        if (savedAiBlocks) {
          const aiItems: UnifiedScheduleItem[] = JSON.parse(savedAiBlocks);
          const now = Date.now();
          // Filter out older than 7 days
          const recent = aiItems.filter((item) => {
            const time = item.startTime ? new Date(item.startTime).getTime() : now;
            return now - time < 7 * 86_400_000;
          });
          items.push(...recent);
        }
      } catch {}

      return items;
    },
  });
}
