import React, { useState } from "react";
import { Flame, Shield, X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Award } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StreakCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  studyDays?: string[];
  savedDates?: string[];
  currentStreak: number;
  bestStreak: number;
  shieldsHeld: number;
}

export const StreakCalendarModal: React.FC<StreakCalendarModalProps> = ({
  isOpen,
  onClose,
  studyDays = [],
  savedDates = [],
  currentStreak,
  bestStreak,
  shieldsHeld,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!isOpen) return null;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const monthName = currentDate.toLocaleString("default", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday

  const studyDaySet = new Set(studyDays.map((d) => d.slice(0, 10)));
  const savedDateSet = new Set(savedDates.map((d) => d.slice(0, 10)));
  const todayStr = new Date().toISOString().slice(0, 10);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-2 text-muted-foreground hover:bg-muted transition cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
            <CalendarIcon className="size-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">
              Streak & Activity Calendar
            </h2>
            <p className="text-xs text-muted-foreground">
              Review your daily focus sessions, active streaks, and saved days.
            </p>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-border/80 bg-muted/40 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-orange-500 font-extrabold text-xs">
              <Flame className="size-3.5 fill-orange-500" /> Current
            </div>
            <p className="font-display text-lg font-black text-foreground mt-0.5">{currentStreak} Days</p>
          </div>

          <div className="rounded-2xl border border-border/80 bg-muted/40 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-amber-500 font-extrabold text-xs">
              <Award className="size-3.5" /> Best
            </div>
            <p className="font-display text-lg font-black text-foreground mt-0.5">{bestStreak} Days</p>
          </div>

          <div className="rounded-2xl border border-border/80 bg-muted/40 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-blue-500 font-extrabold text-xs">
              <Shield className="size-3.5" /> Shields
            </div>
            <p className="font-display text-lg font-black text-foreground mt-0.5">{shieldsHeld} in Vault</p>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between px-1">
          <Button variant="outline" size="sm" onClick={prevMonth} className="size-8 p-0 rounded-xl">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="font-display font-bold text-sm text-foreground">
            {monthName} {year}
          </span>
          <Button variant="outline" size="sm" onClick={nextMonth} className="size-8 p-0 rounded-xl">
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {/* Calendar Grid */}
        <div className="space-y-1">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-foreground pb-1">
            <span>Su</span>
            <span>Mo</span>
            <span>Tu</span>
            <span>We</span>
            <span>Th</span>
            <span>Fr</span>
            <span>Sa</span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {/* Empty offset days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-10 rounded-xl bg-transparent" />
            ))}

            {/* Days of the month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const isStudied = studyDaySet.has(dateStr);
              const isSaved = savedDateSet.has(dateStr);

              let bg = "bg-muted/30 border border-transparent text-muted-foreground";
              let icon: React.ReactNode = null;

              if (isStudied) {
                bg = "bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-orange-500/40 text-foreground font-black";
                icon = <Flame className="size-3 text-orange-500 fill-orange-500" />;
              } else if (isSaved) {
                bg = "bg-blue-500/15 border border-blue-500/40 text-blue-600 dark:text-blue-400 font-black";
                icon = <Shield className="size-3 text-blue-500 fill-blue-500" />;
              } else if (isToday) {
                bg = "border-2 border-brand/60 bg-brand/5 text-foreground font-bold";
              }

              return (
                <div
                  key={dateStr}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center p-1 text-xs transition relative ${bg} ${
                    isFuture ? "opacity-30 cursor-not-allowed" : ""
                  }`}
                  title={`${dateStr}: ${isStudied ? "Studied" : isSaved ? "Shield Saver Deployed" : "Rest day"}`}
                >
                  <span className="leading-none">{dayNum}</span>
                  {icon && <div className="mt-0.5">{icon}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground pt-2 border-t border-border/80">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-orange-500" />
            <span>🔥 Studied Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-blue-500" />
            <span>🛡️ Streak Saver Used</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span>Rest / Missed</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreakCalendarModal;
