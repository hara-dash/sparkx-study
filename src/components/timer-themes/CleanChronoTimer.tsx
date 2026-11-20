import React from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { ExternalLink, Play, Pause, Check } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

export function CleanChronoTimer(props: TimerThemeProps) {
  const {
    clockText,
    modeLabel,
    mode,
    timerType,
    round,
    totalRounds,
    running,
    progress,
    subject,
    subjects = [],
    onPickSubject,
    onSaveSubjects,
    focusTask,
    toggleRun,
    runLabel,
    endAndSave,
    skipBreak,
    alerts,
    togglePip,
    isPipActive,
    enterFocus,
    isPendingSave,
    idlePaused,
    onResumeIdle,
    onFinishIdle,
    hint,
  } = props;

  const isPomo = timerType === "pomodoro";
  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;

  const roundDots = isPomo && (
    <div
      className="relative grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${totalRounds}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: totalRounds }).map((_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-colors duration-300 ${
            i < round - 1 || (i === round - 1 && mode === "break")
              ? "bg-brand shadow-[0_0_8px_rgba(232,90,60,0.6)]"
              : "bg-cream/25"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#14131A] p-5 text-cream md:p-6 border border-white/10 shadow-xl">
      <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-brand/20 blur-3xl md:size-48" />
      <div className="pointer-events-none absolute -left-6 bottom-4 size-20 rounded-full bg-accent/15 blur-3xl md:size-28" />

      {/* Top Header - Exact 1:1 match to OG */}
      <div className="relative flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-accent whitespace-nowrap truncate">
            {!isPomo ? "Stopwatch" : mode === "focus" ? "Focus session" : "Break"}
          </span>
          {isPomo && (
            <span className="rounded-full bg-cream/10 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-cream/70 whitespace-nowrap shrink-0">
              {round} of {totalRounds}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {alerts && (
            <button
              onClick={alerts.toggle}
              aria-label={alerts.enabled ? "Turn phase alerts off" : "Turn phase alerts on"}
              title="Chime when a phase ends"
              className="rounded-full bg-cream/10 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 shrink-0"
            >
              {alerts.enabled ? "🔔" : "🔕"}
            </button>
          )}
          {togglePip && (
            <button
              onClick={togglePip}
              title="Pop out floating mini timer"
              className={`rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1.5 shrink-0 ${
                isPipActive ? "bg-accent text-ink" : "bg-cream/10 text-cream hover:bg-cream/20"
              }`}
            >
              <ExternalLink className="size-3 shrink-0" />
              <span className="hidden sm:inline">{isPipActive ? "Mini Timer On" : "Pop-Out PiP"}</span>
            </button>
          )}
          {enterFocus && (
            <button
              onClick={enterFocus}
              title="Focus mode (fullscreen)"
              className="rounded-full bg-cream/10 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1 shrink-0"
            >
              <span>⛶</span>
              <span className="hidden sm:inline">Focus mode</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Dial: The Clean Chrono SVG Gauge */}
      <div className="relative my-3 grid place-items-center md:my-4">
        <div className="relative flex size-52 items-center justify-center md:size-64">
          <svg className="size-full -rotate-90 transform" viewBox="0 0 200 200">
            <defs>
              <linearGradient id="chronoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E85A3C" />
                <stop offset="100%" stopColor="#F4B838" />
              </linearGradient>
            </defs>

            {/* Background Micro-Ring Track */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#FAF5EF"
              strokeOpacity="0.08"
              strokeWidth="6"
            />

            {/* Active Smooth Progress Arc */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={mode === "focus" ? "url(#chronoGrad)" : "#10B981"}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-1000 ease-linear"
              style={{
                filter: mode === "focus"
                  ? "drop-shadow(0 0 8px rgba(232,90,60,0.5))"
                  : "drop-shadow(0 0 8px rgba(16,185,129,0.5))",
              }}
            />
          </svg>

          {/* Center Digital Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <p
              className={`font-display font-bold leading-none tabular-nums text-cream transition-all ${
                clockText.length > 5
                  ? "text-3xl tracking-tighter md:text-4xl"
                  : "text-5xl md:text-6xl"
              }`}
              aria-label={`${modeLabel} timer ${clockText}`}
            >
              {clockText}
            </p>

            <SubjectPickerModal
              subject={subject}
              subjects={subjects}
              onPickSubject={onPickSubject}
              onSaveSubjects={onSaveSubjects}
              triggerClassName="mx-auto mt-2 max-w-36"
            />

            {isPomo && (
              <p className="mt-1 text-[10px] font-bold text-accent">
                {progress}% complete
              </p>
            )}
            {focusTask && (
              <p className="mx-auto mt-1 max-w-[9rem] truncate text-[11px] font-semibold text-cream/85 md:max-w-[13rem] md:text-xs">
                ◎ {focusTask.title}
              </p>
            )}
          </div>
        </div>
      </div>

      {isPomo && <div className="mb-4">{roundDots}</div>}

      {/* Idle Paused Alert Banner */}
      {idlePaused && (
        <div className="relative mb-4 w-full rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 backdrop-blur-md animate-in fade-in slide-in-from-top-1 text-left">
          <div className="flex items-start gap-2.5">
            <div className="rounded-xl bg-amber-400/20 p-2 text-amber-300 shrink-0">
              <Pause className="size-4" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="font-display text-xs font-bold text-cream">
                Timer Paused at Checkpoint ⏸️
              </h4>
              <p className="text-[11px] text-cream/75 leading-relaxed">
                We paused your timer while you were away so extra time wasn't counted. All your focus time is safely preserved!
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <Button
                  size="sm"
                  onClick={onResumeIdle}
                  className="rounded-xl bg-accent px-3 py-1 h-7 text-xs font-bold text-ink shadow-sm hover:bg-accent/90"
                >
                  <Play className="size-3 mr-1 fill-current" />
                  Resume
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onFinishIdle}
                  className="rounded-xl bg-cream/15 px-3 py-1 h-7 text-xs font-bold text-cream hover:bg-cream/25"
                >
                  <Check className="size-3 mr-1" />
                  Finish & Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Buttons - Exact 1:1 match to OG */}
      <div className="relative flex gap-3">
        <MagneticButton strength={0.35} maxDistance={40}>
          <button
            onClick={toggleRun}
            className="w-full rounded-2xl bg-accent px-10 py-3.5 text-base font-extrabold text-ink transition active:scale-95 md:py-4 md:text-lg"
          >
            {runLabel}
          </button>
        </MagneticButton>
        {isPomo && mode === "break" && (
          <Button
            variant="ghost"
            onClick={skipBreak}
            className="rounded-2xl bg-cream/10 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 md:py-4"
          >
            Skip
          </Button>
        )}
        <button
          onClick={endAndSave}
          disabled={isPendingSave}
          className="rounded-2xl bg-cream/10 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 disabled:opacity-50 md:py-4"
        >
          End
        </button>
      </div>

      {hint && <p className="relative mt-2 text-right text-[11px] font-semibold text-cream/70">{hint}</p>}
    </div>
  );
}
