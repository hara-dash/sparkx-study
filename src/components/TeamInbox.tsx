import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, useUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";

/** Messages from the owner, signed "Study Spark team". */
export function TeamInbox({ variant }: { variant: "banner" | "list" }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const key = ["team-inbox", user?.id];
  const q = useQuery({
    queryKey: key,
    enabled: !!user,
    refetchInterval: 120_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inbox_messages")
        .select("id, body, created_at, read_at")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });
  const read = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
  });
  const unread = (q.data ?? []).filter((m) => !m.read_at);

  // in the list, opening the box marks everything as read
  useEffect(() => {
    if (variant === "list" && unread.length) {
      const t = setTimeout(() => read.mutate(unread.map((m) => m.id)), 2000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [variant, unread.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (variant === "banner") {
    if (!unread.length) return null;
    return (
      <div role="status" className="mb-3 space-y-2">
        {unread.slice(0, 2).map((m) => (
          <div key={m.id} className="flex items-start gap-3 rounded-2xl bg-accent p-3 text-accent-foreground">
            <Megaphone className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wide opacity-70">Study Spark team</p>
              <p className="break-words text-sm font-bold">{m.body}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => read.mutate([m.id])}>Got it</Button>
          </div>
        ))}
      </div>
    );
  }
  if (!q.data?.length) return null;
  return (
    <ul className="mb-3 space-y-2 border-b border-border pb-3">
      {q.data.map((m) => (
        <li key={m.id} className="rounded-2xl bg-brand/10 p-3 text-sm">
          <p className="text-[11px] font-extrabold text-brand">Study Spark team · {timeAgo(m.created_at)} ago{!m.read_at ? " · new" : ""}</p>
          <p className="break-words">{m.body}</p>
        </li>
      ))}
    </ul>
  );
}
