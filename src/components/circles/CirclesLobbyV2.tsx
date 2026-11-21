import { useState, useMemo } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { CircleAvatar } from "@/components/CircleAvatar";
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
  Clock,
  ArrowRight,
  ShieldCheck,
  Target,
  BookOpen,
  Code2,
  Moon,
  Compass,
  MessageCircle,
  Radio,
  Play,
  Trophy,
  Coffee,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

export type FilterTab = "all" | "joined" | "official" | "live" | "custom";
export type VibeTag = "all" | "exam" | "code" | "pomodoro" | "night" | "general";

const COLOR_PRESETS = [
  { id: "brand", label: "Ember Flame", gradient: "from-[#FF5A36] to-[#FF8A00]", border: "border-[#FF5A36]/40", glow: "rgba(255,90,54,0.15)", text: "text-[#FF5A36]", bg: "bg-[#FF5A36]/15" },
  { id: "accent", label: "Solar Gold", gradient: "from-[#F59E0B] to-[#FBBF24]", border: "border-amber-500/40", glow: "rgba(245,158,11,0.15)", text: "text-amber-500", bg: "bg-amber-500/15" },
  { id: "mint", label: "Cyber Emerald", gradient: "from-[#10B981] to-[#34D399]", border: "border-emerald-500/40", glow: "rgba(16,185,129,0.15)", text: "text-emerald-500", bg: "bg-emerald-500/15" },
  { id: "cyan", label: "Celestial Cyan", gradient: "from-[#0EA5E9] to-[#38BDF8]", border: "border-sky-500/40", glow: "rgba(14,165,233,0.15)", text: "text-sky-500", bg: "bg-sky-500/15" },
  { id: "violet", label: "Arcane Purple", gradient: "from-[#8B5CF6] to-[#A855F7]", border: "border-purple-500/40", glow: "rgba(139,92,246,0.15)", text: "text-purple-500", bg: "bg-purple-500/15" },
  { id: "ink", label: "Deep Obsidian", gradient: "from-[#334155] to-[#475569]", border: "border-slate-500/40", glow: "rgba(71,85,105,0.15)", text: "text-slate-400", bg: "bg-slate-500/15" },
];

const EMOJI_PRESETS = ["⚡", "🔥", "🎯", "📚", "🚀", "💻", "🧠", "🌙", "☕", "🛡️", "🌟", "🏆"];

