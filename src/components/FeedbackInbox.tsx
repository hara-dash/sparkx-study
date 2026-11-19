import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock, Mail, MessageSquare, Check, Sparkles, Inbox, RefreshCw, Send, CheckCircle2, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, useIsAdmin } from "@/lib/auth";
import { useIsStaff } from "@/lib/staff";
import { Button } from "@/components/ui/button";
import { getStealthCodename } from "@/lib/privacy-identities";

type FeedbackItem = {
  id: string;
  kind: string;
  body: string;
  created_at: string;
  reply: string | null;
  replied_at?: string | null;
  anonymous: boolean;
  page: string | null;
  status: string;
  sender_name?: string | null;
};

export function FeedbackInbox() {
  const isAdmin = useIsAdmin();
  const isStaff = useIsStaff();
  const canAccess = isAdmin || isStaff;

  const qc = useQueryClient();
  const [showDone, setShowDone] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const inbox = useQuery({
    queryKey: ["feedback-inbox"],
    enabled: canAccess,
    refetchInterval: 20_000,
    queryFn: async () => {
      let items: FeedbackItem[] = [];

      // 1. Try RPC first
      try {
        const { data, error } = await supabase.rpc("admin_feedback_inbox");
        if (!error && data && data.length > 0) {
          items = data.map((d: any) => ({
            id: d.id,
            kind: d.kind ?? "other",
            body: d.body ?? "",
            created_at: d.created_at,
            reply: d.reply ?? null,
            replied_at: d.replied_at ?? null,
            anonymous: !!d.anonymous,
            page: d.page ?? null,
            status: d.status ?? "new",
            sender_name: d.sender_name ?? "Student",
          }));
          return items;
        }
      } catch (e) {
        console.warn("admin_feedback_inbox RPC failed, falling back to direct table query:", e);
      }

      // 2. Direct table fallback if RPC returns empty or fails
      try {
        const { data, error } = await supabase
          .from("feedback")
          .select("id, kind, body, created_at, reply, replied_at, anonymous, page, status, user_id")
          .order("created_at", { ascending: false })
          .limit(150);

        if (!error && data) {
          const userIds = Array.from(new Set(data.map((d) => d.user_id).filter(Boolean)));
          const profileMap: Record<string, string> = {};

          if (userIds.length > 0) {
            const { data: profs } = await supabase
              .from("profiles")
              .select("id, display_name")
              .in("id", userIds);
            (profs ?? []).forEach((p) => {
              if (p.id) profileMap[p.id] = p.display_name || "Student";
            });
          }

          items = data.map((d) => ({
            id: d.id,
            kind: d.kind ?? "other",
            body: d.body ?? "",
            created_at: d.created_at,
            reply: d.reply ?? null,
            replied_at: d.replied_at ?? null,
            anonymous: !!d.anonymous,
            page: d.page ?? null,
            status: d.status ?? "new",
            sender_name: d.anonymous ? getStealthCodename(d.user_id) : profileMap[d.user_id] ?? "Student",
          }));
          return items;
        }
      } catch (e) {
        console.warn("Direct feedback table query failed:", e);
      }

      return items;
    },
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });

  const reply = useMutation({
    mutationFn: async (id: string) => {
      const text = (drafts[id] ?? "").trim();
      if (text.length < 1) throw new Error("Write a reply first");

      let answered = false;
      try {
        const { error } = await supabase.rpc("admin_reply_feedback", { _id: id, _text: text });
        if (!error) answered = true;
      } catch {}

      if (!answered) {
        const { error } = await supabase
          .from("feedback")
          .update({
            reply: text,
            replied_at: new Date().toISOString(),
            status: "done",
          })
          .eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: (_d, id) => {
      setDrafts((d) => ({ ...d, [id]: "" }));
      toast.success("Reply delivered to student");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not reply"),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "new" | "read" | "done" }) => {
      let updated = false;
      try {
        const { error } = await supabase.rpc("admin_feedback_status", { _id: id, _status: status });
        if (!error) updated = true;
      } catch {}

      if (!updated) {
        const { error } = await supabase.from("feedback").update({ status }).eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: refresh,
  });

  if (!canAccess) {
    return (
      <div className="rounded-3xl bg-card p-6 text-center shadow-sm">
        <p className="text-sm font-bold text-muted-foreground">Admin or staff access required to view feedback.</p>
      </div>
    );
  }

  const allRows = inbox.data ?? [];
  const freshCount = allRows.filter((r) => r.status === "new").length;
  const materialsCount = allRows.filter(
    (r) => r.kind === "material_request" || (r.page && r.page.includes("materials"))
  ).length;

  const filtered = allRows.filter((r) => {
    if (!showDone && r.status === "done") return false;
    if (activeFilter === "materials") {
      return r.kind === "material_request" || (r.page && r.page.includes("materials"));
    }
    if (activeFilter === "idea") return r.kind === "idea";
    if (activeFilter === "bug") return r.kind === "bug";
    if (activeFilter === "praise") return r.kind === "praise";
    return true;
  });

  return (
    <section className="space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/70 pb-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <MessageSquare className="size-5 text-brand" /> Student Feedback & Materials Requests
            {freshCount > 0 && (
              <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-extrabold text-brand-foreground animate-pulse">
                {freshCount} new
              </span>
            )}
          </h2>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">
            Review note requests from the materials page, feature ideas, and support messages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={refresh}
            disabled={inbox.isFetching}
            className="rounded-xl text-xs font-bold"
          >
            <RefreshCw className={`size-3.5 mr-1.5 ${inbox.isFetching ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button
            size="sm"
            variant={showDone ? "secondary" : "ghost"}
            onClick={() => setShowDone((v) => !v)}
            className="rounded-xl text-xs font-bold"
          >
            {showDone ? "Hide resolved" : "Show resolved"}
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
        <button
          type="button"
          onClick={() => setActiveFilter("all")}
          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
            activeFilter === "all" ? "bg-ink text-cream" : "bg-cream text-ink/70 hover:bg-ink/5"
          }`}
        >
          All ({allRows.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter("materials")}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
            activeFilter === "materials" ? "bg-brand text-brand-foreground shadow-sm" : "bg-cream text-ink/70 hover:bg-ink/5"
          }`}
        >
          <FileText className="size-3" /> Materials Requests ({materialsCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter("idea")}
          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
            activeFilter === "idea" ? "bg-ink text-cream" : "bg-cream text-ink/70 hover:bg-ink/5"
          }`}
        >
          Ideas
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter("bug")}
          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
            activeFilter === "bug" ? "bg-ink text-cream" : "bg-cream text-ink/70 hover:bg-ink/5"
          }`}
        >
          Bugs
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter("praise")}
          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
            activeFilter === "praise" ? "bg-ink text-cream" : "bg-cream text-ink/70 hover:bg-ink/5"
          }`}
        >
          Praise
        </button>
      </div>

      {/* Content List or Empty State */}
      {inbox.isPending ? (
        <div className="py-12 text-center text-sm font-semibold text-muted-foreground">
          Loading feedback messages…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border/70 p-8 text-center">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand">
            <Inbox className="size-6" />
          </div>
          <p className="font-display text-base font-bold text-ink">
            {allRows.length === 0 ? "No student feedback yet" : "No feedback matching this filter"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs font-semibold text-muted-foreground">
            {allRows.length === 0
              ? "When students submit requests or feedback from the materials library, their notes will instantly appear here with options to reply."
              : "Try switching to 'All' or toggling 'Show resolved' above."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((m) => {
            const isMaterialReq = m.kind === "material_request" || (m.page && m.page.includes("materials"));
            const isNew = m.status === "new";

            return (
              <li
                key={m.id}
                className={`space-y-2.5 rounded-2xl border p-4 transition ${
                  isNew
                    ? "border-brand/40 bg-brand/5 shadow-sm"
                    : "border-border/60 bg-background/50 hover:bg-background"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                        isMaterialReq
                          ? "bg-brand text-brand-foreground"
                          : "bg-ink/10 text-ink"
                      }`}
                    >
                      {m.kind.replace("_", " ")}
                    </span>
                    <span className="font-bold text-ink">
                      {m.anonymous ? (m.sender_name || "Stealth Scholar") : m.sender_name || "Student"}
                    </span>
                    {m.page && (
                      <span className="rounded bg-cream px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        via {m.page}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {timeAgo(m.created_at)} ago
                  </span>
                </div>

                <p className="whitespace-pre-line text-sm font-medium text-ink break-words bg-cream/40 p-3 rounded-xl border border-border/40">
                  {m.body}
                </p>

                {m.reply && (
                  <div className="rounded-xl border border-brand/20 bg-brand/10 p-3 text-xs">
                    <p className="font-extrabold text-brand flex items-center gap-1">
                      <CheckCircle2 className="size-3.5" /> Your Reply ({m.replied_at ? `${timeAgo(m.replied_at)} ago` : "Sent"}):
                    </p>
                    <p className="mt-1 text-ink font-semibold break-words">{m.reply}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    value={drafts[m.id] ?? ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [m.id]: e.target.value }))}
                    maxLength={1000}
                    placeholder="Type reply to student (visible on their materials page)…"
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold outline-none focus:border-brand"
                  />
                  <Button
                    size="sm"
                    disabled={reply.isPending || !(drafts[m.id] ?? "").trim()}
                    onClick={() => reply.mutate(m.id)}
                    className="rounded-xl bg-brand text-xs font-bold text-brand-foreground hover:bg-brand/90"
                  >
                    <Send className="size-3 mr-1.5" /> Reply
                  </Button>
                  {m.status !== "done" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setStatus.mutate({ id: m.id, status: "done" })}
                      className="rounded-xl text-xs font-bold"
                    >
                      <Check className="size-3 mr-1" /> Mark Handled
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setStatus.mutate({ id: m.id, status: "new" })}
                      className="rounded-xl text-[11px] font-bold text-muted-foreground"
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
