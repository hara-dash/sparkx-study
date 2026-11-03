import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { CircleAvatar } from "@/components/CircleAvatar";
import { useIsAdmin, useUser } from "@/lib/auth";
import { CircleMembership } from "@/components/CircleMembership";
import { CommunityFeed } from "@/components/CommunityFeed";
import { ArrowUpRight, MessageCircle, Plus, Sparkles, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/circles/")({
  head: () => ({
    meta: [
      { title: "Study circles — Study Champ" },
      { name: "description", content: "Join or create a study circle and chat with its members." },
      { property: "og:title", content: "Study circles — Study Champ" },
      {
        property: "og:description",
        content: "Join or create a study circle and chat with its members.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CirclesPage,
});

const colors = ["brand", "accent", "mint", "ink"];

function CirclesPage() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const isAdmin = useIsAdmin();
  const removeCircle = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("delete_circle_as_admin", { _circle_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Circle removed");
      queryClient.invalidateQueries({ queryKey: ["circles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not remove circle"),
  });
  const [category, setCategory] = useState<"official" | "custom">("official");
  const [view, setView] = useState<"circles" | "community">("circles");
  const [kind, setKind] = useState<"official" | "custom">("official");

  const circles = useQuery({
    queryKey: ["circles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, avatar_path, is_official, is_listed, group_members(user_id)")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const createCircle = useMutation({
    mutationFn: async () => {
      if (!user || !name.trim()) return;
      const { data, error } = await supabase
        .from("groups")
        .insert({
          name: name.trim(),
          description: description.trim(),
          emoji: colors[Math.floor(Math.random() * colors.length)] ?? "brand",
          owner_id: user.id,
          is_official: isAdmin && kind === "official",
          is_listed: isAdmin && kind === "official",
        })
        .select("id")
        .single();
      if (error) throw error;
      // The add_circle_owner_member trigger already adds the owner as a member.
    },
    onSuccess: () => {
      setName("");
      setDescription("");
      setOpen(false);
      toast.success("Circle created");
      queryClient.invalidateQueries({ queryKey: ["circles"] });
      queryClient.invalidateQueries({ queryKey: ["my-circles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create circle"),
  });

  return (
    <AppShell>
      <div className="social-page space-y-6 pb-2">
      <div className="flex gap-2 border-b-2 border-ink/10 pb-4" role="tablist" aria-label="Social pages">
        {(["circles", "community"] as const).map((v) => (
          <Button
            key={v}
            role="tab"
            aria-selected={view === v}
            variant="ghost"
            onClick={() => setView(v)}
            className={`h-11 flex-1 rounded-2xl text-sm font-extrabold sm:flex-none sm:px-6 ${view === v ? "bg-ink text-cream hover:bg-ink/90 hover:text-cream" : "text-muted-foreground"}`}
          >
            {v === "circles" ? <Users /> : <MessageCircle />}
            {v === "circles" ? "Circles" : "Community"}
          </Button>
        ))}
      </div>
      {view === "circles" && (
        <header className="flex flex-wrap items-end justify-between gap-4 py-2">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase text-brand"><Sparkles className="size-4" /> Better together</p>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Your study circles.</h1>
            <p className="mt-2 text-sm text-muted-foreground">Find your people. Keep each other going.</p>
          </div>
          <Button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close new circle form" : "Create a new circle"} className="landing-cta h-11 rounded-2xl px-5 font-extrabold">
            {open ? <X /> : <Plus />} {open ? "Close" : "New circle"}
          </Button>
        </header>
      )}
      {open && (
        <div className="social-card p-5 sm:p-6">
          <h2 className="font-display text-xl">{isAdmin ? (kind === "official" ? "Start an official circle" : "Start a custom circle") : "Start a private circle"}</h2>
          {isAdmin && (
            <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Circle type">
              {(["official", "custom"] as const).map((k) => (
                <Button key={k} type="button" size="sm" role="radio" aria-checked={kind === k} variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>
                  {k === "official" ? "Official" : "Custom"}
                </Button>
              ))}
            </div>
          )}
          {!isAdmin && <p className="mt-2 text-sm text-muted-foreground">Invite friends with a link or QR code. The app owner can approve public discovery.</p>}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Circle name"
            className="mt-3 w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What's it for?"
            className="mt-2 w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35"
          />
          <Button
            onClick={() => createCircle.mutate()}
            disabled={createCircle.isPending || !name.trim()}
            className="mt-3 h-11 w-full rounded-2xl font-extrabold"
          >
            Create circle
          </Button>
        </div>
      )}

      {view === "community" ? (
        <>
          <CommunityFeed />
        </>
      ) : (
        <>
          <div className="flex items-center justify-between"><h2 className="font-display text-xl font-extrabold">Discover & connect</h2><span className="text-xs font-bold text-muted-foreground">{circles.data?.length ?? 0} circles</span></div>
          <div className="flex gap-2" role="tablist" aria-label="Circle types">
            {(["official", "custom"] as const).map((type) => <Button key={type} role="tab" aria-selected={category === type} variant={category === type ? "default" : "outline"} onClick={() => setCategory(type)}>{type === "official" ? "Official circles" : "Custom circles"}</Button>)}
          </div>
          {circles.isLoading && <p className="text-sm text-muted-foreground">Loading circles…</p>}
          {circles.isError && <p role="alert" className="text-sm text-destructive">Could not load circles.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
            {(circles.data ?? []).filter((circle) => category === "official" ? circle.is_official : !circle.is_official).map((circle) => {
              const joined = circle.group_members.some((m) => m.user_id === user?.id);
              return (
                <article key={circle.id} className="social-card social-circle flex min-w-0 flex-col overflow-hidden">
                  <div className={`flex items-center justify-between border-b border-ink/10 px-5 py-3 text-xs font-extrabold ${circle.emoji === "mint" ? "bg-mint text-ink" : circle.emoji === "accent" ? "bg-accent text-accent-foreground" : circle.emoji === "ink" ? "bg-ink text-cream" : "bg-brand/15 text-brand"}`}>
                    <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" /> {circle.is_official ? "Official circle" : circle.is_listed ? "Custom · approved" : "Custom · private"}</span>
                    <span>{joined ? "Joined ✓" : circle.is_listed ? "Open to join" : "Invitation only"}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-3">
                    <CircleAvatar name={circle.name} color={circle.emoji} path={circle.avatar_path} />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-display text-xl font-extrabold leading-tight">
                        {circle.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-ink/50">
                        {circle.group_members.length} member
                        {circle.group_members.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  {circle.description && (
                    <p className="mt-4 break-words text-sm leading-relaxed text-muted-foreground">{circle.description}</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                    {!joined && circle.is_listed && user && <CircleMembership circleId={circle.id} name={circle.name} userId={user.id} joined={false} />}
                    {(isAdmin || circle.owner_id === user?.id) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={removeCircle.isPending}
                        onClick={() =>
                          confirm(`Remove "${circle.name}" for everyone?`) &&
                          removeCircle.mutate(circle.id)
                        }
                        aria-label="Remove circle"
                        title="Remove circle"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    )}
                  {(joined || circle.owner_id === user?.id || isAdmin) && (
                    <Button asChild size="sm" variant="ghost" className="ml-auto rounded-xl font-extrabold text-ink">
                    <Link
                      to="/circles/$circleId"
                      params={{ circleId: circle.id }}
                    >
                      Open circle <ArrowUpRight />
                    </Link>
                    </Button>
                  )}
                  </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!circles.isLoading && !circles.isError && (circles.data ?? []).filter((circle) => category === "official" ? circle.is_official : !circle.is_official).length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No circles here yet.</p>}
        </>
      )}
      </div>
    </AppShell>
  );
}