export function CirclesLobbyV2() {
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("⚡");
  const [selectedColor, setSelectedColor] = useState("brand");
  const [weeklyGoal, setWeeklyGoal] = useState<number>(25);
  const [isOfficialChoice, setIsOfficialChoice] = useState(false);

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");
  const [vibe, setVibe] = useState<VibeTag>("all");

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
          emoji: selectedEmoji,
          owner_id: user.id,
          is_official: isAdmin && isOfficialChoice,
          is_listed: true,
          weekly_goal_hours: weeklyGoal,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setName("");
      setDescription("");
      setOpenCreate(false);
      toast.success("Study circle created! Welcome to your new study home.");
      queryClient.invalidateQueries({ queryKey: ["circles"] });
      if (data?.id) {
        void navigate({ to: "/circles/$circleId", params: { circleId: data.id } });
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create circle"),
  });

  // Filter circles
  const filteredCircles = useMemo(() => {
    let list = circles.data ?? [];

    // Tab filter
    if (tab === "joined" && user) {
      list = list.filter((c) => c.group_members?.some((m) => m.user_id === user.id));
    } else if (tab === "official") {
      list = list.filter((c) => c.is_official);
    } else if (tab === "live") {
      list = list.filter((c) => (circleLiveCounts.get(c.id) ?? 0) > 0);
    } else if (tab === "custom") {
      list = list.filter(
        (c) =>
          !c.is_official &&
          (c.is_listed ||
            c.owner_id === user?.id ||
            isAdmin ||
            c.group_members?.some((m) => m.user_id === user?.id))
      );
    } else {
      list = list.filter(
        (c) =>
          c.is_official ||
          c.is_listed ||
          c.owner_id === user?.id ||
          isAdmin ||
          c.group_members?.some((m) => m.user_id === user?.id)
      );
    }

    // Vibe filter
    if (vibe !== "all") {
      list = list.filter((c) => {
        const text = `${c.name} ${c.description || ""}`.toLowerCase();
        if (vibe === "exam") return /jee|neet|upsc|sat|gate|board|exam|physics|math|chem/i.test(text);
        if (vibe === "code") return /code|coding|dev|python|react|tech|algo|dsa|web/i.test(text);
        if (vibe === "pomodoro") return /pomodoro|deep|focus|timer|streak/i.test(text);
        if (vibe === "night") return /night|owl|late|midnight|quiet/i.test(text);
        return true;
      });
    }

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q))
      );
    }

    // Sort: circles with live peers first, then by member count
    return [...list].sort((a, b) => {
      const liveA = circleLiveCounts.get(a.id) ?? 0;
      const liveB = circleLiveCounts.get(b.id) ?? 0;
      if (liveB !== liveA) return liveB - liveA;
      return (b.group_members?.length ?? 0) - (a.group_members?.length ?? 0);
    });
  }, [circles.data, tab, vibe, search, user, isAdmin, circleLiveCounts]);

  // Find most active circle for quick jump
  const mostActiveCircle = useMemo(() => {
    let topCircle = null;
    let maxLive = 0;
    (circles.data ?? []).forEach((c) => {
      const live = circleLiveCounts.get(c.id) ?? 0;
      if (live > maxLive) {
        maxLive = live;
        topCircle = c;
      }
    });
    return topCircle || circles.data?.[0] || null;
  }, [circles.data, circleLiveCounts]);

  const activeColor = COLOR_PRESETS.find((p) => p.id === selectedColor) || COLOR_PRESETS[0];

  return (
    <AppShell>
      <div className="space-y-6 pb-12 max-w-6xl mx-auto">
        {/* Top Community Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground font-semibold">
            <span className="flex items-center gap-1 text-brand">
              <Compass className="size-3.5" /> Study Spark Social
            </span>
            <span>/</span>
            <span className="text-foreground font-bold">Circles Hub</span>
          </div>
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold text-muted-foreground hover:text-foreground">
            <Link to="/feed">
              <MessageCircle className="size-3.5 mr-1.5" /> Community Feed
            </Link>
          </Button>
        </div>

        {/* Hero Banner with Ambient Glow & Live Radar */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#12141F] via-[#0E1018] to-[#0A0C13] p-6 sm:p-8 text-white shadow-2xl">
          <div className="absolute -top-24 -right-24 size-80 rounded-full bg-brand/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 size-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 border border-brand/30 px-3 py-1 text-xs font-black uppercase tracking-wider text-brand">
                  <Sparkles className="size-3.5" /> Virtual Study Library
                </span>

                {totalGlobalActive > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-black text-emerald-400">
                    <span className="relative flex size-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                    </span>
                    <span>{totalGlobalActive} studying now across circles</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-white/60">
                    <Radio className="size-3.5 text-white/40" /> Live Synchronous Desks
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                Study Circles.
                <br />
                <span className="bg-gradient-to-r from-white via-white/90 to-white/60 bg-clip-text text-transparent">
                  Study together. Stay accountable.
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Join private or open virtual study halls. Claim a desk with your 3D avatar, run synchronized pomodoros, send high-fives, and climb the circle leaderboard together.
              </p>
            </div>

            {/* Quick Actions Card */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Button
                onClick={() => setOpenCreate(true)}
                className="rounded-2xl h-12 px-6 font-display font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white shadow-lg shadow-[#FF5A36]/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus className="size-4" />
                <span>Create New Circle</span>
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

          {/* Quick Metrics Ribbon */}
          <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-3.5">
              <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider block">Total Circles</span>
              <span className="font-display text-2xl font-black text-white mt-0.5 block">{circles.data?.length ?? 0}</span>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-3.5">
              <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider block">Live Study Desks</span>
              <span className="font-display text-2xl font-black text-emerald-400 mt-0.5 flex items-center gap-1.5">
                <Flame className="size-5 fill-emerald-400" /> {totalGlobalActive}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-3.5">
              <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider block">Registered Peers</span>
              <span className="font-display text-2xl font-black text-amber-400 mt-0.5 block">
                {(circles.data ?? []).reduce((acc, c) => acc + (c.group_members?.length || 0), 0)}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-3.5">
              <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider block">Weekly Target</span>
              <span className="font-display text-2xl font-black text-sky-400 mt-0.5 flex items-center gap-1">
                <Target className="size-5" /> 25h/avg
              </span>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Primary Filter Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist">
              {[
                { id: "all", label: "All Circles", icon: Compass },
                { id: "live", label: "Live Desks 🔥", icon: Flame, badge: totalGlobalActive > 0 ? String(totalGlobalActive) : null },
                { id: "joined", label: "My Circles", icon: Users },
                { id: "official", label: "Official Sparks ⭐", icon: ShieldCheck },
                { id: "custom", label: "Student Created", icon: BookOpen },
              ].map((t) => {
                const Icon = t.icon;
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
                    <Icon className="size-3.5" />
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

            {/* Search Input */}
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

          {/* Vibe / Topic Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
            <span className="text-muted-foreground font-bold shrink-0 flex items-center gap-1 px-1">
              <SlidersHorizontal className="size-3" /> Focus Vibe:
            </span>
            {[
              { id: "all", label: "All Topics" },
              { id: "exam", label: "🎯 Exam Prep (JEE/NEET/Boards)" },
              { id: "code", label: "💻 Coding & Tech" },
              { id: "pomodoro", label: "⏱️ Deep Pomodoro" },
              { id: "night", label: "🌙 Night Owls" },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setVibe(v.id as VibeTag)}
                className={`shrink-0 px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                  vibe === v.id
                    ? "bg-brand/15 text-brand border border-brand/30"
                    : "bg-muted/30 text-muted-foreground hover:text-foreground border border-transparent"
                }`}
              >
                {v.label}
              </button>
            ))}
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
                {search || tab !== "all" || vibe !== "all"
                  ? "Try clearing your search or filter tags to discover more study halls."
                  : "Be the pioneer! Create the very first study circle and invite your classmates to study with you."}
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
              const isMember = circle.group_members?.some((m) => m.user_id === user?.id);
              const isOwner = circle.owner_id === user?.id;
              const memberCount = circle.group_members?.length ?? 0;

              return (
                <motion.div
                  key={circle.id}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.18 }}
                  className="group relative rounded-3xl border border-border/80 bg-card/90 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5 p-5 flex flex-col justify-between gap-4 transition-all overflow-hidden"
                >
                  {/* Ambient Card Header Accent */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-12 rounded-2xl bg-gradient-to-br from-brand/20 to-amber-500/10 border border-brand/20 flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                        {circle.emoji || "⚡"}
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
                        {circle.weekly_goal_hours ? `${circle.weekly_goal_hours}h goal` : "Library"}
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed min-h-[34px]">
                    {circle.description || "A dedicated study room for students to focus, track milestones, and keep streaks alive."}
                  </p>

                  {/* Card Bottom: Member Stack & Action CTA */}
                  <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                    <div className="flex items-center -space-x-2 overflow-hidden py-1">
                      {(circle.group_members ?? []).slice(0, 4).map((m, idx) => (
                        <div
                          key={m.user_id || idx}
                          className="size-7 rounded-full bg-muted border-2 border-card flex items-center justify-center text-[10px] font-black text-muted-foreground uppercase"
                        >
                          ●
                        </div>
                      ))}
                      {memberCount > 4 && (
                        <div className="size-7 rounded-full bg-muted/80 border-2 border-card flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                          +{memberCount - 4}
                        </div>
                      )}
                    </div>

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

        {/* Modal: Create Circle with Live Interactive Preview */}
        <AnimatePresence>
          {openCreate && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-[#12141C] text-white shadow-2xl p-6 sm:p-7 space-y-5 overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-xl font-black text-white flex items-center gap-2">
                      <Sparkles className="size-4 text-brand" />
                      <span>Create a Study Circle</span>
                    </h3>
                    <p className="text-xs text-white/60">
                      Design your virtual library room and invite study partners.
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
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. JEE 2027 Conquerors, Late Night Code, Daily 5-Hour Club"
                      className="w-full rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-sm font-medium text-white placeholder:text-white/30 focus:outline-none focus:border-brand"
                    />
                  </div>

                  {/* Description Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                      Description & Goals
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What is this circle about? Which exam, syllabus or schedule are you targeting?"
                      className="w-full rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-xs font-medium text-white placeholder:text-white/30 focus:outline-none focus:border-brand resize-none"
                    />
                  </div>

                  {/* Emoji & Icon Selection */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-white/70">
                      Circle Icon Emoji
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {EMOJI_PRESETS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setSelectedEmoji(emoji)}
                          className={`size-10 rounded-xl text-lg flex items-center justify-center transition-all cursor-pointer border ${
                            selectedEmoji === emoji
                              ? "bg-brand/20 border-brand scale-110 shadow-sm"
                              : "bg-white/[0.04] border-white/10 hover:border-white/20"
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Weekly Goal Hours Slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-wider text-white/70">Weekly Study Target</span>
                      <span className="font-extrabold text-brand font-mono">{weeklyGoal} Hours / week</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={70}
                      step={5}
                      value={weeklyGoal}
                      onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                      className="w-full accent-[#FF5A36] cursor-pointer"
                    />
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
