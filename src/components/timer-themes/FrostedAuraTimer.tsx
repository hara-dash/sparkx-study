import React from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { ExternalLink, Play, Pause, Check } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

export function FrostedAuraTimer(props: TimerThemeProps) {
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
    <div className="relative overflow-hidden rounded-[28px] bg-[#15131C] p-5 text-cream md:p-6 border border-white/10 shadow-2xl">
      {/* Background radial glow */}
      <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-brand/25 blur-3xl md:size-48" />
      <div className="pointer-events-none absolute -left-6 bottom-4 size-24 rounded-full bg-accent/20 blur-3xl md:size-32" />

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

      {/* Center Dial: The Frosted Aura Lens */}
      <div className="relative my-3 grid place-items-center md:my-4">
        {/* Breathing Warm Coral/Mint Glow */}
        <div
          className={`pointer-events-none absolute size-48 rounded-full md:size-60 transition-all duration-1000 ${
            running
              ? mode === "focus"
                ? "bg-brand/35 blur-2xl animate-pulse"
                : "bg-mint/30 blur-2xl animate-pulse"
              : "bg-brand/15 blur-xl"
          }`}
          style={{ animationDuration: "3.5s" }}
        />

        {/* Translucent Frosted Glass Lens */}
        <div className="relative grid size-44 place-items-center rounded-full bg-white/[0.05] backdrop-blur-md text-center md:size-56 border border-white/15 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
          <div className="px-2">
            <p
              className={`font-display font-bold leading-none tabular-nums text-cream drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)] transition-all ${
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
              triggerClassName="mx-auto mt-2 max-w-36 bg-white/10 hover:bg-white/20 border-white/10"
            />

            {isPomo && (
              <p className="mt-1 text-[10px] font-bold text-cream/70">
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
