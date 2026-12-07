import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { CircleAvatar } from "@/components/CircleAvatar";
import { useIsAdmin, useUser } from "@/lib/auth";
import { CircleMembership } from "@/components/CircleMembership";
import { useCirclesUiVersion } from "@/lib/app-config";
import { CirclesLobbyV2 } from "@/components/circles/CirclesLobbyV2";
import {
  ArrowUpRight,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
  Search,
  Flame,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/circles/")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Study circles — Study SparkX" },
      { name: "description", content: "Join or create a study circle and chat with its members." },
      { property: "og:title", content: "Study circles — Study SparkX" },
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

const COLOR_THEMES = [
  { id: "brand", label: "Flame Orange", emoji: "🔥", dotClass: "bg-brand" },
  { id: "accent", label: "Amber Gold", emoji: "🌟", dotClass: "bg-accent" },
  { id: "mint", label: "Emerald Mint", emoji: "🌿", dotClass: "bg-mint" },
  { id: "ink", label: "Midnight Obsidian", emoji: "🌑", dotClass: "bg-ink" },
];
const colors = COLOR_THEMES.map((t) => t.id);

type FilterTab = "all" | "joined" | "official" | "custom";

function CirclesPage() {
  const circlesUiVersion = useCirclesUiVersion();

  if (circlesUiVersion === "v2") {
    return <CirclesLobbyV2 />;
  }

  return <ClassicCirclesLobby />;
}

