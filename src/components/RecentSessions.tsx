import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDuration } from "@/lib/auth";

type Row = { id: string; subject: string; seconds: number; ended_at: string; source: string; flagged: boolean };

/** Recent finished sessions; tap one to shorten or remove time logged by mistake. */
export function RecentSessions({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Row | null>(null);
  const [minutes, setMinutes] = useState("0");

  const sessions = useQuery({
    queryKey: ["recent-sessions", userId],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("id, subject, seconds, ended_at, source, flagged")
        .eq("user_id", userId)
        .eq("is_active", false)
        .order("ended_at", { ascending: false })
        .limit(15);
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async ({ id, seconds }: { id: string; seconds: number }) => {
      const { data, error } = await supabase.rpc("delete_or_shorten_study_session", {
        _id: id,
        _new_seconds: seconds,
      });
      if (error) throw error;
      return data ?? 0;
    },
    onSuccess: (refund, v) => {
      toast.success(
        `${v.seconds === 0 ? "Session removed" : "Session updated"}${refund ? ` · ${refund} sparks adjusted` : ""}`,
      );
      setEdit(null);
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update session"),
  });

  if (!sessions.data?.length) return null;
  const maxMin = edit ? Math.floor(edit.seconds / 60) : 0;

  return (
    <div className="rounded-3xl bg-card p-4">
      <h3 className="font-display text-base">Recent sessions</h3>
      <p className="mb-3 text-xs font-semibold text-muted-foreground">
        Left the timer running by accident? Tap a session to fix it.
      </p>
      <ul className="space-y-1.5">
        {sessions.data.map((s) => (
          <li key={s.id}>
            <button
              onClick={() => {
                setEdit(s);
                setMinutes(String(Math.floor(s.seconds / 60)));
              }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2 text-left text-sm transition active:scale-[0.99]"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold">
                  {s.subject}
                  {s.source === "manual" && <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">manual</span>}
                  {s.flagged && <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">not ranked</span>}
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  {new Date(s.ended_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 font-extrabold tabular-nums">
                {formatDuration(s.seconds)} <Pencil className="size-3.5 opacity-50" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">Edit or remove session</DialogTitle>
            <DialogDescription>
              {edit?.subject} · logged {edit ? formatDuration(edit.seconds) : ""}. Sparks earned from
              removed time are taken back.
            </DialogDescription>
          </DialogHeader>
          <label className="text-sm font-bold">
            Keep minutes (max {maxMin})
            <input
              type="number"
              min={0}
              max={maxMin}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="mt-1 w-full rounded-2xl bg-cream px-3 py-2 outline-none"
            />
          </label>
          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={save.isPending || !edit}
              onClick={() => {
                if (!edit) return;
                const m = Math.max(0, Math.min(maxMin, Math.floor(Number(minutes) || 0)));
                const secs = m >= maxMin ? edit.seconds : m * 60;
                save.mutate({ id: edit.id, seconds: secs });
              }}
            >
              Save
            </Button>
            <Button
              variant="destructive"
              disabled={save.isPending || !edit}
              onClick={() => edit && confirm("Delete this session?") && save.mutate({ id: edit.id, seconds: 0 })}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
