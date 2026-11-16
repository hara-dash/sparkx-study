import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, CheckCheck, ExternalLink, ImagePlus, Megaphone, MessageSquare, Sparkles, Trash2, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useUser, timeAgo } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { writeUpdateSummary } from "@/lib/ai-summary.functions";
import { IMAGE_ACCEPT, uploadImage, useMediaUrl } from "@/lib/media";

function useNotifications(userId: string | undefined) {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data;
    },
  });
  const seen = useQuery({
    queryKey: ["notifications-seen", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      return (
        await supabase.from("profiles").select("notifications_seen_at").eq("id", userId).maybeSingle()
      ).data?.notifications_seen_at ?? null;
    },
  });
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`notifications-feed-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () =>
        qc.invalidateQueries({ queryKey: ["notifications"] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, qc]);
  const seenAt = seen.data ? Date.parse(seen.data) : 0;
  const mentions = useQuery({
    queryKey: ["inbox-mentions", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("inbox_messages")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) return [];
      return data ?? [];
    },
  });

  const unreadMentions = (mentions.data ?? []).filter((m) => !m.read_at).length;
  const unreadSystem = (list.data ?? []).filter((n) => Date.parse(n.created_at) > seenAt).length;
  const unread = unreadMentions + unreadSystem;

  return { list, mentions, unread, unreadMentions, unreadSystem, seenAt };
}

export function NotificationBell() {
  const { user } = useUser();
  const qc = useQueryClient();
  const isAdmin = useIsAdmin();
  const { list, mentions, unread, unreadMentions, unreadSystem, seenAt } = useNotifications(user?.id);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"mentions" | "system">("mentions");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0 && user) {
      const now = new Date().toISOString();
      qc.setQueryData(["notifications-seen", user.id], now);
      await supabase.from("profiles").update({ notifications_seen_at: now }).eq("id", user.id);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) toast.error("Could not delete");
    else qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  if (!user) return null;
  return (
    <div ref={ref} className="relative z-[80]">
      <button
        onClick={toggle}
        aria-label={unread ? `${unread} new notifications` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-full bg-card transition active:scale-90"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-extrabold leading-5 text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-84 z-[100] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border/80 bg-popover/95 p-3 text-popover-foreground shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between border-b border-border/60 pb-2 px-1">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("mentions")}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  activeTab === "mentions" ? "bg-ink text-cream" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <span>Mentions</span>
                {unreadMentions > 0 && (
                  <span className="rounded-full bg-brand px-1.5 py-0.2 text-[9px] font-black text-cream">
                    {unreadMentions}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("system")}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  activeTab === "system" ? "bg-ink text-cream" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <span>Updates</span>
                {unreadSystem > 0 && (
                  <span className="rounded-full bg-accent px-1.5 py-0.2 text-[9px] font-black text-ink">
                    {unreadSystem}
                  </span>
                )}
              </button>
            </div>
            {activeTab === "mentions" && unreadMentions > 0 && user && (
              <button
                type="button"
                title="Mark all as read"
                onClick={async () => {
                  await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
                  qc.invalidateQueries({ queryKey: ["inbox-mentions", user.id] });
                }}
                className="text-[10px] font-bold text-brand hover:underline flex items-center gap-0.5"
              >
                <CheckCheck className="size-3" /> Mark read
              </button>
            )}
          </div>

          <div className="max-h-96 space-y-1.5 overflow-y-auto pt-2">
            {activeTab === "mentions" ? (
              (mentions.data ?? []).length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  <p className="font-bold">No mentions yet</p>
                  <p className="mt-1 text-[11px]">When someone tags you with @yourname in circles or community, it shows here.</p>
                </div>
              ) : (
                mentions.data?.map((m) => {
                  let info: { senderName?: string; context?: string; text?: string; url?: string } = {};
                  try {
                    info = JSON.parse(m.body);
                  } catch {
                    info = { text: m.body };
                  }
                  const isUnread = !m.read_at;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 transition ${isUnread ? "bg-brand/10 border border-brand/20" : "bg-card/60"}`}
                    >
                      <div className="flex items-start gap-2">
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-brand" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-black text-ink truncate">
                              {info.senderName || "A student"}
                            </p>
                            <span className="text-[10px] font-bold text-muted-foreground shrink-0">
                              {timeAgo(m.created_at)}
                            </span>
                          </div>
                          {info.context && (
                            <p className="text-[10px] font-bold uppercase tracking-wider text-brand/80">
                              {info.context}
                            </p>
                          )}
                          <p className="mt-1 line-clamp-2 text-xs italic text-ink/80">
                            "{info.text || m.body}"
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            {info.url && (
                              <Link
                                to={info.url}
                                onClick={async () => {
                                  if (isUnread && user) {
                                    await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
                                    qc.invalidateQueries({ queryKey: ["inbox-mentions", user.id] });
                                  }
                                  setOpen(false);
                                }}
                                className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-extrabold text-cream hover:opacity-90 inline-flex items-center gap-1"
                              >
                                View discussion →
                              </Link>
                            )}
                            {isUnread && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
                                  qc.invalidateQueries({ queryKey: ["inbox-mentions", user?.id] });
                                }}
                                className="text-[10px] font-bold text-muted-foreground hover:text-ink"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              (list.data ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">No announcements yet.</p>
              ) : (
                list.data?.map((n) => {
                  const isNew = Date.parse(n.created_at) > seenAt;
                  return (
                    <div key={n.id} className={`rounded-xl p-3 ${isNew ? "bg-brand/10" : "bg-card/60"}`}>
                      <div className="flex items-start gap-2">
                        {n.kind === "update" ? <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" /> : <Megaphone className="mt-0.5 size-4 shrink-0 text-brand" />}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold">{n.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink/70">{n.body}</p>
                          {n.image_path && <NotificationImage path={n.image_path} />}
                          {n.link_url && (
                            <a href={n.link_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-brand">
                              Open link <ExternalLink className="size-3" />
                            </a>
                          )}
                          <p className="mt-1 text-[10px] font-bold text-ink/40">{timeAgo(n.created_at)} ago</p>
                        </div>
                        {isAdmin && (
                          <button aria-label="Delete notification" onClick={() => remove(n.id)} className="p-1 text-ink/40">
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Owner-only: send a notification to everyone, optionally drafted by AI. */
export function SendNotification() {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"owner" | "update">("owner");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [notes, setNotes] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const aiWrite = useServerFn(writeUpdateSummary);

  const ai = useMutation({
    mutationFn: () => aiWrite({ data: { notes } }),
    onSuccess: (r) => {
      setTitle(r.title);
      setBody(r.body);
      setKind("update");
      toast.success("Summary drafted — review and send");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "AI failed"),
  });

  const send = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in again");
      let link_url: string | null = null;
      if (link.trim()) {
        const parsed = new URL(link.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Use a valid web link");
        link_url = parsed.toString();
      }
      const image_path = image ? await uploadImage(image, auth.user.id, "notifications") : null;
      const { error } = await supabase
        .from("notifications")
        .insert({ title: title.trim().slice(0, 45), body: body.trim().slice(0, 180), kind, image_path, link_url });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Notification sent to everyone");
      setTitle("");
      setBody("");
      setNotes("");
      setImage(null);
      setLink("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not send notification"),
  });

  if (!isAdmin) return null;
  return (
    <section className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
      <Button className="w-full" variant={open ? "outline" : "default"} onClick={() => setOpen(!open)}>
        <Megaphone className="size-4" /> {open ? "Close" : "Send notification"}
      </Button>
      {open && (
        <div className="mt-3 space-y-3">
          <div className="rounded-2xl bg-cream p-3 space-y-2">
            <p className="flex items-center gap-1 text-xs font-extrabold text-brand"><Sparkles className="size-3" /> AI update summary</p>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={3000}
              placeholder="List what changed, e.g. added syllabus stars, quest +1 button, bell icon…"
              className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
            <Button size="sm" variant="secondary" disabled={notes.trim().length < 3 || ai.isPending} onClick={() => ai.mutate()}>
              {ai.isPending ? "Writing…" : "Write summary with AI"}
            </Button>
          </div>
          <div className="flex gap-2">
            {(["owner", "update"] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${kind === k ? "bg-brand text-brand-foreground" : "bg-cream text-ink/65"}`}>
                {k === "owner" ? "Announcement" : "What's new"}
              </button>
            ))}
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={45} placeholder="Short title"
            className="w-full rounded-lg border border-border bg-background p-2 text-sm font-bold" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={180} placeholder="One short sentence"
            className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
          <input value={link} onChange={(e) => setLink(e.target.value)} type="url" placeholder="Optional web link"
            className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background p-2 text-sm font-bold">
            <ImagePlus className="size-4" /> {image ? image.name : "Add picture or GIF"}
            <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
          </label>
          {image && <Button type="button" size="sm" variant="ghost" onClick={() => setImage(null)}><X /> Remove picture</Button>}
          <Button className="w-full" disabled={!title.trim() || !body.trim() || send.isPending} onClick={() => send.mutate()}>
            {send.isPending ? "Sending…" : "Send to everyone"}
          </Button>
        </div>
      )}
    </section>
  );
}

function NotificationImage({ path }: { path: string }) {
  const url = useMediaUrl(path);
  if (!url.data) return null;
  return <img src={url.data} alt="Notification attachment" className="mt-2 max-h-36 w-full rounded-lg object-cover" />;
}
