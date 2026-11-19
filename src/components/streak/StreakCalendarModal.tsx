import React, { useState } from "react";
import { Flame, Shield, X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Award, Clock, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StreakCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  studyDays?: string[];
  dailySecondsMap?: Record<string, number>;
  savedDates?: string[];
  currentStreak: number;
  bestStreak: number;
  shieldsHeld: number;
}

function formatDurationShort(seconds: number): string {
  if (seconds <= 0) return "0m";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) {
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${m}m`;
}

export const StreakCalendarModal: React.FC<StreakCalendarModalProps> = ({
  isOpen,
  onClose,
  studyDays = [],
  dailySecondsMap = {},
  savedDates = [],
  currentStreak,
  bestStreak,
  shieldsHeld,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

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
    setSelectedDateStr(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDateStr(null);
  };

  // Calculate stats for current month
  let monthStudiedCount = 0;
  let monthSavedCount = 0;
  let monthTotalSeconds = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (studyDaySet.has(dStr)) {
      monthStudiedCount++;
      monthTotalSeconds += dailySecondsMap[dStr] || 0;
    } else if (savedDateSet.has(dStr)) {
      monthSavedCount++;
    }
  }

  // Active day detail inspection
  const inspectingDate = selectedDateStr || todayStr;
  const isInspectingStudied = studyDaySet.has(inspectingDate);
  const isInspectingSaved = savedDateSet.has(inspectingDate);
  const inspectingSeconds = dailySecondsMap[inspectingDate] || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[94vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-[#121215] p-5 sm:p-6 text-zinc-100 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-full p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400 shadow-inner">
            <CalendarIcon className="size-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Study Streak & Activity Calendar
            </h2>
            <p className="text-xs text-zinc-400">
              Clear visual record of your study hours, consistency, and protected days.
            </p>
          </div>
        </div>

        {/* Monthly Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-orange-400 font-extrabold text-[11px] uppercase tracking-wider">
              <Flame className="size-3.5 fill-orange-400" /> Studied Days
            </div>
            <p className="font-display text-lg font-black text-white mt-0.5">
              {monthStudiedCount} <span className="text-xs text-zinc-400 font-bold">days</span>
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-amber-400 font-extrabold text-[11px] uppercase tracking-wider">
              <Clock className="size-3.5" /> Total Focus
            </div>
            <p className="font-display text-lg font-black text-white mt-0.5">
              {formatDurationShort(monthTotalSeconds)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-blue-400 font-extrabold text-[11px] uppercase tracking-wider">
              <Shield className="size-3.5" /> Shield Saved
            </div>
            <p className="font-display text-lg font-black text-white mt-0.5">
              {monthSavedCount} <span className="text-xs text-zinc-400 font-bold">days</span>
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider">
              <Award className="size-3.5" /> Live Streak
            </div>
            <p className="font-display text-lg font-black text-white mt-0.5">
              {currentStreak} <span className="text-xs text-zinc-400 font-bold">days</span>
            </p>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between px-1 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl py-2 px-3">
          <Button variant="ghost" size="sm" onClick={prevMonth} className="size-8 p-0 rounded-xl hover:bg-zinc-800 text-zinc-300">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="font-display font-black text-base text-white tracking-wide">
            {monthName} {year}
          </span>
          <Button variant="ghost" size="sm" onClick={nextMonth} className="size-8 p-0 rounded-xl hover:bg-zinc-800 text-zinc-300">
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {/* Calendar Grid */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black uppercase tracking-wider text-zinc-400 pb-1">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {/* Empty offset days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-13 rounded-2xl bg-transparent" />
            ))}

            {/* Days of the month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const isStudied = studyDaySet.has(dateStr);
              const isSaved = savedDateSet.has(dateStr);
              const isSelected = selectedDateStr === dateStr;
              const daySeconds = dailySecondsMap[dateStr] || 0;

              let cellStyle = "bg-zinc-900/50 border border-zinc-800/70 text-zinc-400 hover:border-zinc-700";
              let badgeText = "Rest";
              let icon: React.ReactNode = null;

              if (isStudied) {
                cellStyle = "bg-gradient-to-br from-amber-500/25 via-orange-500/20 to-orange-950/40 border border-orange-500/60 text-white font-black shadow-sm shadow-orange-950/30";
                badgeText = daySeconds > 0 ? formatDurationShort(daySeconds) : "Studied";
                icon = <Flame className="size-3 text-orange-400 fill-orange-400" />;
              } else if (isSaved) {
                cellStyle = "bg-gradient-to-br from-sky-500/25 to-blue-950/40 border border-sky-400/60 text-sky-200 font-black shadow-sm shadow-sky-950/40";
                badgeText = "Saved";
                icon = <Shield className="size-3 text-sky-400 fill-sky-400/40" />;
              } else if (isToday) {
                cellStyle = "bg-zinc-900 border-2 border-orange-500/80 text-white font-bold ring-2 ring-orange-500/20";
                badgeText = "Today";
              }

              if (isSelected) {
                cellStyle += " ring-2 ring-white shadow-md";
              }

              return (
                <button
                  type="button"
                  key={dateStr}
                  disabled={isFuture}
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`h-13 rounded-2xl flex flex-col items-center justify-between p-1.5 text-xs transition cursor-pointer active:scale-95 ${cellStyle} ${
                    isFuture ? "opacity-25 cursor-not-allowed hover:border-zinc-800" : ""
                  }`}
                  title={`${dateStr}: ${isStudied ? `Studied (${formatDurationShort(daySeconds)})` : isSaved ? "Streak Saver Deployed" : isToday ? "Today" : "Rest day"}`}
                >
                  <div className="flex w-full items-center justify-between px-0.5">
                    <span className="font-extrabold text-[11px] leading-none">{dayNum}</span>
                    {icon}
                  </div>
                  <span className={`text-[9px] font-extrabold truncate w-full text-center ${
                    isStudied ? "text-orange-300" : isSaved ? "text-sky-300" : isToday ? "text-orange-400" : "text-zinc-400"
                  }`}>
                    {isFuture ? "—" : badgeText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspection Card */}
        {inspectingDate && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                isInspectingStudied
                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/40"
                  : isInspectingSaved
                  ? "bg-sky-500/20 text-sky-400 border border-sky-500/40"
                  : "bg-zinc-800 text-zinc-400 border border-zinc-700"
              }`}>
                {isInspectingStudied ? (
                  <Flame className="size-5 fill-orange-400" />
                ) : isInspectingSaved ? (
                  <Shield className="size-5 fill-sky-400" />
                ) : (
                  <CalendarIcon className="size-5" />
                )}
              </div>
              <div>
                <p className="font-display font-black text-sm text-white">
                  {new Date(inspectingDate + "T12:00:00").toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                  {inspectingDate === todayStr && (
                    <span className="ml-2 text-[10px] font-bold text-orange-400 uppercase tracking-wider bg-orange-500/10 px-1.5 py-0.5 rounded-full border border-orange-500/30">
                      Today
                    </span>
                  )}
                </p>
                <p className="text-zinc-400 font-semibold mt-0.5">
                  {isInspectingStudied
                    ? `🔥 ${formatDurationShort(inspectingSeconds)} of focused study logged`
                    : isInspectingSaved
                    ? "🛡️ Offline day — Protected by Streak Saver Shield"
                    : inspectingDate === todayStr
                    ? "⏳ Session pending — Complete a session to lock streak"
                    : "⚪ Rest Day (no focus sessions recorded)"}
                </p>
              </div>
            </div>

            {isInspectingStudied && (
              <span className="rounded-full bg-orange-500/15 border border-orange-500/30 px-2.5 py-1 text-[11px] font-black text-orange-400 shrink-0">
                Streak Locked ✅
              </span>
            )}
            {isInspectingSaved && (
              <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 text-[11px] font-black text-sky-300 shrink-0">
                Shield Active 🛡️
              </span>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-zinc-400 pt-2 border-t border-zinc-800">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
            <span className="text-zinc-200 font-bold">🔥 Studied Day (hours shown)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
            <span className="text-zinc-200 font-bold">🛡️ Streak Saver Deployed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-zinc-600" />
            <span>Rest / Skipped</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full border-2 border-orange-500" />
            <span>Today</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreakCalendarModal;
