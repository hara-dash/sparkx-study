import { supabase } from "@/integrations/supabase/client";

export type QueuedOp =
  | { kind: "task_add"; id: string; title: string; userId: string }
  | { kind: "task_toggle"; id: string; done: boolean; at: string | null }
  | { kind: "task_delete"; id: string }
  | { kind: "session"; subject: string; seconds: number };

const KEY = "studyspark-offline-queue";

function read(): QueuedOp[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as QueuedOp[];
  } catch {
    return [];
  }
}

function write(ops: QueuedOp[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(ops));
}

export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function enqueue(op: QueuedOp) {
  write([...read(), op]);
}

export function queueOfflineSession(subject: string, seconds: number) {
  enqueue({ kind: "session", subject, seconds });
}

async function run(op: QueuedOp): Promise<void> {
  switch (op.kind) {
    case "task_add": {
      const { error } = await supabase
        .from("tasks")
        .insert({ id: op.id, title: op.title, user_id: op.userId });
      if (error && error.code !== "23505") throw error;
      return;
    }
    case "task_toggle": {
      const { error } = await supabase
        .from("tasks")
        .update({ done: op.done, done_at: op.at })
        .eq("id", op.id);
      if (error) throw error;
      return;
    }
    case "task_delete": {
      const { error } = await supabase.from("tasks").delete().eq("id", op.id);
      if (error) throw error;
      return;
    }
    case "session": {
      const start = new Date(Date.now() - op.seconds * 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      const { error } = await supabase.rpc("log_offline_study_session", {
        _day: start.toLocaleDateString("en-CA"),
        _subject: op.subject.trim() || "Study",
        _seconds: op.seconds,
        _started_time: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      });
      if (error) throw error;
      return;
    }
  }
}

let flushing = false;

/** Replays queued offline changes. Returns how many were synced. */
export async function flushQueue(): Promise<number> {
  if (flushing || isOffline()) return 0;
  const ops = read();
  if (ops.length === 0) return 0;
  flushing = true;
  let done = 0;
  try {
    for (const op of ops) {
      try {
        await run(op);
        done++;
      } catch (e) {
        console.warn("Offline sync stopped", e);
        break;
      }
    }
    write(read().slice(done));
  } finally {
    flushing = false;
  }
  return done;
}
