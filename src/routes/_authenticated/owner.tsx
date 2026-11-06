import { ControlCenter } from "@/components/owner/ControlCenter";
import { FreemiumAdmin, KeysAdmin, ModerationAdmin, AnnouncementsAdmin, DonationsAdmin } from "@/components/owner/OwnerNewTabs";
import { OwnerStats, Moderation, RoleButtons } from "@/components/owner/OwnerExtras";
import { OwnerExams } from "@/components/owner/OwnerExams";
import { StudioBranding } from "@/components/owner/StudioBranding";
import { PageBuilder } from "@/components/owner/PageBuilder";
import { AppLayoutStudio } from "@/components/owner/AppLayoutStudio";
import { FieldsAdmin } from "@/components/owner/FieldsAdmin";
import { FeedbackInbox } from "@/components/FeedbackInbox";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

type TabKey = "users" | "circles" | "feedback" | "moderation" | "layout" | "control" | "branding" | "pages" | "fields" | "exams" | "ai" | "stats" | "freemium" | "keys" | "announcements" | "donations";
type GroupKey = "students" | "studio" | "content" | "system" | "monetise";
const TAB_LABELS: Record<TabKey, string> = { users: "Students", circles: "Circles", feedback: "Feedback", moderation: "Moderation", layout: "Edit App & Layout", control: "Control", branding: "Branding", pages: "Pages", fields: "Fields", exams: "Exams", ai: "Spark AI", stats: "Stats", freemium: "Freemium", keys: "Keys", announcements: "Announcements", donations: "Donations & Pay" };
const GROUPS: { key: GroupKey; label: string; tabs: [TabKey, ...TabKey[]] }[] = [
  { key: "students", label: "Students", tabs: ["users", "circles", "feedback", "moderation"] },
  { key: "studio", label: "Studio", tabs: ["layout", "control", "branding", "pages", "fields"] },
  { key: "content", label: "Content", tabs: ["exams", "ai"] },
  { key: "system", label: "System", tabs: ["stats"] },
  { key: "monetise", label: "Monetise", tabs: ["freemium", "keys", "donations", "announcements"] },
];

function Owner() {
  const isAdmin = useIsAdmin();
  const searchTab = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("tab") as TabKey | null) : null;
  const initialTab = searchTab && searchTab in TAB_LABELS ? searchTab : "users";
  const initialGroup = (GROUPS.find((g) => g.tabs.includes(initialTab))?.key ?? "students") as GroupKey;
  const [group, setGroup] = useState<GroupKey>(initialGroup);
  const [tab, setTab] = useState<TabKey>(initialTab);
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
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Owner sections">
          {GROUPS.map((g) => (
            <Button key={g.key} className="shrink-0" size="sm" variant={group === g.key ? "default" : "secondary"} onClick={() => { setGroup(g.key); setTab(g.tabs[0]); }}>
              {g.label}
            </Button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Owner tabs">
          {GROUPS.find((g) => g.key === group)!.tabs.map((t) => (
            <Button key={t} className="shrink-0" size="sm" variant={tab === t ? "default" : "ghost"} onClick={() => setTab(t)}>
              {TAB_LABELS[t]}
            </Button>
          ))}
        </div>
        {tab === "users" && <Users />}
        {tab === "circles" && <Circles />}
        {tab === "ai" && <AIKnowledge />}
        {tab === "layout" && <AppLayoutStudio />}
        {tab === "control" && <ControlCenter />}
        {tab === "exams" && <OwnerExams />}
        {tab === "feedback" && <FeedbackInbox />}
        {tab === "stats" && <OwnerStats />}
        {tab === "freemium" && <FreemiumAdmin />}
        {tab === "keys" && <KeysAdmin />}
        {tab === "announcements" && <AnnouncementsAdmin />}
        {tab === "donations" && <DonationsAdmin />}
        {tab === "moderation" && <Moderation />}
        {tab === "branding" && <StudioBranding />}
        {tab === "pages" && <PageBuilder />}
        {tab === "fields" && <FieldsAdmin />}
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
            <RoleButtons userId={r.user_id} />
            <BanButton userId={r.user_id} name={r.display_name} />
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

function BanButton({ userId, name }: { userId: string; name: string }) {
  const act = useMutation({
    mutationFn: async (action: "ban" | "clear") => {
      const { error } = await supabase.rpc("moderate_user", { _user: userId, _action: action });
      if (error) throw error;
      return action;
    },
    onSuccess: (a) => toast.success(a === "ban" ? `${name} is banned` : `${name} is unbanned`),
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="flex w-full gap-2 sm:w-auto">
      <Button size="sm" variant="destructive" className="flex-1" disabled={act.isPending}
        onClick={() => { if (window.confirm(`Ban ${name} from Study Spark?`)) act.mutate("ban"); }}>Ban</Button>
      <Button size="sm" variant="secondary" className="flex-1" disabled={act.isPending} onClick={() => act.mutate("clear")}>Unban</Button>
    </div>
  );
}
