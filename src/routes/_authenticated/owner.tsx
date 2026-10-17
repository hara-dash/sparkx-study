import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration, timeAgo, useIsAdmin } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({
    meta: [
      { title: "Owner dashboard — Study Spark" },
      { name: "description", content: "Manage circles, Spark AI knowledge and student progress." },
      { property: "og:title", content: "Owner dashboard — Study Spark" },
      { property: "og:description", content: "Owner controls for Study Spark." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Owner,
});

const card = "rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";

function Owner() {
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<"users" | "circles" | "reports" | "ai">("users");
  if (!isAdmin)
    return (
      <AppShell>
        <div className={`${card} m-4 text-center`}>
          <p className="font-display text-lg">Owner only</p>
          <p className="text-sm text-muted-foreground">This area is only for the app owner.</p>
          <Link to="/you" className="mt-3 inline-block text-sm font-bold text-brand">Back to You</Link>
        </div>
      </AppShell>
    );
  return (
    <AppShell>
      <div className="space-y-4 p-4">
        <h1 className="font-display text-2xl">Owner dashboard 👑</h1>
        <div className="flex flex-wrap gap-2">
          {(["users", "circles", "reports", "ai"] as const).map((t) => (
            <Button key={t} size="sm" variant={tab === t ? "default" : "secondary"} onClick={() => setTab(t)}>
              {t === "users" ? "Students" : t === "circles" ? "Circles" : t === "reports" ? "Reports" : "Spark AI"}
            </Button>
          ))}
        </div>
        {tab === "users" && <Users />}
        {tab === "circles" && <Circles />}
        {tab === "reports" && <Reports />}
        {tab === "ai" && <AIKnowledge />}
      </div>
    </AppShell>
  );
}

function Users() {
  const q = useQuery({
    queryKey: ["owner-users"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_progress");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = q.data ?? [];
  return (
    <section className={card}>
      <p className="mb-3 text-sm text-muted-foreground">{rows.length} students</p>
      {q.isLoading && <p className="text-sm">Loading…</p>}
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-3">
            <div className="min-w-0">
              <p className="truncate font-bold">{r.display_name}</p>
              <p className="text-xs text-muted-foreground">
                {r.exam_choice} · {r.last_studied ? `studied ${timeAgo(r.last_studied)} ago` : "not studied yet"}
              </p>
            </div>
            <div className="text-right text-xs tabular-nums">
              <p className="font-extrabold">Today {formatDuration(Number(r.today_seconds))}</p>
              <p>Week {formatDuration(Number(r.week_seconds))}</p>
              <p className="text-muted-foreground">All {formatDuration(Number(r.total_seconds))} · {r.sparks}✨</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Circles() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["owner-circles"],
    queryFn: async () => {
      const [{ data: groups }, { data: members }] = await Promise.all([
        supabase.from("groups").select("id,name,emoji,created_at,is_official,is_listed").order("created_at", { ascending: false }),
        supabase.from("group_members").select("group_id"),
      ]);
      const counts = new Map<string, number>();
      (members ?? []).forEach((m) => counts.set(m.group_id, (counts.get(m.group_id) ?? 0) + 1));
      return (groups ?? []).map((g) => ({ ...g, members: counts.get(g.id) ?? 0 }));
    },
  });
  async function publish(id: string, listed: boolean) {
    const { error } = await supabase.from("groups").update({ is_listed: listed }).eq("id", id);
    if (error) return void toast.error(error.message);
    toast.success(listed ? "Circle approved for discovery" : "Circle is invitation-only");
    void qc.invalidateQueries({ queryKey: ["owner-circles"] });
    void qc.invalidateQueries({ queryKey: ["circles"] });
  }
  async function remove(id: string, name: string) {
    if (!confirm(`Delete circle "${name}" for everyone?`)) return;
    const { error } = await supabase.rpc("delete_circle_as_admin", { _circle_id: id });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Circle deleted");
    void qc.invalidateQueries({ queryKey: ["owner-circles"] });
  }
  return (
    <section className={`${card} space-y-2`}>
      {q.data?.length === 0 && <p className="text-sm text-muted-foreground">No circles yet.</p>}
      {q.data?.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-3">
          <p className="truncate font-bold">
            {g.emoji} {g.name} <span className="text-xs font-normal text-muted-foreground">· {g.members} members</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {!g.is_official && <Button size="sm" variant="outline" onClick={() => publish(g.id, !g.is_listed)}>{g.is_listed ? "Make private" : "Approve public"}</Button>}
            <Button asChild size="sm" variant="secondary">
              <Link to="/circle-settings/$circleId" params={{ circleId: g.id }}>Edit</Link>
            </Button>
            <Button size="sm" variant="destructive" onClick={() => remove(g.id, g.name)}>Delete</Button>
          </div>
        </div>
      ))}
    </section>
  );
}

function Reports() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["owner-reports"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_reports");
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["owner-reports"] });
  async function close(id: string, status: string) {
    const { error } = await supabase.from("content_reports").update({ status }).eq("id", id);
    if (error) return void toast.error(error.message);
    refresh();
  }
  async function removeContent(r: { id: string; post_id: string | null; comment_id: string | null; message_id: string | null }) {
    if (!confirm("Delete this content for everyone?")) return;
    const res = r.post_id
      ? await supabase.from("posts").delete().eq("id", r.post_id)
      : r.comment_id
        ? await supabase.from("post_comments").delete().eq("id", r.comment_id)
        : await supabase.from("messages").delete().eq("id", r.message_id!);
    if (res.error) return void toast.error(res.error.message);
    await close(r.id, "resolved");
    toast.success("Content deleted");
  }
  async function moderate(user: string | null, action: "mute" | "ban" | "clear") {
    if (!user) return;
    const { error } = await supabase.rpc("moderate_user", { _user: user, _action: action });
    if (error) return void toast.error(error.message);
    toast.success(action === "mute" ? "Muted for 24 hours" : action === "ban" ? "User banned" : "Restrictions cleared");
  }
  const rows = q.data ?? [];
  return (
    <section className={`${card} space-y-2`}>
      {q.isLoading && <p className="text-sm">Loading…</p>}
      {!q.isLoading && rows.length === 0 && <p className="text-sm text-muted-foreground">No reports. 🎉</p>}
      {rows.map((r) => (
        <div key={r.id} className={`space-y-2 rounded-2xl bg-cream p-3 ${r.status !== "open" ? "opacity-60" : ""}`}>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{r.post_id ? "Post" : r.comment_id ? "Comment" : "Chat message"} · {timeAgo(r.created_at)} ago</span>
            <span className="font-bold uppercase">{r.status}</span>
          </div>
          <p className="break-words text-sm">{r.target_body ?? <em>Content already removed</em>}</p>
          <p className="text-xs"><b>Reason:</b> {r.reason}</p>
          {r.status === "open" && (
            <div className="flex flex-wrap gap-1.5">
              {r.target_body && <Button size="sm" variant="destructive" onClick={() => removeContent(r)}>Delete content</Button>}
              <Button size="sm" variant="outline" onClick={() => moderate(r.target_user, "mute")}>Mute 24h</Button>
              <Button size="sm" variant="outline" onClick={() => moderate(r.target_user, "ban")}>Ban</Button>
              <Button size="sm" variant="secondary" onClick={() => close(r.id, "dismissed")}>Dismiss</Button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

function AIKnowledge() {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void supabase
      .from("app_settings")
      .select("value")
      .eq("key", "spark_ai_knowledge")
      .maybeSingle()
      .then(({ data }) => setValue(data?.value ?? ""));
  }, []);
  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from("app_settings")
      .upsert({ key: "spark_ai_knowledge", value: value.slice(0, 6000), updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Spark AI knowledge saved");
  }
  return (
    <section className={`${card} space-y-3`}>
      <p className="text-sm text-muted-foreground">
        Spark AI reads this before every answer — add app info, study tips, rules or announcements.
      </p>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={6000}
        rows={10}
        className="w-full rounded-2xl bg-cream p-3 text-sm outline-none ring-1 ring-border"
        placeholder="e.g. Study Spark was made by Hara. Our Telegram bot shares free notes…"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{value.length}/6000</span>
        <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save knowledge"}</Button>
      </div>
    </section>
  );
}
