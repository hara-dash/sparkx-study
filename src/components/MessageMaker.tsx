import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageCircleHeart, Send, Mail, HelpCircle, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { timeAgo, useUser } from "@/lib/auth";
import { createSupportTicket } from "@/lib/support-ticket";

const KINDS = [
  ["material_request", "Material Request"],
  ["idea", "Idea / Feature"],
  ["bug", "Bug Report"],
  ["praise", "Praise"],
  ["other", "Other Feedback"],
] as const;

export function MessageMaker() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("material_request");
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
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const text = body.trim();
      if (!text) throw new Error("Please write a message first");

      let sent = false;
      // 1. Try RPC
      try {
        const { error } = await supabase.rpc("send_feedback", {
          _kind: kind,
          _body: text,
          _anonymous: anon,
          _page: window.location.pathname,
        });
        if (!error) sent = true;
      } catch {
        sent = false;
      }

      // 2. Direct table fallback if RPC fails
      if (!sent) {
        const { error: insertErr } = await supabase.from("feedback").insert({
          kind,
          body: text,
          anonymous: anon,
          page: window.location.pathname,
          user_id: user?.id,
          status: "new",
        });
        if (insertErr) throw insertErr;
      }
    },
    onSuccess: () => {
      setBody("");
      toast.success(anon ? "Sent anonymously — thank you!" : "Sent — the Study Spark team will review this.");
      void qc.invalidateQueries({ queryKey: ["my-feedback", user?.id] });
      void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't send. Try again."),
  });

  return (
    <section aria-labelledby="maker-title" className="rounded-3xl bg-card p-4 md:p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-foreground shadow-sm">
          <MessageCircleHeart className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="maker-title" className="font-display text-base font-bold">Share Feedback or Request Materials</h2>
          <p className="text-[12px] font-semibold text-muted-foreground">
            Looking for specific coaching notes, found a bug, or want a new feature? Tell us — you will see the team&apos;s reply right here.
          </p>
        </div>
      </div>

      {user && (
        <form
          className="mt-3.5 space-y-2.5"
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
                className={`rounded-full px-3 py-1 text-xs font-bold transition active:scale-95 ${
                  kind === k ? "bg-brand text-brand-foreground shadow-sm" : "bg-cream text-ink/70 hover:bg-ink/5"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <label htmlFor="feedback-body" className="sr-only">Your message</label>
          <textarea
            id="feedback-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder={
              kind === "material_request"
                ? "Describe the notes, books, PYQ sets, or formula sheets you need (chapter, year, coaching institute)…"
                : "Tell us what would make Study Spark better for you…"
            }
            className="w-full resize-none rounded-2xl bg-cream p-3 text-sm font-semibold text-ink outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-brand/30"
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink/70">
            <input
              type="checkbox"
              checked={anon}
              onChange={(e) => setAnon(e.target.checked)}
              className="size-4 rounded accent-brand"
            />
            Send anonymously (the maker won&apos;t see your profile name)
          </label>
          <button
            type="submit"
            disabled={send.isPending || body.trim().length < 3}
            className="w-full rounded-2xl bg-brand py-3 text-sm font-extrabold text-brand-foreground transition active:scale-[0.98] disabled:opacity-50 shadow-sm"
          >
            {send.isPending ? "Sending…" : "Send to Study Spark Team"}
          </button>
        </form>
      )}

      {(mine.data?.length ?? 0) > 0 && (
        <ul className="mt-4 space-y-2.5 border-t border-border pt-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">Your Recent Notes & Requests</p>
          {mine.data!.map((m) => (
            <li key={m.id} className="rounded-2xl bg-cream p-3 text-sm">
              <span className="inline-block rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand">
                {m.kind.replace("_", " ")}
              </span>
              <p className="mt-1 break-words font-semibold text-ink">{m.body}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{m.anonymous ? "Stealth · " : ""}{timeAgo(m.created_at)} ago</p>
              {m.reply && (
                <div className="mt-2 rounded-xl bg-brand/10 p-2.5 border border-brand/20">
                  <p className="text-[11px] font-extrabold text-brand">Study Spark Team Replied:</p>
                  <p className="break-words text-xs font-semibold text-ink mt-0.5">{m.reply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            const ticket = createSupportTicket({
              category: "Feedback & Community",
              title: "Community & App Feedback",
              description: body.trim() || undefined,
              userEmail: user?.email,
              userId: user?.id,
            });
            window.location.href = ticket.mailtoUrl;
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-ink py-3 text-xs font-extrabold text-cream transition active:scale-[0.98]"
        >
          <Mail className="size-4 text-brand" /> Email Support
        </button>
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
