import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, useIsAdmin } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function FeedbackInbox() {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const [showDone, setShowDone] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const inbox = useQuery({
    queryKey: ["feedback-inbox"],
    enabled: isAdmin,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_feedback_inbox");
      if (error) throw error;
      return data ?? [];
    },
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
  const reply = useMutation({
    mutationFn: async (id: string) => {
      const text = (drafts[id] ?? "").trim();
      if (text.length < 1) throw new Error("Write a reply first");
      const { error } = await supabase.rpc("admin_reply_feedback", { _id: id, _text: text });
      if (error) throw error;
    },
    onSuccess: (_d, id) => { setDrafts((d) => ({ ...d, [id]: "" })); toast.success("Reply sent"); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not reply"),
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "new" | "read" | "done" }) => {
      const { error } = await supabase.rpc("admin_feedback_status", { _id: id, _status: status });
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  if (!isAdmin) return null;
  const rows = inbox.data ?? [];
  const fresh = rows.filter((r) => r.status === "new").length;
  const list = rows.filter((r) => showDone || r.status !== "done");
  if (!rows.length) return null;

  return (
    <section className="social-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
          <Lock className="size-4" /> Messages to the maker
          {fresh > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-extrabold text-brand-foreground">{fresh} new</span>}
        </h2>
        <Button size="sm" variant="ghost" onClick={() => setShowDone((v) => !v)}>{showDone ? "Hide done" : "Show done"}</Button>
      </div>
      <ul className="mt-2 space-y-2">
        {list.map((m) => (
          <li key={m.id} className={`space-y-2 rounded-xl p-3 text-sm ${m.status === "new" ? "bg-brand/10" : "bg-muted/50"}`}>
            <p className="text-xs font-extrabold text-muted-foreground">
              {m.anonymous ? "Anonymous" : (m.sender_name ?? "Student")} → you · {m.kind}{m.page ? ` · ${m.page}` : ""} · {timeAgo(m.created_at)} ago
            </p>
            <p className="break-words">{m.body}</p>
            {m.reply && <p className="rounded-lg bg-card p-2 text-xs"><b>Your reply:</b> {m.reply}</p>}
            <div className="flex gap-2">
              <input value={drafts[m.id] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [m.id]: e.target.value }))} maxLength={1000}
                placeholder="Reply as Study Spark team…" className="min-w-0 flex-1 rounded-lg border border-border bg-background p-2 text-sm" />
              <Button size="sm" disabled={reply.isPending} onClick={() => reply.mutate(m.id)}>Reply</Button>
              {m.status !== "done" && <Button size="sm" variant="secondary" onClick={() => setStatus.mutate({ id: m.id, status: "done" })}>Done</Button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
