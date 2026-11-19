// @ts-nocheck -- pending schema/type alignment after external update
/**
 * Ghost Study Rival – Pro feature.
 * Shows a "ghost desk" replaying yesterday's study pattern alongside the student.
 * If user is not Pro, clicking redirects them to the Pro Pass purchase section.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useIsPremium } from "@/components/PremiumGate";
import { Ghost, Play, Pause, X, Lock, Crown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarRenderer } from "@/components/avatar/AvatarRenderer";
import { DEFAULT_AVATAR } from "@/components/avatar/AvatarTypes";
import { toast } from "sonner";

interface GhostRivalProps {
  className?: string;
}

export function GhostStudyRival({ className }: GhostRivalProps) {
  const { user } = useUser();
  const navigate = useNavigate();
  const isPremiumQuery = useIsPremium();
  const isPremium = Boolean(isPremiumQuery.data);

  const [enabled, setEnabled] = useState(false);
  const [paused, setPaused] = useState(false);

  // Fetch yesterday's sessions to simulate the ghost's study timeline
  const yesterday = useQuery({
    queryKey: ["ghost-rival-yesterday", user?.id],
    enabled: Boolean(user?.id) && enabled && isPremium,
    staleTime: 300_000,
    queryFn: async () => {
      if (!user) return { totalMinutes: 0, subject: "Study" };
      const now = new Date();
      const dayStart = new Date(now);
      dayStart.setDate(dayStart.getDate() - 1);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const { data } = await supabase
        .from("focus_sessions")
        .select("duration, subject")
        .eq("user_id", user.id)
        .gte("created_at", dayStart.toISOString())
        .lte("created_at", dayEnd.toISOString())
        .order("created_at", { ascending: true });

      const rows = data ?? [];
      const totalMinutes = rows.reduce((sum, r) => sum + Math.floor((r.duration ?? 0) / 60), 0);
      const topSubject = rows.length > 0
        ? rows.sort((a, b) => (b.duration ?? 0) - (a.duration ?? 0))[0]?.subject ?? "Study"
        : "Study";

      return { totalMinutes, subject: topSubject };
    },
  });

  function handleActivate() {
    if (!isPremium) {
      toast.info("Ghost Study Rival is exclusive to Pro Pass members", {
        description: "Redirecting to Pro Pass purchase section...",
      });
      navigate({ to: "/premium" });
      return;
    }
    setEnabled(true);
  }

  // Not enabled state (or non-pro users)
  if (!enabled || !isPremium) {
    return (
      <button
        type="button"
        onClick={handleActivate}
        className={`group flex items-center justify-between gap-3 rounded-2xl border border-dashed border-purple-400/40 bg-purple-500/5 px-4 py-3 text-xs font-bold text-purple-600 dark:text-purple-400 transition hover:bg-purple-500/10 hover:border-purple-400/60 active:scale-[0.99] ${className ?? ""}`}
      >
        <span className="flex items-center gap-2">
          <Ghost className="size-4" />
          <span>Activate Ghost Rival</span>
          <span className="flex items-center gap-1 rounded-full bg-purple-500/20 px-2 py-0.5 text-[9px] font-black text-purple-600 dark:text-purple-300">
            <Crown className="size-2.5" />
            PRO
          </span>
        </span>
        {!isPremium && (
          <span className="flex items-center gap-1 text-[11px] text-purple-500/80 group-hover:text-purple-600 dark:group-hover:text-purple-300 transition-colors">
            <Lock className="size-3" />
            <span>Unlock</span>
            <ArrowRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
          </span>
        )}
      </button>
    );
  }

  const ghostMinutes = yesterday.data?.totalMinutes ?? 0;
  const ghostSubject = yesterday.data?.subject ?? "Study";
  const ghostPose = paused ? ("break" as const) : ("studying" as const);

  return (
    <div className={`relative rounded-3xl border-2 border-dashed border-purple-400/30 bg-purple-500/5 p-4 ${className ?? ""}`}>
      {/* Close button */}
      <button
        type="button"
        onClick={() => setEnabled(false)}
        className="absolute top-2 right-2 rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition"
      >
        <X className="size-3.5" />
      </button>

      <div className="flex items-center gap-3">
        {/* Ghost Avatar */}
        <div className="opacity-50 grayscale">
          <AvatarRenderer
            config={DEFAULT_AVATAR}
            pose={ghostPose}
            size="avatar"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <Ghost className="size-3.5 text-purple-400" />
            <span className="text-xs font-black text-purple-400 uppercase tracking-wider">
              Yesterday's You
            </span>
            <span className="text-[9px] font-black text-purple-400 bg-purple-500/15 px-1.5 py-0.5 rounded-full">
              PRO
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
            {ghostMinutes > 0
              ? `Studied ${Math.floor(ghostMinutes / 60)}h ${ghostMinutes % 60}m of ${ghostSubject}`
              : "No sessions yesterday — beat the ghost today!"}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPaused(!paused)}
              className="h-7 rounded-lg text-[10px] font-bold text-purple-500 hover:text-purple-600 hover:bg-purple-500/10"
            >
              {paused ? <Play className="size-3 mr-1" /> : <Pause className="size-3 mr-1" />}
              {paused ? "Resume" : "Pause"} Ghost
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
