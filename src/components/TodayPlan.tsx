import { enqueue, isOffline } from "@/lib/offline-queue";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Crosshair, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration } from "@/lib/auth";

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
  const [title, setTitle] = useState("");
  const q = useTodayTasks(userId);
  const key = ["tasks", userId];

  const add = useMutation({
    mutationFn: async (t: string) => {
      const id = crypto.randomUUID();
      if (isOffline()) {
        enqueue({ kind: "task_add", id, title: t, userId });
        qc.setQueryData(key, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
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
      if (!isOffline()) void qc.invalidateQueries({ queryKey: key });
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
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData(key);
      qc.setQueryData(key, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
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
      qc.setQueryData(key, ctx?.prev);
      toast.error("Could not update task");
    },
    onSettled: () => {
      if (!isOffline()) void qc.invalidateQueries({ queryKey: key });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      if (isOffline()) {
        enqueue({ kind: "task_delete", id });
        qc.setQueryData(key, (old: { tasks: Task[]; time: Map<string, number> } | undefined) =>
          old ? { ...old, tasks: old.tasks.filter((x) => x.id !== id) } : old,
        );
        return;
      }
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, id) => {
      if (focusTaskId === id) onFocusTask(null);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error("Could not delete task"),
  });

  const tasks = q.data?.tasks ?? [];
  const doneCount = tasks.filter((t) => t.done).length;

  return (
    <section aria-labelledby="plan-title" className="rounded-3xl bg-card p-4 md:p-5">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 id="plan-title" className="font-display text-base">
          Today's plan
        </h2>
        {tasks.length > 0 && (
          <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-ink">
            {doneCount}/{tasks.length} done
          </span>
        )}
      </div>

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
          className="rounded-2xl bg-ink px-4 text-sm font-extrabold text-cream transition active:scale-95 disabled:opacity-50"
        >
          Add
        </button>
      </form>

      <div className="mt-3 space-y-1.5" aria-live="polite">
        {q.isLoading &&
          [0, 1].map((i) => <div key={i} className="h-11 animate-pulse rounded-2xl bg-cream/70" />)}
        {q.isError && (
          <p className="rounded-2xl bg-cream p-3 text-[13px] font-semibold text-ink/60">
            Couldn't load your plan.{" "}
            <button className="font-extrabold text-brand underline" onClick={() => q.refetch()}>
              Try again
            </button>
          </p>
        )}
        {q.isSuccess && tasks.length === 0 && (
          <p className="rounded-2xl bg-cream p-3 text-[13px] font-semibold text-ink/55">
            Nothing planned yet — add one small thing you'll finish today.
          </p>
        )}
        {tasks.map((t) => {
          const secs = q.data?.time.get(t.id) ?? 0;
          const focused = focusTaskId === t.id;
          return (
            <div
              key={t.id}
              className={`flex items-center gap-2 rounded-2xl p-2 pl-2.5 ${focused ? "bg-brand/15 ring-2 ring-brand" : "bg-cream"}`}
            >
              <button
                role="checkbox"
                aria-checked={t.done}
                aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`}
                onClick={() => toggle.mutate(t)}
                className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 ${t.done ? "border-mint bg-mint text-ink" : "border-ink/30"}`}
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
                  className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95 disabled:opacity-40 ${focused ? "bg-brand text-brand-foreground" : "bg-card text-ink/70"}`}
                >
                  <Crosshair className="size-3" />
                  {focused ? "Focusing" : "Focus"}
                </button>
              )}
              <button
                onClick={() => remove.mutate(t.id)}
                aria-label={`Delete "${t.title}"`}
                className="grid size-7 shrink-0 place-items-center rounded-full text-ink/40 transition hover:text-ink active:scale-90"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
