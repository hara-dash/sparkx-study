import React, { useMemo } from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { BookOpen, ExternalLink, Play, Pause, Check, Plus, Minus, Sparkles } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

export function CosmicHaloTimer(props: TimerThemeProps) {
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
    onAdjustTime,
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
  const radius = 108;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;

  // Calculate orbiting spark bead angle and (cx, cy) coordinate
  // Angle starts at top (0 rad = -90 deg, or progress / 100 * 2PI)
  const angle = (progress / 100) * 2 * Math.PI - Math.PI / 2;
  const sparkX = 130 + radius * Math.cos(angle);
  const sparkY = 130 + radius * Math.sin(angle);

  // Generate 60 micro tick marks for the dive-watch / chronograph feel
  const ticks = useMemo(() => {
    return Array.from({ length: 60 }).map((_, i) => {
      const tickAngle = (i * 6 * Math.PI) / 180 - Math.PI / 2;
      const isMajor = i % 5 === 0;
      const innerR = isMajor ? 122 : 124;
      const outerR = 128;
      const x1 = 130 + innerR * Math.cos(tickAngle);
      const y1 = 130 + innerR * Math.sin(tickAngle);
      const x2 = 130 + outerR * Math.cos(tickAngle);
      const y2 = 130 + outerR * Math.sin(tickAngle);
      return { id: i, x1, y1, x2, y2, isMajor };
    });
  }, []);

  const roundDots = isPomo && (
    <div
      className="relative grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${totalRounds}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: totalRounds }).map((_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${
            i < round - 1 || (i === round - 1 && mode === "break")
              ? "bg-brand shadow-[0_0_8px_rgba(232,90,60,0.6)]"
              : "bg-cream/20"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[#19181F] p-5 text-cream border border-white/10 shadow-2xl md:p-6 transition-all duration-500">
      {/* Dynamic ambient background glows */}
      <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-brand/20 blur-3xl transition-opacity duration-700" />
      <div className="pointer-events-none absolute -left-10 bottom-0 size-40 rounded-full bg-accent/20 blur-3xl transition-opacity duration-700" />

      {/* Top Header Bar */}
      <div className="relative flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2">
          <span className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em] text-accent">
            <span className="relative flex size-2">
              <span className={`absolute inline-flex h-full w-full rounded-full ${running ? "animate-ping bg-accent" : "bg-cream/40"} opacity-75`} />
              <span className={`relative inline-flex size-2 rounded-full ${running ? "bg-accent" : "bg-cream/60"}`} />
            </span>
            {!isPomo ? "Stopwatch" : mode === "focus" ? "Focus Session" : "Break Time"}
          </span>
          {isPomo && (
            <span className="rounded-full bg-cream/10 border border-white/10 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-cream/80 whitespace-nowrap">
              Round {round} / {totalRounds}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {alerts && (
            <button
              onClick={alerts.toggle}
              aria-label={alerts.enabled ? "Turn phase alerts off" : "Turn phase alerts on"}
              title="Chime when a phase ends"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95"
            >
              {alerts.enabled ? "🔔" : "🔕"}
            </button>
          )}
          {togglePip && (
            <button
              onClick={togglePip}
              title="Pop out floating mini timer (Always-on-top)"
              className={`rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1.5 border border-white/10 ${
                isPipActive ? "bg-accent text-ink" : "bg-cream/10 text-cream hover:bg-cream/20"
              }`}
            >
              <ExternalLink className="size-3 shrink-0" />
              <span className="hidden sm:inline">{isPipActive ? "PiP Active" : "Pop-Out PiP"}</span>
            </button>
          )}
          {enterFocus && (
            <button
              onClick={enterFocus}
              title="Focus mode (fullscreen)"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1"
            >
              <span>⛶</span>
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Dual-Ring SVG Chrono Area */}
      <div className="relative my-4 flex flex-col items-center justify-center">
        <div className="relative flex size-[260px] sm:size-[270px] items-center justify-center">
          {/* Biometric Breath Ambient Glow Ring */}
          <div
            className={`pointer-events-none absolute inset-4 rounded-full transition-all duration-1000 ${
              mode === "focus"
                ? running
                  ? "bg-gradient-to-tr from-brand/25 to-accent/20 animate-pulse"
                  : "bg-brand/10"
                : "bg-mint/15"
            }`}
            style={{
              animationDuration: "4s",
              filter: "blur(20px)",
            }}
          />

          {/* SVG Dual-Ring Track */}
          <svg className="size-full -rotate-90 transform" viewBox="0 0 260 260">
            <defs>
              <linearGradient id="cosmicProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E85A3C" />
                <stop offset="70%" stopColor="#F4B838" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <filter id="sparkGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="3" />
                <feMerge>
                  <feMergeNode />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 60 Micro-Tick Marks */}
            <g className="opacity-40">
              {ticks.map((t) => (
                <line
                  key={t.id}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.isMajor ? "#FAF5EF" : "#FAF5EF"}
                  strokeWidth={t.isMajor ? 1.75 : 0.75}
                  strokeOpacity={t.isMajor ? 0.8 : 0.3}
                />
              ))}
            </g>

            {/* Outer Subtle Dial Ring */}
            <circle
              cx="130"
              cy="130"
              r="120"
              fill="none"
              stroke="#FAF5EF"
              strokeOpacity="0.08"
              strokeWidth="1.5"
            />

            {/* Inactive Track */}
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              stroke="#FAF5EF"
              strokeOpacity="0.12"
              strokeWidth="6"
            />

            {/* Active Gradient Stroke */}
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              stroke={mode === "focus" ? "url(#cosmicProgressGrad)" : "#10B981"}
              strokeWidth="7"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-1000 ease-linear"
            />

            {/* Orbiting Spark Particle */}
            {progress > 0 && progress < 100 && (
              <g
                transform={`rotate(90, 130, 130)`}
                className="transition-transform duration-1000 ease-linear"
              >
                <circle
                  cx={sparkX}
                  cy={sparkY}
                  r="6"
                  fill="#FFF"
                  filter="url(#sparkGlow)"
                  className="animate-pulse"
                />
                <circle
                  cx={sparkX}
                  cy={sparkY}
                  r="3.5"
                  fill="#F4B838"
                />
              </g>
            )}
          </svg>

          {/* Center Digital HUD */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <p
              className={`font-display font-bold leading-none tabular-nums text-cream drop-shadow-[0_0_24px_rgba(232,90,60,0.35)] transition-all ${
                clockText.length > 5
                  ? "text-3xl sm:text-4xl tracking-tighter"
                  : "text-5xl sm:text-6xl tracking-tight"
              }`}
              aria-label={`${modeLabel} timer ${clockText}`}
            >
              {clockText}
            </p>

            {/* Interactive Subject Pill Dialog */}
            <SubjectPickerModal
              subject={subject}
              subjects={subjects}
              onPickSubject={onPickSubject}
              onSaveSubjects={props.onSaveSubjects}
              triggerClassName="mt-2.5 h-7 max-w-36"
            />

            {/* Completion Percentage & Task Info */}
            {isPomo && (
              <p className="mt-1.5 text-[11px] font-bold text-accent tracking-wide">
                {progress}% Complete
              </p>
            )}
            {focusTask && (
              <p className="mx-auto mt-1 max-w-[140px] truncate text-[11px] font-medium text-cream/75">
                ◎ {focusTask.title}
              </p>
            )}
          </div>
        </div>

        {/* Tactile Quick Adjustment Chips (+5m, -5m, +10m) */}
        {onAdjustTime && (
          <div className="mt-2 flex items-center justify-center gap-2">
            <button
              onClick={() => onAdjustTime(-300)}
              title="Subtract 5 minutes"
              className="flex items-center gap-0.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 px-2.5 py-1 text-[11px] font-bold text-cream/70 hover:text-cream transition active:scale-95"
            >
              <Minus className="size-3" /> 5m
            </button>
            <span className="text-[10px] text-cream/30 font-bold uppercase tracking-wider">Adjust</span>
            <button
              onClick={() => onAdjustTime(300)}
              title="Add 5 minutes"
              className="flex items-center gap-0.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 px-2.5 py-1 text-[11px] font-bold text-accent hover:text-accent/90 transition active:scale-95"
            >
              <Plus className="size-3" /> 5m
            </button>
            <button
              onClick={() => onAdjustTime(600)}
              title="Add 10 minutes"
              className="flex items-center gap-0.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 px-2.5 py-1 text-[11px] font-bold text-cream/70 hover:text-cream transition active:scale-95"
            >
              <Plus className="size-3" /> 10m
            </button>
          </div>
        )}
      </div>

      {/* Round Dots Bar */}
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
                  <Play className="size-3 mr-1 fill-current" /> Resume
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onFinishIdle}
                  className="rounded-xl bg-cream/15 px-3 py-1 h-7 text-xs font-bold text-cream hover:bg-cream/25"
                >
                  <Check className="size-3 mr-1" /> Finish & Save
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
            className="w-full rounded-2xl bg-gradient-to-r from-accent via-accent to-amber-400 px-10 py-3.5 text-base font-extrabold text-ink transition active:scale-95 md:py-4 md:text-lg shadow-lg hover:shadow-accent/20"
          >
            {runLabel}
          </button>
        </MagneticButton>

        {isPomo && mode === "break" && (
          <Button
            variant="ghost"
            onClick={skipBreak}
            className="rounded-2xl bg-cream/10 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 md:py-4 border border-white/5"
          >
            Skip
          </Button>
        )}

        <button
          onClick={endAndSave}
          disabled={isPendingSave}
          className="rounded-2xl bg-cream/10 hover:bg-cream/15 border border-white/5 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 disabled:opacity-50 md:py-4"
        >
          End
        </button>
      </div>

      {hint && <p className="relative mt-2 text-right text-[11px] font-semibold text-cream/70">{hint}</p>}
    </div>
  );
}
