import { ArrowLeftRight } from "lucide-react";

export function TimerModeTogglePill({
  timerType,
  mode,
  round,
  totalRounds,
  onSwitchTimerType,
}: {
  timerType: "pomodoro" | "normal";
  mode: "focus" | "break";
  round: number;
  totalRounds: number;
  onSwitchTimerType?: (type: "pomodoro" | "normal") => void;
}) {
  const isPomo = timerType === "pomodoro";
  const label = !isPomo
    ? "Stopwatch"
    : mode === "focus"
      ? "Pomodoro · Focus"
      : "Pomodoro · Break";

  return (
    <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={() => onSwitchTimerType?.(isPomo ? "normal" : "pomodoro")}
        title={isPomo ? "Switch to Stopwatch (Normal Timer)" : "Switch to Pomodoro"}
        aria-label={isPomo ? "Switch to Stopwatch" : "Switch to Pomodoro"}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 hover:bg-white/15 px-2.5 py-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.15em] text-accent whitespace-nowrap truncate transition active:scale-95 cursor-pointer"
      >
        <span>{label}</span>
        {onSwitchTimerType && <ArrowLeftRight className="size-3 opacity-75 shrink-0" />}
      </button>
      {isPomo && (
        <span className="rounded-full bg-cream/10 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-cream/70 whitespace-nowrap shrink-0">
          {round} of {totalRounds}
        </span>
      )}
    </div>
  );
}
