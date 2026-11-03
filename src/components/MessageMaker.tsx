import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageCircleHeart, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BOT_URL } from "@/lib/stats";
import { useUser } from "@/lib/auth";

const KINDS = [
  ["idea", "Idea"],
  ["bug", "Bug"],
  ["praise", "Praise"],
  ["other", "Other"],
] as const;

export function MessageMaker() {
  const { user } = useUser();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("idea");
  const [body, setBody] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("feedback")
        .insert({ kind, body: body.trim().slice(0, 2000), user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      toast.success("Thanks — the maker will read this.");
    },
    onError: () => toast.error("Couldn't send. Try again or message on Telegram."),
  });

  return (
    <section aria-labelledby="maker-title" className="rounded-3xl bg-card p-4 md:p-5">
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
          <MessageCircleHeart className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="maker-title" className="font-display text-base">
            Message the maker
          </h2>
          <p className="text-[12px] font-semibold text-muted-foreground">
            Stuck, found a bug, or want a feature? Chat on Telegram or leave a note here.
          </p>
        </div>
      </div>
      <a
        href={BOT_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-ink py-3 text-sm font-extrabold text-cream transition active:scale-[0.98]"
      >
        <Send className="size-4" /> Chat on Telegram
      </a>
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
              <button
                type="button"
                key={k}
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${kind === k ? "bg-brand text-brand-foreground" : "bg-cream text-ink/65"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <label htmlFor="feedback-body" className="sr-only">
            Your message
          </label>
          <textarea
            id="feedback-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Tell us what would make Study Champ better…"
            className="w-full resize-none rounded-2xl bg-cream p-3 text-sm font-semibold text-ink outline-none placeholder:text-ink/40"
          />
          <button
            disabled={send.isPending || body.trim().length < 3}
            className="w-full rounded-2xl bg-brand py-2.5 text-sm font-extrabold text-brand-foreground transition active:scale-[0.98] disabled:opacity-50"
          >
            {send.isPending ? "Sending…" : "Send feedback"}
          </button>
        </form>
      )}
    </section>
  );
}
