// @ts-nocheck -- pending schema/type alignment after external update
/**
 * AI Smart Debrief – Pro feature.
 * Analyses today's study distribution and warns about subject imbalance / burnout.
 * Shows a locked teaser to free users and redirects them to the Pro Pass purchase section upon interaction.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useIsPremium } from "@/components/PremiumGate";
import { Brain, AlertTriangle, TrendingUp, CheckCircle, Lock, Crown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AISmartDebriefProps {
  className?: string;
}

type SubjectTime = { subject: string; minutes: number; pct: number };
type DebriefInsight = {
  type: "balanced" | "skewed" | "missing" | "burnout";
  title: string;
  message: string;
  icon: typeof Brain;
  color: string;
};

export function AISmartDebrief({ className }: AISmartDebriefProps) {
  const { user } = useUser();
  const navigate = useNavigate();
  const isPremiumQuery = useIsPremium();
  const isPremium = Boolean(isPremiumQuery.data);

  const todaySessions = useQuery({
    queryKey: ["smart-debrief-today", user?.id],
    enabled: Boolean(user?.id) && isPremium,
    staleTime: 60_000,
    refetchInterval: 120_000,
    queryFn: async () => {
      if (!user) return [];
      const now = new Date();
      const dayStart = new Date(now);
      dayStart.setHours(0, 0, 0, 0);

      const { data } = await supabase
        .from("focus_sessions")
        .select("duration, subject")
        .eq("user_id", user.id)
        .gte("created_at", dayStart.toISOString())
        .order("created_at", { ascending: true });

      return data ?? [];
    },
  });

  const { subjectBreakdown, insights, totalMinutes } = useMemo(() => {
    if (!isPremium) {
      return { subjectBreakdown: [], insights: [], totalMinutes: 0 };
    }

    const sessions = todaySessions.data ?? [];
    if (sessions.length === 0) {
      return {
        subjectBreakdown: [] as SubjectTime[],
        insights: [
          {
            type: "missing" as const,
            title: "No sessions yet",
            message: "Start your first study session today to generate AI debriefs!",
            icon: Brain,
            color: "text-muted-foreground",
          },
        ] as DebriefInsight[],
        totalMinutes: 0,
      };
    }

    // Aggregate by subject
    const subjectMap = new Map<string, number>();
    let total = 0;
    for (const s of sessions) {
      const mins = Math.floor((s.duration ?? 0) / 60);
      const subj = s.subject || "General";
      subjectMap.set(subj, (subjectMap.get(subj) ?? 0) + mins);
      total += mins;
    }

    const breakdown: SubjectTime[] = Array.from(subjectMap.entries())
      .map(([subject, minutes]) => ({
        subject,
        minutes,
        pct: total > 0 ? Math.round((minutes / total) * 100) : 0,
      }))
      .sort((a, b) => b.minutes - a.minutes);

    // Generate insights
    const insightList: DebriefInsight[] = [];
    const subjectCount = breakdown.length;
    const topSubject = breakdown[0];

    // Check for burnout (>4 hours continuous in one subject)
    if (topSubject && topSubject.minutes > 240) {
      insightList.push({
        type: "burnout",
        title: "Burnout Warning",
        message: `You've spent ${Math.floor(topSubject.minutes / 60)}h+ on ${topSubject.subject} today. Consider switching subjects or taking a longer break.`,
        icon: AlertTriangle,
        color: "text-amber-500",
      });
    }

    // Check for severe skew (one subject > 70% when studying multiple)
    if (subjectCount >= 2 && topSubject && topSubject.pct > 70) {
      const neglected = breakdown.filter((s) => s.pct < 15).map((s) => s.subject);
      insightList.push({
        type: "skewed",
        title: "Subject Imbalance",
        message: `${topSubject.subject} is ${topSubject.pct}% of your time. ${
          neglected.length > 0
            ? `Consider spending more time on ${neglected.join(", ")}.`
            : "Try balancing your study distribution."
        }`,
        icon: TrendingUp,
        color: "text-brand",
      });
    }

    // Check for balanced study (good distribution)
    if (subjectCount >= 3 && topSubject && topSubject.pct <= 50) {
      insightList.push({
        type: "balanced",
        title: "Great Balance!",
        message: "Your study distribution across subjects looks well-balanced today. Keep it up!",
        icon: CheckCircle,
        color: "text-emerald-500",
      });
    }

    if (insightList.length === 0) {
      insightList.push({
        type: "balanced",
        title: "On Track",
        message: `${Math.floor(total / 60)}h ${total % 60}m studied so far today. Keep going!`,
        icon: Brain,
        color: "text-brand",
      });
    }

    return { subjectBreakdown: breakdown, insights: insightList, totalMinutes: total };
  }, [todaySessions.data, isPremium]);

  // Non-Pro Users: Show Teaser and Redirect to Pro Pass Purchase Section
  if (!isPremium) {
    return (
      <div
        onClick={() => {
          toast.info("Smart Study Debrief is exclusive to Pro Pass members", {
            description: "Redirecting to Pro Pass purchase section...",
          });
          navigate({ to: "/premium" });
        }}
        className={`group cursor-pointer rounded-3xl bg-card p-5 ring-1 ring-border/70 hover:ring-purple-500/50 transition-all space-y-4 relative overflow-hidden shadow-xs hover:shadow-md ${className ?? ""}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 group-hover:scale-105 transition-transform">
              <Brain className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-foreground">AI Smart Study Debrief</h3>
                <span className="flex items-center gap-0.5 rounded-full bg-purple-500 text-white px-2 py-0.5 text-[9px] font-black">
                  <Crown className="size-2.5" />
                  PRO
                </span>
              </div>
              <p className="text-[10px] font-semibold text-muted-foreground">AI subject balance & burnout prevention</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400 group-hover:translate-x-0.5 transition-transform">
            <span>Unlock</span>
            <ArrowRight className="size-3.5" />
          </div>
        </div>

        {/* Teaser Mock Breakdown Bars */}
        <div className="space-y-2.5 opacity-60 select-none pointer-events-none filter blur-[0.4px]">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-foreground">Physics (Mechanics)</span>
              <span className="text-muted-foreground">2h 15m (48%)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-brand to-accent w-[48%]" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-foreground">Chemistry (Organic)</span>
              <span className="text-muted-foreground">1h 30m (32%)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-brand to-accent w-[32%]" />
            </div>
          </div>
        </div>

        {/* Redirection Action Pill */}
        <div className="rounded-2xl bg-purple-500/10 border border-purple-500/25 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="size-4 text-purple-500 shrink-0" />
            <p className="text-xs font-bold text-foreground truncate">
              Subject imbalance & burnout alerts locked
            </p>
          </div>
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              toast.info("Redirecting to Pro Pass purchase section...");
              navigate({ to: "/premium" });
            }}
            className="h-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs px-3 shadow-xs shrink-0"
          >
            Get Pro Pass →
          </Button>
        </div>
      </div>
    );
  }

  if (totalMinutes === 0 && !todaySessions.isLoading) return null;

  return (
    <div className={`rounded-3xl bg-card p-5 ring-1 ring-border/60 space-y-4 ${className ?? ""}`}>
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="grid size-9 place-items-center rounded-xl bg-purple-500/15 text-purple-500">
          <Brain className="size-5" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold text-foreground">AI Smart Study Debrief</h3>
            <span className="flex items-center gap-0.5 rounded-full bg-purple-500 text-white px-2 py-0.5 text-[9px] font-black">
              <Crown className="size-2.5" />
              PRO
            </span>
          </div>
          <p className="text-[10px] font-semibold text-muted-foreground">AI-powered subject analysis • PRO</p>
        </div>
      </div>

      {/* Subject Breakdown Bars */}
      {subjectBreakdown.length > 0 && (
        <div className="space-y-2">
          {subjectBreakdown.map((s) => (
            <div key={s.subject} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-foreground">{s.subject}</span>
                <span className="text-muted-foreground">
                  {Math.floor(s.minutes / 60) > 0 ? `${Math.floor(s.minutes / 60)}h ` : ""}
                  {s.minutes % 60}m ({s.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-500"
                  style={{ width: `${Math.max(s.pct, 2)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Insights */}
      {insights.map((insight, i) => {
        const Icon = insight.icon;
        return (
          <div
            key={i}
            className="flex items-start gap-2.5 rounded-2xl bg-muted/50 p-3 text-xs"
          >
            <Icon className={`size-4 shrink-0 mt-0.5 ${insight.color}`} />
            <div>
              <p className="font-bold text-foreground">{insight.title}</p>
              <p className="text-muted-foreground font-semibold mt-0.5 leading-relaxed">
                {insight.message}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
