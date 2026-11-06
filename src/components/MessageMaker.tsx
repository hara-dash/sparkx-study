import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageCircleHeart, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Mail, HelpCircle } from "lucide-react";
import { timeAgo, useUser } from "@/lib/auth";

const KINDS = [
  ["idea", "Idea"],
  ["bug", "Bug"],
  ["praise", "Praise"],
  ["other", "Other"],
] as const;

export function MessageMaker() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("idea");
  const [body, setBody] = useState("");
  const [anon, setAnon] = useState(false);

  const mine = useQuery({
    queryKey: ["my-feedback", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feedback")
        .select("id, kind, body, created_at, reply, replied_at, anonymous")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("send_feedback", {
        _kind: kind,
        _body: body.trim(),
        _anonymous: anon,
        _page: window.location.pathname,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      toast.success(anon ? "Sent anonymously — thank you!" : "Sent — the maker will read this.");
      void qc.invalidateQueries({ queryKey: ["my-feedback", user?.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't send. Try again."),
  });

  return (
    <section aria-labelledby="maker-title" className="rounded-3xl bg-card p-4 md:p-5">
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
          <MessageCircleHeart className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="maker-title" className="font-display text-base">Message the maker</h2>
          <p className="text-[12px] font-semibold text-muted-foreground">
            Stuck, found a bug, or want a feature? Leave a note — you'll see the reply here.
          </p>
        </div>
      </div>

      {user && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim().length >= 3 && !send.isPending) send.mutate();
          }}
        >
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Feedback type">
            {KINDS.map(([k, l]) => (
              <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}
                className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${kind === k ? "bg-brand text-brand-foreground" : "bg-cream text-ink/65"}`}>
                {l}
              </button>
            ))}
          </div>
          <label htmlFor="feedback-body" className="sr-only">Your message</label>
          <textarea id="feedback-body" value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={2000}
            placeholder="Tell us what would make Study Spark better…"
            className="w-full resize-none rounded-2xl bg-cream p-3 text-sm font-semibold text-ink outline-none placeholder:text-ink/40" />
          <label className="flex items-center gap-2 text-xs font-bold text-ink/70">
            <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
            Send anonymously (the maker won't see your name)
          </label>
          <button disabled={send.isPending || body.trim().length < 3}
            className="w-full rounded-2xl bg-brand py-2.5 text-sm font-extrabold text-brand-foreground transition active:scale-[0.98] disabled:opacity-50">
            {send.isPending ? "Sending…" : "Send feedback"}
          </button>
        </form>
      )}

      {(mine.data?.length ?? 0) > 0 && (
        <ul className="mt-4 space-y-2 border-t border-border pt-3">
          {mine.data!.map((m) => (
            <li key={m.id} className="rounded-2xl bg-cream p-3 text-sm">
              <p className="break-words font-semibold">{m.body}</p>
              <p className="mt-0.5 text-[11px] text-ink/50">{m.anonymous ? "Anonymous · " : ""}{timeAgo(m.created_at)} ago</p>
              {m.reply && (
                <div className="mt-2 rounded-xl bg-brand/10 p-2.5">
                  <p className="text-[11px] font-extrabold text-brand">Study Spark team replied</p>
                  <p className="break-words">{m.reply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href="mailto:studysparkx@yahoo.com?subject=Study%20Spark%20Feedback%20%26%20Support"
          className="flex items-center justify-center gap-2 rounded-2xl bg-ink py-3 text-xs font-extrabold text-cream transition active:scale-[0.98]"
        >
          <Mail className="size-4 text-brand" /> Email Support
        </a>
        <Link
          to="/support"
          className="flex items-center justify-center gap-2 rounded-2xl bg-cream py-3 text-xs font-extrabold text-ink ring-1 ring-border transition active:scale-[0.98]"
        >
          <HelpCircle className="size-4 text-accent" /> Support Desk
        </Link>
      </div>
    </section>
  );
}
