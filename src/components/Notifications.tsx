import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, ExternalLink, ImagePlus, Megaphone, Sparkles, Trash2, X } from "lucide-react";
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
  const unread = (list.data ?? []).filter((n) => Date.parse(n.created_at) > seenAt).length;
  return { list, unread, seenAt };
}

export function NotificationBell() {
  const { user } = useUser();
  const qc = useQueryClient();
  const isAdmin = useIsAdmin();
  const { list, unread, seenAt } = useNotifications(user?.id);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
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
        <div className="absolute bottom-auto right-0 z-[100] mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl md:bottom-12 md:left-0 md:right-auto md:mt-0">
          <p className="px-2 py-1 text-xs font-extrabold uppercase tracking-widest text-ink/50">Notifications</p>
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {(list.data ?? []).length === 0 && <p className="p-3 text-sm text-ink/50">Nothing yet.</p>}
            {list.data?.map((n) => {
              const isNew = Date.parse(n.created_at) > seenAt;
              return (
                <div key={n.id} className={`rounded-xl p-3 ${isNew ? "bg-brand/10" : "bg-cream/60"}`}>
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
            })}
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
