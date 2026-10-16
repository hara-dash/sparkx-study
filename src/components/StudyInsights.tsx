import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/auth";
import { RecentSessions } from "@/components/RecentSessions";

type InsightPeriod = "today" | "week" | "all";
const hues = ["bg-brand", "bg-mint", "bg-accent", "bg-ink", "bg-brand/60", "bg-mint/70"];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function DailyGoal({ userId, todaySeconds }: { userId: string; todaySeconds: number }) {
  const profile = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("daily_target_hours")
        .eq("id", userId)
        .single();
      if (error) throw error;
      return data;
    },
  });
  const goalSeconds = Math.max(1800, Number(profile.data?.daily_target_hours ?? 10) * 3600);
  const progress = Math.min(100, (todaySeconds / goalSeconds) * 100);
  return (
    <div className="rounded-2xl bg-card p-4">
      <div className="flex items-center justify-between gap-3 text-xs font-extrabold">
        <span>Today's goal</span>
        <span className="tabular-nums text-ink/60">
          {formatDuration(todaySeconds)} / {formatDuration(goalSeconds)}
        </span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-cream"
        role="progressbar"
        aria-label="Today's study goal"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export function StudyInsights({ userId, subjects }: { userId: string; subjects: string[] }) {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<InsightPeriod>("week");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineDay, setOfflineDay] = useState("");
  const [offlineSubject, setOfflineSubject] = useState(subjects[0] ?? "Study");
  const [offlineMinutes, setOfflineMinutes] = useState("60");
  const [offlineTime, setOfflineTime] = useState("12:00");
  const currentMonth = useMemo(() => new Date(), []);

  const breakdown = useQuery({
    queryKey: ["subject-breakdown", userId, period],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("subject_breakdown", {
        _user_id: userId,
        _period: period,
      });
      if (error) throw error;
      return (data ?? []).map((row) => ({ subject: row.subject, seconds: Number(row.seconds) }));
    },
  });

  const calendar = useQuery({
    queryKey: ["study-calendar", userId, monthKey(currentMonth)],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("study_calendar", {
        _month: monthKey(currentMonth),
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  const detail = useQuery({
    queryKey: ["study-day-detail", userId, selectedDay],
    enabled: !!selectedDay,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("study_day_detail", { _day: selectedDay ?? "" });
      if (error) throw error;
      return data ?? [];
    },
  });

  const offline = useMutation({
    mutationFn: async () => {
      const seconds = Math.round(Number(offlineMinutes) * 60);
      if (!offlineDay || !offlineSubject.trim() || !Number.isFinite(seconds))
        throw new Error("Complete every field");
      if (seconds > 10800) throw new Error("Manual entries can be at most 3 hours");
      const { error } = await supabase.rpc("log_manual_study_session", {
        _day: offlineDay,
        _subject: offlineSubject.trim(),
        _seconds: seconds,
        _started_time: offlineTime,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setOfflineOpen(false);
      setSelectedDay(offlineDay);
      toast.success("Manual study time added");
      for (const key of [
        "study-calendar",
        "study-day-detail",
        "subject-breakdown",
        "today",
        "my-stats",
        "leaderboard",
        "my-streak",
        "streak-badge",
      ]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not add study time"),
  });

  const total = (breakdown.data ?? []).reduce((sum, row) => sum + row.seconds, 0);
  const monthTotal = (calendar.data ?? []).reduce((sum, row) => sum + Number(row.seconds), 0);
  const first = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0,
  ).getDate();
  const cells = Array.from({ length: first.getDay() + daysInMonth }, (_, index) => {
    if (index < first.getDay()) return null;
    const day = index - first.getDay() + 1;
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const key = dateKey(date);
    const row = calendar.data?.find((item) => item.day === key);
    return { day, key, seconds: Number(row?.seconds ?? 0), count: Number(row?.session_count ?? 0) };
  });
  const maxDay = Math.max(1, ...cells.flatMap((cell) => (cell ? [cell.seconds] : [])));
  const maxOfflineDay = new Date();
  maxOfflineDay.setDate(maxOfflineDay.getDate() - 1);

  return (
    <section className="space-y-4" aria-labelledby="insights-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="insights-title" className="font-display text-lg">
            Where your time goes
          </h2>
          <p className="text-xs font-semibold text-ink/50">
            Your study rhythm, without the pressure.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setOfflineOpen(true)}>
          <Plus /> Add study time manually
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="rounded-3xl bg-card p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base">Subjects</h3>
            <div className="flex gap-1 rounded-xl bg-cream p-1">
              {(
                [
                  ["today", "Today"],
                  ["week", "This week"],
                  ["all", "All time"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  variant={period === value ? "default" : "ghost"}
                  className="h-7 rounded-lg px-2 text-[10px]"
                  onClick={() => setPeriod(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div
            className="mt-4 flex h-4 overflow-hidden rounded-full bg-cream"
            aria-label="Subject share"
          >
            {(breakdown.data ?? []).map((row, index) => (
              <div
                key={row.subject}
                className={hues[index % hues.length]}
                style={{ width: `${total ? (row.seconds / total) * 100 : 0}%` }}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(breakdown.data ?? []).map((row, index) => (
              <div
                key={row.subject}
                className="flex items-center gap-2 rounded-full bg-cream px-3 py-1.5 text-xs font-bold"
              >
                <span className={`size-2 rounded-full ${hues[index % hues.length]}`} />
                {row.subject}{" "}
                <span className="tabular-nums text-ink/45">{formatDuration(row.seconds)}</span>
              </div>
            ))}
          </div>
          {!breakdown.isLoading && total === 0 && (
            <p className="mt-4 text-sm font-semibold text-ink/45">
              Complete a session to see your subject mix.
            </p>
          )}
          <p className="mt-4 text-right text-xs font-extrabold tabular-nums">
            Total {formatDuration(total)}
          </p>
        </div>

        <div className="rounded-3xl bg-card p-4 md:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base">
                {currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              </h3>
              <p className="text-[11px] font-semibold text-ink/45">Tap a day for details</p>
            </div>
            <div className="text-right text-xs font-bold tabular-nums">
              <p>{formatDuration(monthTotal)}</p>
              <p className="text-ink/45">
                {calendar.data?.filter((row) => Number(row.seconds) > 0).length ?? 0} spark days
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
            {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
              <span key={`${day}-${index}`} className="text-[9px] font-extrabold text-ink/35">
                {day}
              </span>
            ))}
            {cells.map((cell, index) =>
              cell ? (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDay(cell.key)}
                  aria-label={`${cell.key}, ${formatDuration(cell.seconds)}`}
                  className={`aspect-square rounded-lg text-[10px] font-extrabold tabular-nums transition active:scale-90 ${cell.key === dateKey(new Date()) ? "ring-2 ring-accent" : ""} ${cell.seconds === 0 ? "bg-cream text-ink/35" : cell.seconds / maxDay > 0.66 ? "bg-ink text-cream" : cell.seconds / maxDay > 0.3 ? "bg-brand text-brand-foreground" : "bg-brand/25 text-ink"}`}
                >
                  {cell.day}
                </button>
              ) : (
                <span key={`blank-${index}`} />
              ),
            )}
          </div>
        </div>
      </div>

      {selectedDay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Study day details"
          className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4"
          onClick={() => setSelectedDay(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-card p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg">
                  {new Date(`${selectedDay}T12:00:00`).toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </h3>
                <p className="text-xs font-semibold text-ink/45">Your study details</p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Close day details"
                onClick={() => setSelectedDay(null)}
              >
                <X />
              </Button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-cream p-3">
                <Clock3 className="mb-1 size-4 text-brand" />
                <p className="font-display text-lg tabular-nums">
                  {formatDuration(
                    (detail.data ?? []).reduce((sum, row) => sum + Number(row.seconds), 0),
                  )}
                </p>
                <p className="text-[10px] font-bold text-ink/45">Total time</p>
              </div>
              <div className="rounded-2xl bg-cream p-3">
                <CalendarDays className="mb-1 size-4 text-brand" />
                <p className="font-display text-lg tabular-nums">
                  {(detail.data ?? []).reduce((sum, row) => sum + Number(row.session_count), 0)}
                </p>
                <p className="text-[10px] font-bold text-ink/45">Sessions</p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {detail.data?.map((row) => (
                <div
                  key={row.subject}
                  className="flex justify-between rounded-xl bg-cream px-3 py-2 text-sm font-bold"
                >
                  <span>{row.subject}</span>
                  <span className="tabular-nums text-ink/50">
                    {formatDuration(Number(row.seconds))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {offlineOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add study time manually"
          className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4"
          onClick={() => setOfflineOpen(false)}
        >
          <form
            className="w-full max-w-md rounded-3xl bg-card p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              offline.mutate();
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg">Add study time manually</h3>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Close offline study form"
                onClick={() => setOfflineOpen(false)}
              >
                <X />
              </Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold">
                Past day
                <input
                  required
                  type="date"
                  max={dateKey(maxOfflineDay)}
                  value={offlineDay}
                  onChange={(event) => setOfflineDay(event.target.value)}
                  className="mt-1 w-full rounded-xl bg-cream px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold">
                Start time
                <input
                  required
                  type="time"
                  value={offlineTime}
                  onChange={(event) => setOfflineTime(event.target.value)}
                  className="mt-1 w-full rounded-xl bg-cream px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-bold">
                Subject
                <input
                  required
                  list="study-subjects"
                  value={offlineSubject}
                  onChange={(event) => setOfflineSubject(event.target.value)}
                  className="mt-1 w-full rounded-xl bg-cream px-3 py-2.5 text-sm"
                />
                <datalist id="study-subjects">
                  {subjects.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </label>
              <label className="text-xs font-bold">
                Minutes
                <input
                  required
                  type="number"
                  min="1"
                  max="240"
                  value={offlineMinutes}
                  onChange={(event) => setOfflineMinutes(event.target.value)}
                  className="mt-1 w-full rounded-xl bg-cream px-3 py-2.5 text-sm"
                />
              </label>
            </div>
            <Button type="submit" disabled={offline.isPending} className="mt-4 w-full">
              {offline.isPending ? "Adding…" : "Add study time"}
            </Button>
          </form>
        </div>
      )}
      <RecentSessions userId={userId} />
    </section>
  );
}
