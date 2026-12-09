import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Send, Trash2, Reply, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { useUser, timeAgo } from "@/lib/auth";
import { markDmsSeen, sendDirectMessage } from "@/lib/dm";
import { toast } from "sonner";

export type Mention = { id: string; name: string };

/** Returns the "@partial" being typed at the end of the text, if any. */
export function mentionQuery(text: string): string | null {
  const m = /(?:^|\s)@([\p{L}\p{N}_ ]{1,30})$/u.exec(text);
  return m?.[1] ? m[1].trimStart() : null;
}

export function MentionSuggestions({ text, onPick }: { text: string; onPick: (m: Mention, next: string) => void }) {
  const q = mentionQuery(text);
  const people = useQuery({
    queryKey: ["mention-search", q],
    enabled: Boolean(q && q.length >= 1),
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase.from("public_profiles").select("id, display_name").ilike("display_name", `${q}%`).limit(6);
      return (data ?? []).filter((p): p is { id: string; display_name: string } => Boolean(p.id && p.display_name));
    },
  });
  if (!q || !people.data?.length) return null;
  return (
    <div role="listbox" aria-label="Mention someone" className="mt-1 max-h-56 overflow-auto rounded-xl border border-border bg-card p-1 text-ink shadow-lg">
      {people.data.map((p) => (
        <button key={p.id} type="button" role="option" aria-selected={false}
          className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-bold hover:bg-muted"
          onClick={() => onPick({ id: p.id, name: p.display_name }, text.slice(0, text.length - q.length - 1) + `@${p.display_name} `)}>
          @{p.display_name}
        </button>
      ))}
    </div>
  );
}

export function PrivateInbox({ userId }: { userId: string }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [composeText, setComposeText] = useState("");
  const [recipient, setRecipient] = useState<Mention | null>(null);

  useEffect(() => {
    markDmsSeen(userId);
  }, [userId]);

  const inbox = useQuery({
    queryKey: ["private-messages", userId],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("private_messages").select("*").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      markDmsSeen(userId);
      const names = await fetchPublicProfiles((data ?? []).flatMap((m) => [m.sender_id, m.recipient_id]));
      return (data ?? []).map((m) => ({
        ...m,
        sender: names.get(m.sender_id)?.display_name ?? "Student",
        recipient: names.get(m.recipient_id)?.display_name ?? "Student",
      }));
    },
  });

  const sendMut = useMutation({
    mutationFn: async () => {
      if (!recipient) throw new Error("Type @name to pick a recipient first");
      const clean = composeText.replace(new RegExp(`@${recipient.name}\\s*`, "i"), "").trim() || composeText.trim();
      await sendDirectMessage({
        senderId: userId,
        senderName: (user?.user_metadata?.display_name as string | undefined) || "Community Student",
        recipientId: recipient.id,
        body: clean,
      });
    },
    onSuccess: () => {
      setComposeText("");
      setRecipient(null);
      void qc.invalidateQueries({ queryKey: ["private-messages", userId] });
      toast.success("DM sent!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("private_messages").delete().eq("id", id);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["private-messages", userId] });
      void qc.invalidateQueries({ queryKey: ["dm-unread-list", userId] });
    },
  });

  return (
    <div className="space-y-4">
      {/* Compose DM */}
      <section className="social-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold">
            <Lock className="size-4 text-brand" /> Send a Private DM
          </h2>
          {recipient && (
            <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-bold text-brand">
              To: @{recipient.name}
            </span>
          )}
        </div>
        <textarea
          rows={2}
          value={composeText}
          onChange={(e) => setComposeText(e.target.value)}
          placeholder="Type @name to pick a student, then write your private message..."
          className="w-full rounded-2xl border border-border/80 bg-background/70 px-3.5 py-2.5 text-sm outline-none focus:border-brand resize-none"
        />
        <MentionSuggestions
          text={composeText}
          onPick={(m, next) => {
            setRecipient(m);
            setComposeText(next);
          }}
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={sendMut.isPending || !recipient || !composeText.trim()}
            onClick={() => sendMut.mutate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-black text-cream hover:opacity-90 disabled:opacity-50 transition"
          >
            <Send className="size-3.5" />
            {sendMut.isPending ? "Sending..." : "Send DM"}
          </button>
        </div>
      </section>

      {/* DM Thread List */}
      <section className="social-card p-4">
        <h3 className="flex items-center gap-2 font-display text-base font-extrabold">
          <MessageSquare className="size-4 text-brand" /> Direct Messages ({inbox.data?.length ?? 0})
        </h3>
        {!inbox.data?.length ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No private messages yet. Tag someone with @name above to start a DM!
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {inbox.data.map((m) => {
              const isMine = m.sender_id === userId;
              return (
                <li key={m.id} className="flex items-start gap-2.5 rounded-2xl border border-border/60 bg-muted/40 p-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-muted-foreground">
                        {isMine ? `You → ${m.recipient}` : `${m.sender} → you`}
                      </p>
                      <span className="text-[10px] font-semibold text-muted-foreground/70">
                        {timeAgo(m.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 break-words text-sm text-foreground">{m.body}</p>
                    {!isMine && (
                      <button
                        type="button"
                        onClick={() => {
                          setRecipient({ id: m.sender_id, name: m.sender });
                          setComposeText(`@${m.sender} `);
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline"
                      >
                        <Reply className="size-3" /> Reply
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete message"
                    className="shrink-0 p-1 text-muted-foreground hover:text-destructive transition"
                    onClick={() => del.mutate(m.id)}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
