import React, { useState } from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { BookOpen, ExternalLink, Play, Pause, Check, Target, Compass, Sparkles, Layers, CheckCircle2 } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

const INTENT_TAGS = [
  { id: "theory", label: "Theory 📖" },
  { id: "pyq", label: "PYQ Practice 📐" },
  { id: "revision", label: "Revision ⚡" },
  { id: "mock", label: "Mock Test 🎯" },
];

export function TactileCockpitTimer(props: TimerThemeProps) {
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
  } = props;

  const isPomo = timerType === "pomodoro";
  const [selectedIntent, setSelectedIntent] = useState("pyq");
  const [taskCompleted, setTaskCompleted] = useState(false);

  // Progressive 4-Quadrant Arc Calculation
  // Total circumference for radius 84 = 2 * PI * 84 = ~527.7
  // Each quadrant is ~120px arc with 12px gap
  const numArcs = Math.max(1, totalRounds);
  const arcRadius = 88;
  const arcCircumference = 2 * Math.PI * arcRadius;
  const arcLength = (arcCircumference / numArcs) - 10; // 10px gap between quadrants

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[#14131B] p-5 text-cream border border-white/10 shadow-2xl md:p-6 transition-all duration-500">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
            <Compass className="size-3" />
            STUDIO COCKPIT
          </span>
          <span className="text-[11px] font-bold text-cream/70 hidden sm:inline">
            {isPomo ? `Round ${round} of ${totalRounds}` : "Continuous Stopwatch"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {alerts && (
            <button
              onClick={alerts.toggle}
              title="Chime alert"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95"
            >
              {alerts.enabled ? "🔔" : "🔕"}
            </button>
          )}
          {togglePip && (
            <button
              onClick={togglePip}
              title="Mini Timer PiP"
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
              title="Fullscreen cockpit"
              className="rounded-full bg-cream/10 hover:bg-cream/20 border border-white/5 px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1"
            >
              <span>⛶</span>
            </button>
          )}
        </div>
      </div>

      {/* Split Cockpit Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-5 items-center">
        {/* Left Side: Progressive 4-Quadrant Arc Gauge */}
        <div className="relative flex flex-col items-center justify-center">
          <div className="relative size-[210px] flex items-center justify-center">
            {/* Background SVG Quadrant Arcs */}
            <svg className="size-full -rotate-90 transform" viewBox="0 0 220 220">
              <defs>
                <linearGradient id="cockpitActiveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E85A3C" />
                  <stop offset="100%" stopColor="#F4B838" />
                </linearGradient>
              </defs>

              {Array.from({ length: numArcs }).map((_, i) => {
                const angleOffset = (i * 360) / numArcs;
                const isPast = i < round - 1;
                const isCurrent = i === round - 1;

                // Calculate dash offset for current arc based on progress
                const currentOffset = isCurrent
                  ? arcLength - (progress / 100) * arcLength
                  : 0;

                return (
                  <g key={i} transform={`rotate(${angleOffset}, 110, 110)`}>
                    {/* Background Arc Track */}
                    <circle
                      cx="110"
                      cy="110"
                      r={arcRadius}
                      fill="none"
                      stroke="#FAF5EF"
                      strokeOpacity="0.1"
                      strokeWidth="9"
                      strokeDasharray={`${arcLength} ${arcCircumference}`}
                      strokeLinecap="round"
                    />

                    {/* Illuminated Arc */}
                    {(isPast || (isCurrent && progress > 0)) && (
                      <circle
                        cx="110"
                        cy="110"
                        r={arcRadius}
                        fill="none"
                        stroke={isPast ? "#E85A3C" : "url(#cockpitActiveGrad)"}
                        strokeWidth="9"
                        strokeDasharray={`${arcLength} ${arcCircumference}`}
                        strokeDashoffset={isPast ? 0 : currentOffset}
                        strokeLinecap="round"
                        className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                        style={{
                          filter: isPast
                            ? "drop-shadow(0 0 4px rgba(232,90,60,0.6))"
                            : "drop-shadow(0 0 8px rgba(244,184,56,0.8))",
                        }}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Dial Center Digits */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-accent">
                {mode === "focus" ? "FOCUS" : "BREAK"}
              </span>
              <p
                className={`font-display font-black tabular-nums text-cream my-0.5 transition-all ${
                  clockText.length > 5
                    ? "text-2xl sm:text-3xl tracking-tighter"
                    : "text-4xl sm:text-5xl tracking-tight"
                }`}
              >
                {clockText}
              </p>
              {isPomo && (
                <span className="text-[10px] font-bold text-cream/60">
                  {progress}% Complete
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Command HUD, Intent Tagging & Task */}
        <div className="space-y-3.5">
          {/* Active Task Card */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/5 p-3">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-cream/50 mb-1.5">
              <span>Current Task</span>
              <SubjectPickerModal
                subject={subject}
                subjects={subjects}
                onPickSubject={onPickSubject}
                onSaveSubjects={props.onSaveSubjects}
                variant="minimal"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setTaskCompleted(!taskCompleted)}
                className={`size-5 rounded-lg border flex items-center justify-center transition ${
                  taskCompleted
                    ? "bg-mint border-mint text-ink"
                    : "border-white/20 hover:border-white/40 text-transparent"
                }`}
              >
                <Check className="size-3.5 stroke-[3]" />
              </button>
              <p
                className={`text-xs font-semibold truncate ${
                  taskCompleted ? "line-through text-cream/40" : "text-cream"
                }`}
              >
                {focusTask?.title || `Master ${subject || "Core Concepts"}`}
              </p>
            </div>
          </div>

          {/* Session Intent Chips */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-cream/50 mb-1.5">
              Session Intent
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INTENT_TAGS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedIntent(t.id)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-bold transition active:scale-95 ${
                    selectedIntent === t.id
                      ? "bg-brand text-brand-foreground shadow-sm"
                      : "bg-white/5 text-cream/60 hover:bg-white/10 hover:text-cream"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Button Row */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={toggleRun}
              className={`flex-1 rounded-2xl py-3 px-5 text-sm sm:text-base font-black transition active:scale-95 shadow-lg ${
                running
                  ? "bg-white/10 text-cream hover:bg-white/15"
                  : "bg-accent text-ink hover:bg-accent/90"
              }`}
            >
              {runLabel}
            </button>

            {isPomo && mode === "break" && (
              <Button
                variant="ghost"
                onClick={skipBreak}
                className="rounded-2xl bg-white/5 px-4 text-xs font-bold text-cream"
              >
                Skip Break
              </Button>
            )}

            <button
              onClick={endAndSave}
              disabled={isPendingSave}
              className="rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 px-4 py-3 text-xs font-bold text-cream/70 hover:text-cream transition disabled:opacity-50"
            >
              Finish
            </button>
          </div>
        </div>
      </div>

      {/* Idle Paused Alert Banner */}
      {idlePaused && (
        <div className="relative mt-4 w-full rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 backdrop-blur-md animate-in fade-in slide-in-from-top-1 text-left">
          <div className="flex items-start gap-2.5">
            <div className="rounded-xl bg-amber-400/20 p-2 text-amber-300 shrink-0">
              <Pause className="size-4" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="font-display text-xs font-bold text-cream">
                Timer Paused at Checkpoint ⏸️
              </h4>
              <p className="text-[11px] text-cream/75 leading-relaxed">
                All your focus time is safely preserved!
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

      {hint && <p className="relative mt-3 text-right text-[11px] font-semibold text-cream/60">{hint}</p>}
    </div>
  );
}
