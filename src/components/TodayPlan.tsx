import { enqueue, isOffline } from "@/lib/offline-queue";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Crosshair, Trash2, Sparkles, Calendar, ListTodo, CheckSquare, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration } from "@/lib/auth";
import { useConfigKey } from "@/lib/app-config";
import {
  getStoredGoogleSync,
  connectGoogleServices,
  disconnectGoogleSync,
} from "@/lib/google-sync";
import {
  useUnifiedSchedule,
  useScheduleUserSettings,
  UnifiedScheduleItem,
} from "@/lib/study-schedule";
import { checkScheduleReminders } from "@/lib/schedule-reminders";
import { AiSchedulePlannerModal } from "@/components/schedule/AiSchedulePlannerModal";
import { GoogleSyncModal } from "@/components/schedule/GoogleSyncModal";
import { DayTimelineView } from "@/components/schedule/DayTimelineView";
import { Button } from "@/components/ui/button";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  created_at: string;
  done_at: string | null;
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useTodayTasks(userId: string | undefined) {
  return useQuery({
    queryKey: ["tasks", userId],
    enabled: !!userId,
    queryFn: async () => {
      const since = startOfToday();
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, done, created_at, done_at")
        .eq("user_id", userId!)
        .or(`done.eq.false,done_at.gte.${since}`)
        .order("created_at", { ascending: true })
        .limit(50);
      if (error) throw error;
      const tasks = data as Task[];
      const time = new Map<string, number>();
      if (tasks.length) {
        const { data: s, error: e2 } = await supabase
          .from("study_sessions")
          .select("task_id, seconds")
          .eq("user_id", userId!)
          .eq("is_active", false)
          .in(
            "task_id",
            tasks.map((t) => t.id),
          );
        if (e2) throw e2;
        for (const r of s ?? []) {
          if (r.task_id) time.set(r.task_id, (time.get(r.task_id) ?? 0) + r.seconds);
        }
      }
      return { tasks, time };
    },
  });
}

