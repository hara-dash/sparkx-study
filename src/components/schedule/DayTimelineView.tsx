import React from "react";
import { Clock, Calendar, Check, Crosshair, Sparkles, AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnifiedScheduleItem } from "@/lib/study-schedule";

interface DayTimelineViewProps {
  items: UnifiedScheduleItem[];
  focusTaskId: string | null;
  onFocusTask: (id: string | null) => void;
  onToggleComplete?: (id: string, currentCompleted: boolean) => void;
  onOpenAiPlanner: () => void;
  locked: boolean;
}

export function DayTimelineView({
  items,
  focusTaskId,
  onFocusTask,
  onToggleComplete,
  onOpenAiPlanner,
  locked,
}: DayTimelineViewProps) {
  // Sort items: Items with startTime first (chronological), then due date, then general
  const sorted = [...items].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.startTime && b.startTime) return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    if (a.startTime) return -1;
    if (b.startTime) return 1;
    return 0;
  });

  const formatTimeSlot = (startTime?: string, endTime?: string) => {
    if (!startTime) return "Today's Task";
    try {
      const s = new Date(startTime);
      const startStr = s.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (endTime) {
        const e = new Date(endTime);
        const endStr = e.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        return `${startStr} – ${endStr}`;
      }
      return startStr;
    } catch {
      return "Scheduled";
    }
  };

  const getSourceBadge = (source: UnifiedScheduleItem["source"]) => {
    switch (source) {
      case "google_calendar":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.2 text-[9px] font-bold text-blue-400">
            📅 Google Cal
          </span>
        );
      case "google_tasks":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.2 text-[9px] font-bold text-emerald-400">
            ✓ Google Tasks
          </span>
        );
      case "spark_ai":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.2 text-[9px] font-bold text-purple-400">
            ✨ AI Plan
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-1.5 py-0.2 text-[9px] font-bold text-zinc-400">
            Study Spark
          </span>
        );
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/80 bg-muted/15 p-6 text-center space-y-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-orange-500/15 text-orange-400 mx-auto">
          <Calendar className="size-6" />
        </div>
        <div className="space-y-1">
          <h4 className="font-display font-black text-sm text-foreground">
            No Study Blocks Scheduled Today
          </h4>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Create tasks above, connect Google Calendar/Tasks, or let Spark AI draft an optimal study timetable for you.
          </p>
        </div>
        <Button
          size="sm"
          onClick={onOpenAiPlanner}
          className="rounded-xl font-bold text-xs bg-orange-500 hover:bg-orange-600 text-white px-4 cursor-pointer"
        >
          <Sparkles className="size-3.5 mr-1" />
          <span>Plan with Spark AI</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pt-1">
      {sorted.map((item) => {
        const isCurrentFocus = focusTaskId === item.id || (item.externalId && focusTaskId === item.externalId);

        return (
          <div
            key={item.id}
            className={`rounded-2xl border p-3 sm:p-3.5 flex items-center justify-between gap-3 transition-all ${
              item.completed
                ? "bg-muted/10 border-border/40 opacity-60"
                : isCurrentFocus
                ? "bg-brand/10 border-brand ring-2 ring-brand/30 shadow-sm"
                : "bg-card border-border/80 hover:border-brand/40"
            }`}
          >
            {/* Left Content */}
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold text-foreground/80 flex items-center gap-1">
                  <Clock className="size-3 text-brand" />
                  {formatTimeSlot(item.startTime, item.endTime)}
                </span>
                {getSourceBadge(item.source)}
              </div>

              <h4
                className={`font-bold text-xs sm:text-sm text-foreground truncate ${
                  item.completed ? "line-through text-muted-foreground" : ""
                }`}
              >
                {item.title}
              </h4>

              {item.description && (
                <p className="text-[11px] text-muted-foreground line-clamp-1">
                  {item.description}
                </p>
              )}
            </div>

            {/* Right Action: Focus Now or Completed */}
            <div className="shrink-0 flex items-center gap-1.5">
              {!item.completed && (
                <Button
                  size="sm"
                  disabled={locked}
                  onClick={() => onFocusTask(isCurrentFocus ? null : item.id)}
                  className={`rounded-xl text-xs font-black px-2.5 py-1 h-8 cursor-pointer flex items-center gap-1 ${
                    isCurrentFocus
                      ? "bg-brand text-white shadow-xs"
                      : "bg-secondary text-foreground hover:bg-brand/15 hover:text-brand"
                  }`}
                >
                  <Crosshair className="size-3" />
                  <span>{isCurrentFocus ? "Active Focus" : "Focus Now"}</span>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
