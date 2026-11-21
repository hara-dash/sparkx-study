import { useState, useMemo } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { useIsAdmin, useUser } from "@/lib/auth";
import { CircleMembership } from "@/components/CircleMembership";
import { useLiveStudyPeers, readLocalRunningStudy } from "@/lib/live-study-presence";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Flame,
  Users,
  Search,
  Plus,
  X,
  ArrowRight,
  ShieldCheck,
  Compass,
  MessageCircle,
  Play,
  CheckCircle2,
} from "lucide-react";

export type FilterTab = "all" | "live" | "joined" | "official";

export interface CircleThemeConfig {
  id: string;
  label: string;
  icon: string;
  dotClass: string;
  glowClass: string;
  badgeClass: string;
}

export const CIRCLE_THEMES: CircleThemeConfig[] = [
  {
    id: "brand",
    label: "Flame Orange",
    icon: "🔥",
    dotClass: "bg-brand",
    glowClass: "from-[#FF5A36]/25 to-[#FF8A00]/10 border-[#FF5A36]/40 text-[#FF5A36]",
    badgeClass: "bg-brand/15 text-brand border-brand/30",
  },
  {
    id: "accent",
    label: "Amber Gold",
    icon: "🌟",
    dotClass: "bg-accent",
    glowClass: "from-amber-500/25 to-yellow-500/10 border-amber-500/40 text-amber-400",
    badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  {
    id: "mint",
    label: "Emerald Mint",
    icon: "🌿",
    dotClass: "bg-mint",
    glowClass: "from-emerald-500/25 to-teal-500/10 border-emerald-500/40 text-emerald-400",
    badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  {
    id: "cyan",
    label: "Celestial Cyan",
    icon: "⚡",
    dotClass: "bg-sky-500",
    glowClass: "from-sky-500/25 to-cyan-500/10 border-sky-500/40 text-sky-400",
    badgeClass: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  },
  {
    id: "purple",
    label: "Arcane Purple",
    icon: "🔮",
    dotClass: "bg-purple-500",
    glowClass: "from-purple-500/25 to-indigo-500/10 border-purple-500/40 text-purple-400",
    badgeClass: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  },
  {
    id: "ink",
    label: "Midnight Obsidian",
    icon: "🌑",
    dotClass: "bg-slate-500",
    glowClass: "from-slate-600/30 to-slate-800/20 border-slate-500/40 text-slate-300",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
];

export function resolveCircleVisual(rawEmoji?: string | null): CircleThemeConfig {
  const str = (rawEmoji || "").trim();
  const matched = CIRCLE_THEMES.find((t) => t.id === str);
  if (matched) return matched;
  // If it's an explicit emoji character (e.g. 🎯, 📚, 💻)
  if (str && str.length <= 4) {
    return {
      id: "custom",
      label: "Custom",
      icon: str,
      dotClass: "bg-brand",
      glowClass: "from-brand/25 to-amber-500/10 border-brand/40 text-brand",
      badgeClass: "bg-brand/15 text-brand border-brand/30",
    };
  }
  return CIRCLE_THEMES[0];
}

export function CirclesLobbyV2() {
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedThemeId, setSelectedThemeId] = useState("brand");
  const [isOfficialChoice, setIsOfficialChoice] = useState(false);

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");

  const livePeers = useLiveStudyPeers();
  const localStudy = readLocalRunningStudy();

  // Fetch all circles and members
  const circles = useQuery({
    queryKey: ["circles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select("id, name, description, emoji, owner_id, avatar_path, is_official, is_listed, weekly_goal_hours, created_at, group_members(user_id)")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Query active study sessions for live indicators
  const activeSessionsQuery = useQuery({
    queryKey: ["all-circles-live-sessions"],
    refetchInterval: 15_000,
    queryFn: async () => {
      const cutoff = new Date(Date.now() - 45 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("study_sessions")
        .select("user_id, started_at, is_active")
        .gte("started_at", cutoff)
        .eq("is_active", true);
      if (error) return [];
      return data ?? [];
    },
  });

  const activeUserIds = useMemo(() => {
    const set = new Set<string>();
    (activeSessionsQuery.data ?? []).forEach((s) => set.add(s.user_id));
    Object.values(livePeers).forEach((p) => set.add(p.user_id));
    if (localStudy?.running && user?.id) set.add(user.id);
    return set;
  }, [activeSessionsQuery.data, livePeers, localStudy, user]);

  // Compute live count per circle
  const circleLiveCounts = useMemo(() => {
    const map = new Map<string, number>();
    (circles.data ?? []).forEach((c) => {
      let count = 0;
      (c.group_members ?? []).forEach((m) => {
        if (activeUserIds.has(m.user_id)) count++;
      });
      map.set(c.id, count);
    });
    return map;
  }, [circles.data, activeUserIds]);

  const totalGlobalActive = useMemo(() => {
    return activeUserIds.size;
  }, [activeUserIds]);

  const createCircle = useMutation({
    mutationFn: async () => {
      if (!user || !name.trim()) return;
      const { data, error } = await supabase
        .from("groups")
        .insert({
          name: name.trim(),
          description: description.trim(),
          emoji: selectedThemeId,
          owner_id: user.id,
          is_official: isAdmin && isOfficialChoice,
          is_listed: true,
        })
        .select("id")
        .single();
      if (error) throw error;

      // Automatically join newly created circle
      await supabase.from("group_members").insert({
        group_id: data.id,
        user_id: user.id,
      });

      return data.id;
    },
    onSuccess: (newCircleId) => {
      toast.success("Circle created successfully! Entering study hall...");
      void queryClient.invalidateQueries({ queryKey: ["circles"] });
      void queryClient.invalidateQueries({ queryKey: ["my-circles"] });
      setOpenCreate(false);
      setName("");
      setDescription("");
      if (newCircleId) {
        void navigate({ to: "/circles/$circleId", params: { circleId: newCircleId } });
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to create circle"),
  });

  // Filtered Circles List
  const filteredCircles = useMemo(() => {
    let list = circles.data ?? [];

    if (tab === "joined" && user) {
      list = list.filter((c) => c.group_members?.some((m) => m.user_id === user.id) || c.owner_id === user.id);
    } else if (tab === "official") {
      list = list.filter((c) => c.is_official);
    } else if (tab === "live") {
      list = list.filter((c) => (circleLiveCounts.get(c.id) ?? 0) > 0);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q))
      );
    }

    // Sort: Live studying circles first, then official, then alphabetical
    return [...list].sort((a, b) => {
      const liveA = circleLiveCounts.get(a.id) ?? 0;
      const liveB = circleLiveCounts.get(b.id) ?? 0;
      if (liveB !== liveA) return liveB - liveA;
      if (a.is_official !== b.is_official) return a.is_official ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [circles.data, tab, search, user, circleLiveCounts]);

  const mostActiveCircle = useMemo(() => {
    let maxLive = 0;
    let topCircle: (typeof circles.data)[0] | null = null;
    (circles.data ?? []).forEach((c) => {
      const live = circleLiveCounts.get(c.id) ?? 0;
      if (live > maxLive) {
        maxLive = live;
        topCircle = c;
      }
    });
    return topCircle;
  }, [circles.data, circleLiveCounts]);

  const totalMembersCount = useMemo(() => {
    return (circles.data ?? []).reduce((acc, c) => acc + (c.group_members?.length || 0), 0);
  }, [circles.data]);

  return (
    <AppShell>
      <div className="space-y-6 pb-12 max-w-6xl mx-auto">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground font-semibold">
            <span className="flex items-center gap-1.5 text-brand font-bold">
              <Compass className="size-3.5" /> Study Spark
            </span>
            <span>/</span>
            <span className="text-foreground font-extrabold">Study Circles</span>
          </div>
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold text-muted-foreground hover:text-foreground">
            <Link to="/feed">
              <MessageCircle className="size-3.5 mr-1.5" /> Community Feed
            </Link>
          </Button>
        </div>

        {/* Hero Card: Aesthetic, High-End Obsidian Glass */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#131625] via-[#0E101A] to-[#0A0C14] p-6 sm:p-8 text-white shadow-2xl">
          <div className="absolute -top-24 -right-24 size-80 rounded-full bg-brand/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 size-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 border border-brand/30 px-3 py-1 text-xs font-black uppercase tracking-wider text-brand">
                  <Sparkles className="size-3.5" /> Virtual Study Library
                </span>

                {totalGlobalActive > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400">
                    <span className="relative flex size-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                    </span>
                    <span>{totalGlobalActive} studying now</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-white/60">
                    <span>Synchronous Desks Ready</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white">
                Study Circles
              </h1>

              <p className="text-xs sm:text-sm text-white/70 leading-relaxed max-w-xl">
                Take a desk, focus with 3D avatars, run synchronized timers, and keep your daily streak alive with your peers.
              </p>

              <div className="flex items-center gap-4 pt-1 text-xs font-bold text-white/60 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Users className="size-3.5 text-brand" />
                  <span>{totalMembersCount} students joined</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <span className="text-amber-400">🏛️</span>
                  <span>{circles.data?.length ?? 0} active circles</span>
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              <Button
                onClick={() => setOpenCreate(true)}
                className="rounded-2xl h-11 px-6 font-display font-extrabold text-xs uppercase tracking-wider bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white shadow-lg shadow-[#FF5A36]/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus className="size-4" />
                <span>Create Circle</span>
              </Button>

              {mostActiveCircle && (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-2xl h-11 px-5 font-bold text-xs bg-white/5 hover:bg-white/10 border-white/15 text-white backdrop-blur-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Link to="/circles/$circleId" params={{ circleId: mostActiveCircle.id }}>
                    <Play className="size-3.5 fill-emerald-400 text-emerald-400" />
                    <span>Quick Enter: {mostActiveCircle.name}</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Clean Filter & Search Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Segmented Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist">
            {[
              { id: "all", label: "All Circles" },
              { id: "live", label: "Live Desks 🔥", badge: totalGlobalActive > 0 ? String(totalGlobalActive) : null },
              { id: "joined", label: "My Circles" },
              { id: "official", label: "Official ⭐" },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as FilterTab)}
                  className={`shrink-0 px-4 py-2 rounded-2xl font-display font-extrabold text-xs transition-all flex items-center gap-1.5 cursor-pointer border ${
                    active
                      ? "bg-foreground text-background border-foreground shadow-sm"
                      : "bg-card text-muted-foreground border-border/80 hover:text-foreground hover:border-border"
                  }`}
                >
                  <span>{t.label}</span>
                  {t.badge && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${active ? "bg-background text-foreground" : "bg-emerald-500/20 text-emerald-500"}`}>
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circles by name or topic…"
              className="w-full pl-9 pr-8 py-2 rounded-2xl bg-card border border-border/80 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Circles Grid */}
        {filteredCircles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border/80 bg-card/40 p-12 text-center space-y-4">
            <div className="mx-auto size-14 rounded-full bg-muted/40 flex items-center justify-center text-muted-foreground">
              <Users className="size-7" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-display font-black text-lg text-foreground">No Study Circles Found</h3>
              <p className="text-xs text-muted-foreground">
                {search || tab !== "all"
                  ? "Try clearing your search or switching filter tabs to discover more rooms."
                  : "Be the pioneer! Create a study circle and invite classmates to study together."}
              </p>
            </div>
            <Button
              onClick={() => setOpenCreate(true)}
              className="rounded-2xl font-bold text-xs bg-brand text-white hover:bg-brand/90 px-5 py-2.5"
            >
              <Plus className="size-3.5 mr-1" /> Create a Circle
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCircles.map((circle) => {
              const liveCount = circleLiveCounts.get(circle.id) ?? 0;
              const isMember = circle.group_members?.some((m) => m.user_id === user?.id) || circle.owner_id === user?.id;
              const isOwner = circle.owner_id === user?.id;
              const memberCount = circle.group_members?.length ?? 0;
              const theme = resolveCircleVisual(circle.emoji);

              return (
                <motion.div
                  key={circle.id}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.16 }}
                  className="group relative rounded-3xl border border-border/80 bg-card/90 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5 p-5 flex flex-col justify-between gap-4 transition-all overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Theme Avatar with Glowing Gradient Border */}
                      <div className={`size-12 rounded-2xl bg-gradient-to-br ${theme.glowClass} border flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform shadow-sm`}>
                        {theme.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display font-extrabold text-base text-foreground truncate group-hover:text-brand transition-colors">
                            {circle.name}
                          </h3>
                          {circle.is_official && (
                            <span title="Official Study Spark Circle">
                              <ShieldCheck className="size-4 text-brand shrink-0" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Users className="size-3 text-muted-foreground" />
                          <span>{memberCount} {memberCount === 1 ? "student" : "students"}</span>
                          {isOwner && (
                            <span className="ml-1 text-[10px] font-black uppercase text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded">
                              Owner
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Live Studying Indicator */}
                    {liveCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-black text-emerald-500 shrink-0 animate-pulse">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        <span>{liveCount} studying</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-full">
                        {theme.label.split(" ")[0]}
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed min-h-[34px]">
                    {circle.description || "A dedicated study room for students to focus, track milestones, and keep streaks alive."}
                  </p>

                  {/* Card Bottom: Action CTA */}
                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                      <span className={`size-2 rounded-full ${theme.dotClass}`} />
                      <span>{theme.label}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isMember ? (
                        <Button
                          asChild
                          size="sm"
                          className="rounded-xl font-display font-extrabold text-xs bg-foreground text-background hover:bg-brand hover:text-white transition-all px-3.5 py-1.5 h-auto cursor-pointer gap-1"
                        >
                          <Link to="/circles/$circleId" params={{ circleId: circle.id }}>
                            <span>Study Hall</span>
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </Button>
                      ) : (
                        <CircleMembership
                          circleId={circle.id}
                          joined={false}
                          name={circle.name}
                          userId={user?.id || ""}
                        />
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Modal: Create Circle */}
        <AnimatePresence>
          {openCreate && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-[#12141C] text-white shadow-2xl p-6 sm:p-7 space-y-5 overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-xl font-black text-white flex items-center gap-2">
                      <Sparkles className="size-4 text-brand" />
                      <span>Create a Study Circle</span>
                    </h3>
                    <p className="text-xs text-white/60">
                      Create your virtual library room and invite study partners.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenCreate(false)}
                    className="size-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void createCircle.mutateAsync();
                  }}
                  className="space-y-4"
                >
                  {/* Name Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                      Circle Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      maxLength={40}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. JEE 2026 Advanced Sprint, Late Night Code"
                      className="w-full rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-sm font-medium text-white placeholder:text-white/30 focus:outline-none focus:border-brand"
                    />
                  </div>

                  {/* Description Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                      Goal or Rules
                    </label>
                    <textarea
                      rows={2}
                      maxLength={160}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Daily 4-hour pomodoro sprints & doubt clearing."
                      className="w-full rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-xs font-medium text-white placeholder:text-white/30 focus:outline-none focus:border-brand resize-none"
                    />
                  </div>

                  {/* Theme Selection */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                      Circle Theme Accent
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {CIRCLE_THEMES.map((theme) => {
                        const active = selectedThemeId === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => setSelectedThemeId(theme.id)}
                            className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? "bg-white/10 border-brand ring-2 ring-brand/30 shadow-sm"
                                : "bg-white/[0.03] border-white/10 hover:border-white/20"
                            }`}
                          >
                            <span className="text-lg">{theme.icon}</span>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-white block truncate">{theme.label}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Admin: Official Circle Toggle */}
                  {isAdmin && (
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                      <div>
                        <span className="text-xs font-bold text-white block">Official Study Spark Circle</span>
                        <span className="text-[11px] text-white/50">Mark as verified community circle</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={isOfficialChoice}
                        onChange={(e) => setIsOfficialChoice(e.target.checked)}
                        className="size-4 accent-[#FF5A36] cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2 flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setOpenCreate(false)}
                      className="rounded-xl text-xs font-bold text-white/60 hover:text-white"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createCircle.isPending || !name.trim()}
                      className="rounded-2xl font-display font-extrabold text-xs uppercase tracking-wider bg-brand hover:bg-brand/90 text-white px-5 py-2.5 h-auto cursor-pointer"
                    >
                      {createCircle.isPending ? "Creating..." : "Create Circle & Enter"}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
