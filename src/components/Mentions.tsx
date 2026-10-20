import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";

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
  const qc = useQueryClient();
  const inbox = useQuery({
    queryKey: ["private-messages", userId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("private_messages").select("*").order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      const names = await fetchPublicProfiles((data ?? []).flatMap((m) => [m.sender_id, m.recipient_id]));
      return (data ?? []).map((m) => ({ ...m, sender: names.get(m.sender_id)?.display_name ?? "Student", recipient: names.get(m.recipient_id)?.display_name ?? "Student" }));
    },
  });
  const del = useMutation({
    mutationFn: async (id: string) => { await supabase.from("private_messages").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["private-messages", userId] }),
  });
  if (!inbox.data?.length) return null;
  return (
    <section className="social-card p-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Lock className="size-4" /> Private messages</h2>
      <ul className="mt-2 space-y-2">
        {inbox.data.map((m) => (
          <li key={m.id} className="flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-muted-foreground">
                {m.sender_id === userId ? `You → ${m.recipient}` : `${m.sender} → you`}
              </p>
              <p className="break-words">{m.body}</p>
            </div>
            <button type="button" aria-label="Delete message" className="shrink-0 p-1 text-muted-foreground" onClick={() => del.mutate(m.id)}><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