export function TodayPlan({
  userId,
  focusTaskId,
  onFocusTask,
  locked,
}: {
  userId: string;
  focusTaskId: string | null;
  onFocusTask: (id: string | null) => void;
  locked: boolean;
}) {
  const qc = useQueryClient();
  const tasksQueryKey = ["tasks", userId];
  const [title, setTitle] = useState("");
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleSync, setGoogleSync] = useState(getStoredGoogleSync());
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());

  const globalClientId = useConfigKey<string>("google_client_id", "");
  const { settings, update: updateSettings } = useScheduleUserSettings();
  const unifiedSchedule = useUnifiedSchedule(userId);

  // Sync Google state changes
  useEffect(() => {
    const handleGoogleChange = () => {
      setGoogleSync(getStoredGoogleSync());
      void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
    };
    window.addEventListener("spark-google-sync-change", handleGoogleChange);
    return () => window.removeEventListener("spark-google-sync-change", handleGoogleChange);
  }, [qc]);

  // Listen for Spark AI App Manager task actions
  useEffect(() => {
    const handleSparkTasks = () => {
      void qc.invalidateQueries({ queryKey: ["tasks", userId] });
      void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
      setSelectedTaskIds(new Set());
    };
    window.addEventListener("spark-tasks-updated", handleSparkTasks);
    window.addEventListener("spark-tasks-cleared", handleSparkTasks);
    return () => {
      window.removeEventListener("spark-tasks-updated", handleSparkTasks);
      window.removeEventListener("spark-tasks-cleared", handleSparkTasks);
    };
  }, [qc, userId]);

  // Periodic Reminder Checker
  useEffect(() => {
    if (!unifiedSchedule.data) return;
    checkScheduleReminders(unifiedSchedule.data);
    const interval = setInterval(() => {
      checkScheduleReminders(unifiedSchedule.data || []);
    }, 60_000);
    return () => clearInterval(interval);
  }, [unifiedSchedule.data]);

  const q = useTodayTasks(userId);

  const add = useMutation({
    mutationFn: async (t: string) => {
      const id = crypto.randomUUID();
      if (isOffline()) {
        enqueue({ kind: "task_add", id, title: t, userId });
        qc.setQueryData(tasksQueryKey, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
          old
            ? {
                ...old,
                tasks: [
                  ...old.tasks,
                  { id, title: t, done: false, done_at: null, created_at: new Date().toISOString() } as Task,
                ],
              }
            : old,
        );
        toast("Saved offline — will sync when you reconnect");
        return;
      }
      const { error } = await supabase.from("tasks").insert({ id, title: t, user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      if (!isOffline()) {
        void qc.invalidateQueries({ queryKey: tasksQueryKey });
        void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add task"),
  });

  const toggle = useMutation({
    mutationFn: async (t: Task) => {
      const done = !t.done;
      const at = done ? new Date().toISOString() : null;
      if (isOffline()) {
        enqueue({ kind: "task_toggle", id: t.id, done, at });
        return;
      }
      const { error } = await supabase
        .from("tasks")
        .update({ done, done_at: at })
        .eq("id", t.id);
      if (error) throw error;
    },
    onMutate: async (t) => {
      await qc.cancelQueries({ queryKey: tasksQueryKey });
      const prev = qc.getQueryData(tasksQueryKey);
      qc.setQueryData(tasksQueryKey, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
        old
          ? {
              ...old,
              tasks: old.tasks.map((x) =>
                x.id === t.id
                  ? { ...x, done: !x.done, done_at: x.done ? null : new Date().toISOString() }
                  : x,
              ),
            }
          : old,
      );
      return { prev };
    },
    onError: (_e, _t, ctx) => {
      qc.setQueryData(tasksQueryKey, ctx?.prev);
      toast.error("Could not update task");
    },
    onSettled: () => {
      if (!isOffline()) {
        void qc.invalidateQueries({ queryKey: tasksQueryKey });
        void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
      }
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      if (isOffline()) {
        enqueue({ kind: "task_delete", id });
        qc.setQueryData(tasksQueryKey, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
          old ? { ...old, tasks: old.tasks.filter((x) => x.id !== id) } : old,
        );
        return;
      }
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, id) => {
      if (focusTaskId === id) onFocusTask(null);
      setSelectedTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      void qc.invalidateQueries({ queryKey: tasksQueryKey });
      void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
    },
    onError: () => toast.error("Could not delete task"),
  });

  const bulkRemove = useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length) return;
      if (isOffline()) {
        for (const id of ids) enqueue({ kind: "task_delete", id });
        qc.setQueryData(tasksQueryKey, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
          old ? { ...old, tasks: old.tasks.filter((x) => !ids.includes(x.id)) } : old,
        );
        return;
      }
      const { error } = await supabase.from("tasks").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: (_d, ids) => {
      if (focusTaskId && ids.includes(focusTaskId)) onFocusTask(null);
      setSelectedTaskIds(new Set());
      toast.success(`${ids.length} task${ids.length > 1 ? "s" : ""} deleted`);
      void qc.invalidateQueries({ queryKey: tasksQueryKey });
      void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
    },
    onError: () => toast.error("Could not delete selected tasks"),
  });

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedTaskIds.size === tasks.length) {
      setSelectedTaskIds(new Set());
    } else {
      setSelectedTaskIds(new Set(tasks.map((t) => t.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedTaskIds.size === 0) return;
    const count = selectedTaskIds.size;
    if (window.confirm(`Delete ${count} selected task${count > 1 ? "s" : ""}?`)) {
      bulkRemove.mutate(Array.from(selectedTaskIds));
    }
  };

  const handleConnectGoogle = () => {
    setGoogleModalOpen(true);
  };

  const handleDisconnectGoogle = () => {
    if (confirm("Disconnect Google Calendar & Tasks from Study Spark?")) {
      disconnectGoogleSync();
      toast.info("Google integration disconnected.");
    }
  };

  const tasks = q.data?.tasks ?? [];
  const doneCount = tasks.filter((t) => t.done).length;

  return (
    <section aria-labelledby="plan-title" className="rounded-3xl bg-card p-4 md:p-5 space-y-3.5 border border-border/80 shadow-xs">
      {/* ─── Top Control Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pb-1">
        <div className="flex items-center gap-2">
          <h2 id="plan-title" className="font-display text-base font-black text-foreground">
            Today's Plan
          </h2>
          {tasks.length > 0 && settings.viewMode === "list" && (
            <span className="rounded-full bg-mint/20 border border-mint/40 px-2 py-0.5 text-[10px] font-black tabular-nums text-mint">
              {doneCount}/{tasks.length} done
            </span>
          )}
        </div>

        {/* Action Controls: View Switcher, AI Planner, Google Connect */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {/* List vs Timeline Mode */}
          <div className="flex items-center rounded-xl bg-muted/40 p-0.5 border border-border/60">
            <button
              type="button"
              onClick={() => updateSettings({ viewMode: "list" })}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                settings.viewMode === "list"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ListTodo className="size-3" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ viewMode: "timeline" })}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                settings.viewMode === "timeline"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Calendar className="size-3" />
              <span>Schedule</span>
            </button>
          </div>

          {/* Spark AI Study Planner Button */}
          <Button
            size="sm"
            onClick={() => setAiModalOpen(true)}
            className="rounded-xl text-[11px] font-black bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-xs px-2.5 py-1 h-7 cursor-pointer flex items-center gap-1"
          >
            <Sparkles className="size-3" />
            <span>AI Plan</span>
          </Button>
        </div>
      </div>

      {/* ─── TIMELINE MODE ─────────────────────────────────────────── */}
      {settings.viewMode === "timeline" ? (
        <DayTimelineView
          items={unifiedSchedule.data || []}
          focusTaskId={focusTaskId}
          onFocusTask={onFocusTask}
          onOpenAiPlanner={() => setAiModalOpen(true)}
          locked={locked}
        />
      ) : (
        /* ─── LIST MODE (Original Fast Tasks) ─────────────────────── */
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const t = title.trim().slice(0, 120);
              if (t && !add.isPending) add.mutate(t);
            }}
          >
            <label htmlFor="new-task" className="sr-only">
              New task
            </label>
            <input
              id="new-task"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish Rotational motion PYQs"
              maxLength={120}
              className="min-w-0 flex-1 rounded-2xl bg-cream px-4 py-2 text-sm font-semibold text-ink outline-none placeholder:text-ink/40"
            />
            <button
              disabled={add.isPending || !title.trim()}
              className="rounded-2xl bg-ink px-4 text-sm font-extrabold text-cream transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              Add
            </button>
          </form>

          {/* ─── Multi-Select & Bulk Action Bar ───────────────────── */}
          {tasks.length > 0 && (
            <div className="flex items-center justify-between px-1 pt-1 pb-0.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none text-muted-foreground hover:text-foreground font-semibold">
                <input
                  type="checkbox"
                  checked={selectedTaskIds.size === tasks.length && tasks.length > 0}
                  onChange={handleSelectAll}
                  className="size-4 rounded border-border accent-orange-500 cursor-pointer"
                />
                <span>
                  {selectedTaskIds.size === tasks.length
                    ? "Deselect All"
                    : `Select All (${tasks.length})`}
                </span>
              </label>

              {selectedTaskIds.size > 0 && (
                <div className="flex items-center gap-2 animate-in fade-in">
                  <span className="font-bold text-[11px] text-foreground">
                    {selectedTaskIds.size} selected
                  </span>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    disabled={bulkRemove.isPending}
                    className="flex items-center gap-1 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 px-2.5 py-1 font-bold text-xs transition active:scale-95 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                    <span>Delete ({selectedTaskIds.size})</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-3 space-y-1.5" aria-live="polite">
            {q.isLoading &&
              [0, 1].map((i) => <div key={i} className="h-11 animate-pulse rounded-2xl bg-cream/70" />)}
            {q.isError && (
              <p className="rounded-2xl bg-cream p-3 text-[13px] font-semibold text-ink/60">
                Couldn't load your plan.{" "}
                <button className="font-extrabold text-brand underline cursor-pointer" onClick={() => q.refetch()}>
                  Try again
                </button>
              </p>
            )}
            {q.isSuccess && tasks.length === 0 && (
              <p className="rounded-2xl bg-cream p-3 text-[13px] font-semibold text-ink/55">
                Nothing planned yet — add a task or tap <strong className="text-orange-500 font-bold">AI Plan</strong> to schedule revision.
              </p>
            )}
            {tasks.map((t) => {
              const secs = q.data?.time.get(t.id) ?? 0;
              const focused = focusTaskId === t.id;
              const isSelected = selectedTaskIds.has(t.id);
              return (
                <div
                  key={t.id}
                  className={`flex items-center gap-2 rounded-2xl p-2 pl-2.5 transition ${
                    isSelected
                      ? "bg-orange-500/10 ring-2 ring-orange-500/40"
                      : focused
                      ? "bg-brand/15 ring-2 ring-brand"
                      : "bg-cream"
                  }`}
                >
                  {/* Task Multi-Select Checkbox */}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectTask(t.id)}
                    aria-label={`Select "${t.title}"`}
                    className="size-4 shrink-0 rounded border-border accent-orange-500 cursor-pointer ml-0.5"
                  />

                  <button
                    role="checkbox"
                    aria-checked={t.done}
                    aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`}
                    onClick={() => toggle.mutate(t)}
                    className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 cursor-pointer ${t.done ? "border-mint bg-mint text-ink" : "border-ink/30"}`}
                  >
                    {t.done && <Check className="size-3.5" strokeWidth={3} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-bold text-ink ${t.done ? "line-through opacity-50" : ""}`}
                    >
                      {t.title}
                    </p>
                    {secs > 0 && (
                      <p className="text-[11px] font-semibold tabular-nums text-ink/55">
                        {secs < 60 ? `${secs}s` : formatDuration(secs)} focused
                      </p>
                    )}
                  </div>
                  {!t.done && (
                    <button
                      onClick={() => onFocusTask(focused ? null : t.id)}
                      disabled={locked && !focused}
                      aria-pressed={focused}
                      title={locked ? "End the session to switch tasks" : "Focus on this task"}
                      className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95 disabled:opacity-40 cursor-pointer ${focused ? "bg-brand text-brand-foreground" : "bg-card text-ink/70"}`}
                    >
                      <Crosshair className="size-3" />
                      {focused ? "Focusing" : "Focus"}
                    </button>
                  )}
                  <button
                    onClick={() => remove.mutate(t.id)}
                    aria-label={`Delete "${t.title}"`}
                    className="grid size-7 shrink-0 place-items-center rounded-full text-ink/40 transition hover:text-ink active:scale-90 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ─── AI Schedule Planner Modal ───────────────────────────────── */}
      {aiModalOpen && (
        <AiSchedulePlannerModal
          isOpen={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          userId={userId}
          onApplySchedule={() => {
            void qc.invalidateQueries({ queryKey: tasksQueryKey });
            void qc.invalidateQueries({ queryKey: ["unified-schedule"] });
          }}
        />
      )}

      {/* ─── Google Tasks & Calendar Modal ─────────────────────────── */}
      <GoogleSyncModal
        open={googleModalOpen}
        onOpenChange={setGoogleModalOpen}
        onOpenAiPlanner={() => setAiModalOpen(true)}
      />
    </section>
  );
}
