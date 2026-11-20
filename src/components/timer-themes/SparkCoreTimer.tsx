import React, { useMemo } from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { BookOpen, ExternalLink, Play, Pause, Check, Zap, Flame, ShieldAlert, Sparkles, Coffee } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

export function SparkCoreTimer(props: TimerThemeProps) {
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
    sessionSeconds = 0,
  } = props;

  const isPomo = timerType === "pomodoro";

  // Determine Dynamic Energy Stage
  // 1. Break mode: Mint Green Tranquility
  // 2. Focus:
  //    - Ignition: 0% - 20% progress (warm amber glow)
  //    - Deep Focus: 20% - 80% progress (coral plasma + rising embers)
  //    - Hyperdrive: 80% - 100% progress (electric gold aura)
  const stage = useMemo(() => {
    if (mode === "break") return "break";
    if (progress < 20) return "ignition";
    if (progress >= 80) return "hyperdrive";
    return "deep-focus";
  }, [mode, progress]);

  // Real-time live Sparks earned: +1 Spark every 6 minutes (360s) of focus
  const earnedSparks = useMemo(() => {
    // If sessionSeconds is provided use it, otherwise derive from progress if pomo
    const s = sessionSeconds > 0 ? sessionSeconds : (progress / 100) * 1500;
    const base = (s / 360);
    return Math.max(0.5, Number(base.toFixed(1)));
  }, [sessionSeconds, progress]);

  // Stage styles configuration
  const stageConfig = {
    ignition: {
      label: "IGNITION PHASE",
      color: "#F59E0B",
      bgGlow: "bg-amber-500/20",
      ringBorder: "border-amber-400/60 shadow-[0_0_30px_rgba(245,158,11,0.3)]",
      badge: "bg-amber-500/20 text-amber-300 border-amber-500/30",
      statusText: "Warming up neurons...",
      icon: <Flame className="size-3.5 text-amber-400 animate-pulse" />,
    },
    "deep-focus": {
      label: "DEEP FOCUS PLASMA",
      color: "#E85A3C",
      bgGlow: "bg-brand/25",
      ringBorder: "border-brand shadow-[0_0_40px_rgba(232,90,60,0.45)]",
      badge: "bg-brand/20 text-brand-foreground border-brand/30",
      statusText: "Deep flow state active",
      icon: <Zap className="size-3.5 text-brand animate-bounce" />,
    },
    hyperdrive: {
      label: "HYPERDRIVE MILESTONE",
      color: "#F4B838",
      bgGlow: "bg-accent/30",
      ringBorder: "border-accent shadow-[0_0_50px_rgba(244,184,56,0.6)] animate-pulse",
      badge: "bg-accent/25 text-ink font-black border-accent/50",
      statusText: "Final push! Milestone streak locked",
      icon: <Sparkles className="size-3.5 text-accent animate-spin" />,
    },
    break: {
      label: "REST & RESTORE",
      color: "#10B981",
      bgGlow: "bg-mint/20",
      ringBorder: "border-mint/60 shadow-[0_0_35px_rgba(16,185,129,0.35)]",
      badge: "bg-mint/20 text-mint border-mint/30",
      statusText: "Hydrate, stretch, reset mind",
      icon: <Coffee className="size-3.5 text-mint" />,
    },
  }[stage];

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[#15131A] p-5 text-cream border border-white/10 shadow-2xl md:p-6 transition-all duration-700">
      {/* Dynamic ambient energy glows */}
      <div
        className={`pointer-events-none absolute -right-8 -top-8 size-56 rounded-full blur-3xl transition-all duration-1000 ${stageConfig.bgGlow}`}
      />
      <div
        className={`pointer-events-none absolute -left-8 -bottom-8 size-48 rounded-full blur-3xl transition-all duration-1000 ${stageConfig.bgGlow}`}
      />

      {/* Floating ember particles (rendered during focus) */}
      {running && mode === "focus" && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-60">
          <div className="absolute left-[20%] bottom-8 size-1.5 rounded-full bg-amber-400 blur-[0.5px] animate-[float-up_4s_ease-in-out_infinite]" />
          <div className="absolute left-[35%] bottom-12 size-2 rounded-full bg-brand blur-[0.5px] animate-[float-up_5s_ease-in-out_1s_infinite]" />
          <div className="absolute left-[65%] bottom-6 size-1 rounded-full bg-accent blur-[0.5px] animate-[float-up_3.5s_ease-in-out_0.5s_infinite]" />
          <div className="absolute left-[80%] bottom-10 size-2 rounded-full bg-amber-300 blur-[0.5px] animate-[float-up_4.5s_ease-in-out_2s_infinite]" />
        </div>
      )}

      {/* Header Bar */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider border ${stageConfig.badge}`}
          >
            {stageConfig.icon}
            {stageConfig.label}
          </span>
          {isPomo && (
            <span className="text-[11px] font-bold text-cream/70 hidden sm:inline">
              • {stageConfig.statusText}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {alerts && (
            <button
              onClick={alerts.toggle}
              title="Chime when a phase ends"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95"
            >
              {alerts.enabled ? "🔔" : "🔕"}
            </button>
          )}
          {togglePip && (
            <button
              onClick={togglePip}
              title="Pop out floating mini timer"
              className={`rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1.5 border border-white/10 ${
                isPipActive ? "bg-accent text-ink" : "bg-cream/10 text-cream hover:bg-cream/20"
              }`}
            >
              <ExternalLink className="size-3 shrink-0" />
              <span className="hidden sm:inline">{isPipActive ? "PiP Active" : "PiP"}</span>
            </button>
          )}
          {enterFocus && (
            <button
              onClick={enterFocus}
              title="Fullscreen focus mode"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1"
            >
              <span>⛶</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Elemental Reactor Core */}
      <div className="relative my-4 flex flex-col items-center justify-center">
        {/* Reactor Outer Glow Ring */}
        <div
          className={`relative flex size-[260px] sm:size-[275px] items-center justify-center rounded-full border-2 transition-all duration-700 ${stageConfig.ringBorder}`}
        >
          {/* Inner Pulsing Plasma Core */}
          <div
            className={`absolute inset-3 rounded-full transition-all duration-700 flex flex-col items-center justify-center text-center p-3 ${
              stage === "break"
                ? "bg-gradient-to-br from-mint/20 via-[#101F18] to-emerald-950/80"
                : stage === "hyperdrive"
                ? "bg-gradient-to-br from-accent/30 via-[#261E0E] to-[#19181F]"
                : "bg-gradient-to-br from-brand/25 via-[#231414] to-[#19181F]"
            }`}
          >
            {/* Subject Selector Pill */}
            <SubjectPickerModal
              subject={subject}
              subjects={subjects}
              onPickSubject={onPickSubject}
              onSaveSubjects={props.onSaveSubjects}
              triggerClassName="mb-1 h-6"
            />

            {/* Big Digits */}
            <p
              className={`font-display font-black leading-none tabular-nums text-cream drop-shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all ${
                clockText.length > 5
                  ? "text-3xl sm:text-4xl tracking-tighter"
                  : "text-5xl sm:text-6xl tracking-tight"
              }`}
            >
              {clockText}
            </p>

            {/* Real-time Sparks Accumulator Pill */}
            <div className="mt-2.5 flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 shadow-sm">
              <Zap className="size-3 text-amber-400 fill-amber-400 animate-pulse" />
              <span className="text-xs font-black text-amber-300">
                +{earnedSparks} Sparks Earned
              </span>
            </div>

            {focusTask && (
              <p className="mt-1 max-w-[130px] truncate text-[10px] font-medium text-cream/70">
                ◎ {focusTask.title}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Pomodoro Phase Timeline */}
      {isPomo && (
        <div className="mb-4 rounded-2xl bg-black/40 border border-white/5 p-2.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-cream/60 mb-1.5">
            <span>Phase Progression</span>
            <span className="text-accent">Round {round} of {totalRounds}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalRounds }).map((_, i) => {
              const isPast = i < round - 1;
              const isCurrent = i === round - 1;
              return (
                <React.Fragment key={i}>
                  <div
                    className={`flex-1 h-2 rounded-full transition-all duration-500 ${
                      isPast
                        ? "bg-brand shadow-[0_0_8px_rgba(232,90,60,0.6)]"
                        : isCurrent
                        ? mode === "focus"
                          ? "bg-gradient-to-r from-brand to-accent animate-pulse"
                          : "bg-mint shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                        : "bg-white/10"
                    }`}
                  />
                  {i < totalRounds - 1 && (
                    <div
                      className={`size-1.5 rounded-full shrink-0 ${
                        isPast ? "bg-mint" : "bg-white/10"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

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
                Sparks & focus time are preserved safely!
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <Button
                  size="sm"
                  onClick={onResumeIdle}
                  className="rounded-xl bg-accent px-3 py-1 h-7 text-xs font-bold text-ink shadow-sm hover:bg-accent/90"
                >
                  <Play className="size-3 mr-1 fill-current" /> Resume
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onFinishIdle}
                  className="rounded-xl bg-cream/15 px-3 py-1 h-7 text-xs font-bold text-cream hover:bg-cream/25"
                >
                  <Check className="size-3 mr-1" /> Claim Sparks
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Main Action Controls */}
      <div className="relative flex gap-3">
        <MagneticButton strength={0.35} maxDistance={40}>
          <button
            onClick={toggleRun}
            className={`w-full rounded-2xl px-8 py-3.5 text-base font-black transition active:scale-95 md:py-4 md:text-lg shadow-xl ${
              running
                ? "bg-cream/15 text-cream hover:bg-cream/20 border border-white/10"
                : "bg-gradient-to-r from-amber-400 via-accent to-brand text-ink shadow-amber-500/25"
            }`}
          >
            {running ? "❚❚ PAUSE REACTOR" : "▶ IGNITE FOCUS"}
          </button>
        </MagneticButton>

        {isPomo && mode === "break" && (
          <Button
            variant="ghost"
            onClick={skipBreak}
            className="rounded-2xl bg-cream/10 px-4 py-3.5 text-sm font-bold text-cream transition active:scale-95 md:py-4 border border-white/5"
          >
            Skip Rest
          </Button>
        )}

        <button
          onClick={endAndSave}
          disabled={isPendingSave}
          className="rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 px-4 py-3.5 text-sm font-black text-amber-300 transition active:scale-95 disabled:opacity-50 md:py-4 flex items-center gap-1.5"
        >
          <Zap className="size-4 fill-amber-400" />
          <span>Claim</span>
        </button>
      </div>

      {hint && <p className="relative mt-2 text-right text-[11px] font-semibold text-cream/70">{hint}</p>}
    </div>
  );
}
