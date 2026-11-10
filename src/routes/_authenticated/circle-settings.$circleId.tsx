import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { CircleInvite } from "@/components/CircleInvite";
import { CircleMembership } from "@/components/CircleMembership";
import { CircleAvatar } from "@/components/CircleAvatar";
import { Button } from "@/components/ui/button";
import { useIsAdmin, useUser } from "@/lib/auth";
import { withProfiles } from "@/lib/public-profiles";
import { IMAGE_ACCEPT, uploadImage } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/circle-settings/$circleId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Circle settings — Study Spark" },
      { name: "description", content: "Change your study circle's name, photo and members." },
      { property: "og:title", content: "Circle settings — Study Spark" },
      { property: "og:description", content: "Change your study circle's name, photo and members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CircleSettings,
});

function CircleSettings() {
  const { circleId } = Route.useParams();
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");

  const circle = useQuery({
    queryKey: ["circle-settings", circleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, avatar_path, is_official, is_listed, weekly_goal_hours, group_members(user_id)")
        .eq("id", circleId)
        .single();
      if (error) throw error;
      return { ...data, group_members: await withProfiles(data.group_members) };
    },
  });

  useEffect(() => {
    if (circle.data) {
      setName(circle.data.name);
      setDescription(circle.data.description);
      setGoal(String(circle.data.weekly_goal_hours ?? ""));
    }
  }, [circle.data]);

  const canEdit = isAdmin || (!!user && circle.data?.owner_id === user.id);
  const refresh = () => {
    for (const k of ["circle-settings", "circle", "circles", "my-circles"])
      qc.invalidateQueries({ queryKey: [k] });
  };

  const save = useMutation({
    mutationFn: async (patch: { name?: string; description?: string; avatar_path?: string | null; weekly_goal_hours?: number | null }) => {
      const { error } = await supabase.from("groups").update(patch).eq("id", circleId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Circle updated");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  const photo = useMutation({
    mutationFn: async (file: File) => {
      if (!user) return;
      const path = await uploadImage(file, user.id, "circles");
      const { error } = await supabase.from("groups").update({ avatar_path: path }).eq("id", circleId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Circle photo updated");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });

  const kick = useMutation({
    mutationFn: async (uid: string) => {
      const { error } = await supabase
        .from("group_members")
        .delete()
        .eq("group_id", circleId)
        .eq("user_id", uid);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Member removed");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not remove member"),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("delete_circle_as_admin", { _circle_id: circleId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Circle deleted");
      refresh();
      void navigate({ to: "/circles" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete"),
  });

  const back = (
    <Link
      to="/circles/$circleId"
      params={{ circleId }}
      className="flex items-center gap-1 rounded-full bg-card px-4 py-2 text-xs font-extrabold text-ink/60"
    >
      <ArrowLeft className="size-3.5" /> Back
    </Link>
  );

  if (circle.isLoading) return <AppShell action={back}><p className="text-sm text-ink/50">Loading…</p></AppShell>;
  const joined = circle.data?.group_members.some((m) => m.user_id === user?.id) ?? false;
  if (!circle.data || (!canEdit && !joined))
    return (
      <AppShell action={back}>
        <p className="rounded-3xl bg-card p-4 text-sm font-semibold text-ink/60">
          This circle is unavailable.
        </p>
      </AppShell>
    );

  const c = circle.data;
  return (
    <AppShell action={back}>
      <h1 className="font-display text-2xl">Circle settings</h1>

      {canEdit && <>
      <CircleInvite circleId={circleId} />
      <section className="space-y-3 rounded-3xl bg-card p-4">
        <h2 className="font-display text-base">Photo</h2>
        <div className="flex items-center gap-4">
          <CircleAvatar name={c.name} color={c.emoji} path={c.avatar_path} size="lg" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-extrabold text-brand-foreground">
              <ImagePlus className="size-4" /> {photo.isPending ? "Uploading…" : "Change photo"}
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                className="sr-only"
                disabled={photo.isPending}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) photo.mutate(f);
                }}
              />
            </label>
            {c.avatar_path && (
              <Button size="sm" variant="outline" onClick={() => save.mutate({ avatar_path: null })}>
                Remove photo
              </Button>
            )}
          </div>
        </div>
      </section>

      <form
        className="space-y-3 rounded-3xl bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return void toast.error("Name can't be empty");
          save.mutate({ name: name.trim().slice(0, 60), description: description.trim().slice(0, 280), weekly_goal_hours: goal.trim() ? Math.min(5000, Math.max(1, Math.round(Number(goal)))) : null });
        }}
      >
        <h2 className="font-display text-base">Name, description & goal</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          aria-label="Circle name"
          className="w-full rounded-xl border border-border bg-background p-2.5 text-sm font-bold"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={280}
          rows={3}
          aria-label="Circle description"
          className="w-full rounded-xl border border-border bg-background p-2.5 text-sm"
        />
        <label className="block text-xs font-bold">Weekly goal for the whole circle (hours)
          <input type="number" min={1} max={5000} value={goal} onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. 100" className="mt-1 w-full rounded-lg border border-border bg-background p-2 text-sm" />
        </label>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save changes"}
        </Button>
      </form>

      <section className="space-y-2 rounded-3xl bg-card p-4">
        <h2 className="font-display text-base">Members · {c.group_members.length}</h2>
        <ul className="space-y-2">
          {c.group_members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate font-semibold">
                {m.profiles?.display_name ?? "Student"}
                {m.user_id === c.owner_id && <span className="ml-1 text-xs text-brand">· owner</span>}
              </span>
              {m.user_id !== user?.id && (
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={kick.isPending}
                  onClick={() => kick.mutate(m.user_id)}
                >
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-card p-4">
        <Button
          variant="destructive"
          disabled={remove.isPending}
          onClick={() => confirm(`Delete "${c.name}" for everyone?`) && remove.mutate()}
        >
          <Trash2 className="size-4" /> Delete circle
        </Button>
      </section>
      </>}
      {joined && user && <section className="border-t border-border py-4"><h2 className="mb-3 font-display text-base">Membership</h2><CircleMembership circleId={circleId} name={c.name} userId={user.id} joined /></section>}
    </AppShell>
  );
}
