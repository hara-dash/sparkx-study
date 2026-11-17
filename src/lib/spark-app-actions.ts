import { supabase } from "@/integrations/supabase/client";
import { enqueue, isOffline } from "@/lib/offline-queue";
import { type UnifiedScheduleItem } from "@/lib/study-schedule";

export interface SparkAppAction {
  id: string;
  kind:
    | "manage_tasks"
    | "create_schedule"
    | "clear_schedule"
    | "timer_settings"
    | "focus_environment"
    | "app_preferences"
    | "exam_target"
    | "navigate";
  summary: string;
  payload: any;
  status: "pending" | "applied" | "cancelled";
}

/**
 * Parses message text for embedded action blocks like:
 * ```action:manage_tasks
 * { ... }
 * ```
 */
export function extractSparkActions(text: string): { cleanText: string; actions: SparkAppAction[] } {
  const actions: SparkAppAction[] = [];
  const regex =
    /```action:(manage_tasks|create_schedule|clear_schedule|timer_settings|focus_environment|app_preferences|exam_target|navigate)\s*([\s\S]*?)\s*```/g;

  let cleanText = text
    .replace(regex, (match, kind, jsonStr) => {
      try {
        const payload = JSON.parse(jsonStr);
        const actionId = `action_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        actions.push({
          id: actionId,
          kind: kind as SparkAppAction["kind"],
          summary: payload.summary || `${kind.replace(/_/g, " ")} action`,
          payload,
          status: "pending",
        });
        return ""; // Strip raw JSON block from displayed prose
      } catch {
        return match; // If invalid JSON, leave as is
      }
    })
    .trim();

  return { cleanText, actions };
}

/**
 * Executes a confirmed Spark AI action directly on the user's app state
 */
export async function executeSparkAction(action: SparkAppAction, userId: string): Promise<string> {
  if (!userId) throw new Error("Please sign in to apply app changes.");

  switch (action.kind) {
    case "manage_tasks": {
      const { action: taskAction, tasks: newTasks, taskIds } = action.payload;

      // 1. Delete all tasks
      if (taskAction === "delete_all") {
        if (isOffline()) {
          window.dispatchEvent(new Event("spark-tasks-cleared"));
          return "All tasks deleted successfully!";
        }
        const { error } = await supabase.from("tasks").delete().eq("user_id", userId);
        if (error) throw error;
        window.dispatchEvent(new Event("spark-tasks-updated"));
        return "All tasks have been removed from Today's Plan.";
      }

      // 2. Delete completed tasks
      if (taskAction === "delete_completed") {
        const { error } = await supabase.from("tasks").delete().eq("user_id", userId).eq("done", true);
        if (error) throw error;
        window.dispatchEvent(new Event("spark-tasks-updated"));
        return "All completed tasks have been cleared.";
      }

      // 3. Mark all tasks as completed
      if (taskAction === "mark_all_done") {
        const now = new Date().toISOString();
        const { error } = await supabase.from("tasks").update({ done: true, done_at: now }).eq("user_id", userId);
        if (error) throw error;
        window.dispatchEvent(new Event("spark-tasks-updated"));
        return "All tasks marked as completed! Great progress! 🎉";
      }

      // 4. Delete specific task IDs
      if (taskAction === "delete_selected" && Array.isArray(taskIds) && taskIds.length > 0) {
        const { error } = await supabase.from("tasks").delete().in("id", taskIds);
        if (error) throw error;
        window.dispatchEvent(new Event("spark-tasks-updated"));
        return `${taskIds.length} tasks removed.`;
      }

      // 5. Add new tasks
      if (Array.isArray(newTasks) && newTasks.length > 0) {
        for (const item of newTasks) {
          const title = typeof item === "string" ? item : item?.title || "Study Task";
          const id = crypto.randomUUID();
          if (isOffline()) {
            enqueue({ kind: "task_add", id, title: String(title), userId });
          } else {
            await supabase.from("tasks").insert({ id, user_id: userId, title: String(title) });
          }
        }
        window.dispatchEvent(new Event("spark-tasks-updated"));
        return `Added ${newTasks.length} new tasks to Today's Plan!`;
      }

      return "Tasks updated!";
    }

    case "create_schedule": {
      const { blocks } = action.payload;
      if (!Array.isArray(blocks) || blocks.length === 0) {
        throw new Error("No schedule blocks provided.");
      }

      const scheduleKey = `spark_ai_study_blocks_${userId}`;
      const existing: UnifiedScheduleItem[] = (() => {
        try {
          return JSON.parse(localStorage.getItem(scheduleKey) || "[]");
        } catch {
          return [];
        }
      })();

      const now = new Date();
      const newItems: UnifiedScheduleItem[] = blocks.map((b: any, index: number) => {
        const start = new Date(now);
        if (b.startTime && typeof b.startTime === "string") {
          const [h, m] = b.startTime.split(":").map(Number);
          if (!isNaN(h)) start.setHours(h, m || 0, 0, 0);
        } else {
          start.setHours(now.getHours() + index + 1, 0, 0, 0);
        }

        const end = new Date(start);
        if (b.endTime && typeof b.endTime === "string") {
          const [h, m] = b.endTime.split(":").map(Number);
          if (!isNaN(h)) end.setHours(h, m || 0, 0, 0);
        } else {
          end.setMinutes(end.getMinutes() + (b.durationMinutes || 45));
        }

        return {
          id: `ai_${Date.now()}_${index}`,
          source: "spark_ai",
          title: b.title || "Study Block",
          description: b.description || b.subject || "",
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          dueDate: start.toISOString(),
          completed: false,
          subject: b.subject || "General",
          estimatedMinutes: Math.round((end.getTime() - start.getTime()) / 60000) || 45,
        };
      });

      localStorage.setItem(scheduleKey, JSON.stringify([...existing, ...newItems].slice(-50)));
      window.dispatchEvent(new Event("spark-schedule-updated"));
      return `Created ${newItems.length} study blocks in your daily schedule!`;
    }

    case "clear_schedule": {
      const scheduleKey = `spark_ai_study_blocks_${userId}`;
      localStorage.removeItem(scheduleKey);
      window.dispatchEvent(new Event("spark-schedule-updated"));
      return "Daily study schedule reset successfully.";
    }

    case "timer_settings": {
      const { focus, brk, rounds } = action.payload;
      if (typeof window !== "undefined") {
        const current = JSON.parse(localStorage.getItem("spark_timer_custom_settings") || "{}");
        if (focus) current.focus = Number(focus);
        if (brk) current.brk = Number(brk);
        if (rounds) current.rounds = Number(rounds);
        localStorage.setItem("spark_timer_custom_settings", JSON.stringify(current));
        window.dispatchEvent(new Event("spark-timer-settings-change"));
      }
      return `Timer updated to ${focus || 25}m focus / ${brk || 5}m break!`;
    }

    case "focus_environment": {
      const { ambient } = action.payload;
      if (ambient && typeof window !== "undefined") {
        localStorage.setItem("spark_ambient_preset", String(ambient));
        window.dispatchEvent(new CustomEvent("spark-ambient-change", { detail: { ambient } }));
        return `Ambient sound set to ${ambient}!`;
      }
      return "Focus environment updated!";
    }

    case "app_preferences": {
      const { theme, daily_goal } = action.payload;
      let msg = "";

      if (theme && (theme === "dark" || theme === "light")) {
        localStorage.setItem("studychamp-theme", theme);
        document.documentElement.classList.toggle("dark", theme === "dark");
        window.dispatchEvent(new Event("spark-theme-change"));
        msg += `Theme switched to ${theme} mode. `;
      }

      if (typeof daily_goal === "number" && daily_goal > 0) {
        await supabase
          .from("profiles")
          .update({ daily_target_hours: daily_goal })
          .eq("id", userId);
        msg += `Daily study target set to ${daily_goal} hours!`;
      }

      return msg.trim() || "Preferences updated!";
    }

    case "exam_target": {
      const { exam_name, exam_date } = action.payload;
      const updates: { custom_exam_name?: string; custom_exam_date?: string } = {};
      if (exam_name) updates.custom_exam_name = String(exam_name);
      if (exam_date) updates.custom_exam_date = String(exam_date);

      if (Object.keys(updates).length > 0) {
        await supabase.from("profiles").update(updates).eq("id", userId);
        return `Target exam updated to ${exam_name || "selected exam"}!`;
      }
      return "Exam target saved.";
    }

    case "navigate": {
      const { to } = action.payload;
      if (!to || typeof window === "undefined") throw new Error("Destination not specified.");

      const target = String(to).trim();
      // Security guardrail: Owner dashboard is restricted to admin
      if (target.toLowerCase().includes("/owner")) {
        return "Owner and administrative settings are restricted to the Study Spark creator only.";
      }

      // Whitelisted safe student routes
      const allowedPrefixes = ["/focus", "/hub", "/materials", "/feed", "/you", "/settings", "/support", "/premium"];
      const isAllowed = allowedPrefixes.some((p) => target.startsWith(p));
      if (!isAllowed) {
        return `Navigation to "${target}" is not supported. You can visit Focus, Hub, Materials, Feed, Profile, Settings, or Support.`;
      }

      window.location.href = target;
      return `Navigating to ${target}...`;
    }

    default:
      throw new Error("Unknown action kind");
  }
}