function ClassicCirclesLobby() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [selectedColor, setSelectedColor] = useState("brand");
  const [tab, setTab] = useState<FilterTab>("all");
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
          emoji: selectedColor,
          owner_id: user.id,
          is_official: isAdmin && kind === "official",
          is_listed: isAdmin && kind === "official",
        })
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      setDescription("");
      setOpen(false);
      toast.success("Circle created! Time to invite study partners.");
      queryClient.invalidateQueries({ queryKey: ["circles"] });
      queryClient.invalidateQueries({ queryKey: ["my-circles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create circle"),
  });

  const filteredCircles = useMemo(() => {
    let list = circles.data ?? [];
    if (tab === "joined" && user) {
      list = list.filter((c) => c.group_members.some((m) => m.user_id === user.id));
    } else if (tab === "official") {
      list = list.filter((c) => c.is_official);
    } else if (tab === "custom") {
      list = list.filter(
        (c) =>
          !c.is_official &&
          (c.is_listed ||
            c.owner_id === user?.id ||
            isAdmin ||
            c.group_members.some((m) => m.user_id === user?.id)),
      );
    } else {
      // 'all' tab: Show official circles, listed/approved custom circles, or circles the user belongs to/owns
      list = list.filter(
        (c) =>
          c.is_official ||
          c.is_listed ||
          c.owner_id === user?.id ||
          isAdmin ||
          c.group_members.some((m) => m.user_id === user?.id),
      );
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [circles.data, tab, search, user, isAdmin]);

  const totalMembers = useMemo(() => {
    return (circles.data ?? []).reduce((acc, c) => acc + (c.group_members?.length || 0), 0);
  }, [circles.data]);

  return (
    <AppShell>
      <div className="social-page space-y-6 pb-6">
        {/* Header link to board */}
        <div className="flex justify-end">
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-extrabold text-muted-foreground">
            <Link to="/board"><MessageCircle className="size-4 mr-1.5" /> Community feed</Link>
          </Button>
        </div>

        {/* Hero header */}
        <header className="flex flex-wrap items-end justify-between gap-4 py-2">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase text-brand">
              <Sparkles className="size-4" /> Study Better Together
            </p>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Study Circles</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Connect with fellow students, discuss tough questions, and motivate each other.
            </p>
          </div>
          <Button
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close new circle form" : "Create a new circle"}
            className="landing-cta h-11 rounded-2xl px-5 font-extrabold shadow-sm active:scale-95 transition-transform"
          >
            {open ? <X className="size-4 mr-1.5" /> : <Plus className="size-4 mr-1.5" />}{" "}
            {open ? "Close" : "New Circle"}
          </Button>
        </header>

        {/* Stats highlight cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-card p-3.5 ring-1 ring-border/50 text-center">
            <p className="font-display text-2xl font-black text-ink">{circles.data?.length ?? 0}</p>
            <p className="text-[11px] font-bold text-ink/50 uppercase tracking-wide">Circles</p>
          </div>
          <div className="rounded-2xl bg-card p-3.5 ring-1 ring-border/50 text-center">
            <p className="font-display text-2xl font-black text-brand">{totalMembers}</p>
            <p className="text-[11px] font-bold text-ink/50 uppercase tracking-wide">Students</p>
          </div>
          <div className="rounded-2xl bg-card p-3.5 ring-1 ring-border/50 text-center">
            <p className="font-display text-2xl font-black text-accent flex items-center justify-center gap-1">
              <Flame className="size-5 fill-accent" /> Live
            </p>
            <p className="text-[11px] font-bold text-ink/50 uppercase tracking-wide">Focus Rooms</p>
          </div>
        </div>

        {/* Create modal/form */}
        {open && (
          <div className="social-card p-5 sm:p-6 rounded-3xl space-y-4 border-2 border-brand/20">
            <h2 className="font-display text-xl font-bold">
              {isAdmin ? (kind === "official" ? "Start an official circle" : "Start a custom circle") : "Create your study circle"}
            </h2>
            <div className="space-y-3">
              <input
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                placeholder="Circle name (e.g. JEE Rankers 2026, Organic Chem Club)"
                className="w-full rounded-2xl border border-ink/10 bg-card px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
              />
              <textarea
                value={description}
                maxLength={160}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief goal or rules (e.g. Daily 6-hour focus & doubt clearing)"
                rows={2}
                className="w-full rounded-2xl border border-ink/10 bg-card px-4 py-3 text-sm font-semibold outline-none focus:border-brand resize-none"
              />

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-ink/70">Circle Theme Color</label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_THEMES.map((theme) => {
                    const active = selectedColor === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setSelectedColor(theme.id)}
                        className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all border ${
                          active
                            ? "border-brand bg-brand/10 text-foreground ring-2 ring-brand/30 shadow-xs"
                            : "border-ink/10 bg-card text-ink/65 hover:bg-muted/50"
                        }`}
                      >
                        <span className={`size-3 rounded-full ${theme.dotClass} shrink-0`} />
                        <span>{theme.emoji} {theme.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAdmin && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={kind === "official" ? "default" : "outline"}
                    onClick={() => setKind("official")}
                  >
                    Official
                  </Button>
                  <Button
                    size="sm"
                    variant={kind === "custom" ? "default" : "outline"}
                    onClick={() => setKind("custom")}
                  >
                    Custom
                  </Button>
                </div>
              )}
            </div>
            <Button
              disabled={createCircle.isPending || !name.trim()}
              onClick={() => createCircle.mutate()}
              className="w-full rounded-2xl font-extrabold"
            >
              {createCircle.isPending ? "Creating circle..." : "Launch Circle"}
            </Button>
          </div>
        )}

        {/* Search & Tabs */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 size-4 text-ink/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circles by name or topic..."
              className="w-full rounded-2xl bg-card pl-11 pr-4 py-3 text-sm font-semibold outline-none ring-1 ring-border/60 focus:ring-brand placeholder:text-ink/35"
            />
          </div>

          <div data-tour="circles-tabs" className="flex gap-2 overflow-x-auto pb-1" role="tablist">
            {[
              { id: "all", label: "All Circles" },
              { id: "joined", label: "My Circles" },
              { id: "official", label: "Official" },
              { id: "custom", label: "Custom" },
            ].map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id as FilterTab)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
                  tab === t.id
                    ? "bg-brand text-brand-foreground shadow-sm"
                    : "bg-card text-ink/65 hover:text-ink ring-1 ring-border/50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {circles.isLoading && <p className="text-sm text-muted-foreground py-6 text-center">Loading circles…</p>}
        {circles.isError && <p role="alert" className="text-sm text-destructive py-6 text-center">Could not load circles.</p>}

        {/* Circles Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredCircles.map((circle) => {
            const joined = circle.group_members.some((m) => m.user_id === user?.id);
            return (
              <article
                key={circle.id}
                className="social-card social-circle flex min-w-0 flex-col overflow-hidden rounded-3xl transition-all duration-200 hover:shadow-md"
              >
                <div
                  className={`flex items-center justify-between border-b border-ink/10 px-5 py-2.5 text-xs font-extrabold ${
                    circle.emoji === "mint"
                      ? "bg-mint text-ink"
                      : circle.emoji === "accent"
                      ? "bg-accent text-accent-foreground"
                      : circle.emoji === "ink"
                      ? "bg-ink text-cream"
                      : "bg-brand/15 text-brand"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-3.5" />
                    <span>
                      {circle.emoji === "mint"
                        ? "🌿 Mint"
                        : circle.emoji === "accent"
                        ? "🌟 Amber"
                        : circle.emoji === "ink"
                        ? "🌑 Obsidian"
                        : "🔥 Flame"}{" "}
                      ·{" "}
                      {circle.is_official
                        ? "Official Circle"
                        : circle.is_listed
                        ? "Public Community"
                        : "Private Circle"}
                    </span>
                  </span>
                  <span>{joined ? "Joined ✓" : "Open"}</span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-3">
                    <CircleAvatar name={circle.name} color={circle.emoji} path={circle.avatar_path} />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-display text-xl font-black leading-tight text-ink">
                        <Link to="/circles/$circleId" params={{ circleId: circle.id }} className="hover:underline">
                          {circle.name}
                        </Link>
                      </h3>
                      <p className="text-[11px] font-bold text-ink/50 mt-0.5">
                        {circle.group_members.length} student{circle.group_members.length === 1 ? "" : "s"} enrolled
                      </p>
                    </div>
                  </div>

                  {circle.description && (
                    <p className="mt-3 break-words text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {circle.description}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5 border-t border-ink/5">
                    {!joined && circle.is_listed && user && (
                      <CircleMembership circleId={circle.id} name={circle.name} userId={user.id} joined={false} />
                    )}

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
                        className="text-muted-foreground hover:text-destructive size-9"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}

                    {(joined || circle.is_listed || circle.owner_id === user?.id || isAdmin) && (
                      <Button
                        asChild
                        size="sm"
                        className="ml-auto rounded-xl font-black text-xs bg-brand text-brand-foreground hover:bg-brand/90"
                      >
                        <Link to="/circles/$circleId" params={{ circleId: circle.id }}>
                          Open Circle <ArrowUpRight className="size-3.5 ml-1" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {!circles.isLoading && !circles.isError && filteredCircles.length === 0 && (
          <div className="py-12 text-center rounded-3xl bg-card p-8 ring-1 ring-border/50 space-y-2">
            <p className="font-display text-lg font-bold">No circles found</p>
            <p className="text-xs text-muted-foreground">
              {search ? `Nothing matches "${search}". Try a different keyword.` : "Be the first to create a study circle!"}
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
