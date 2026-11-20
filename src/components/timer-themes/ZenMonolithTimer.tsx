import React from "react";
import { TimerThemeProps } from "./types";
import { Button } from "@/components/ui/button";
import { BookOpen, ExternalLink, Play, Pause, Check, Volume2, VolumeX, CloudRain, Headphones, Coffee, Plus, Minus } from "lucide-react";
import { SubjectPickerModal } from "./SubjectPickerModal";

export function ZenMonolithTimer(props: TimerThemeProps) {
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
    ambient,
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

  // Ambient soundscape options
  const soundscapes = [
    { key: "off", label: "Mute", icon: <VolumeX className="size-3" /> },
    { key: "rain", label: "Rain", icon: <CloudRain className="size-3" /> },
    { key: "brown", label: "Deep Focus", icon: <Headphones className="size-3" /> },
    { key: "white", label: "White Noise", icon: <Coffee className="size-3" /> },
  ] as const;

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[#121118]/95 backdrop-blur-2xl p-6 text-cream border border-white/10 shadow-2xl transition-all duration-500">
      {/* Top Header: Clean & Zen */}
      <div className="relative flex items-center justify-between gap-2 pb-2 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-cream/60">
            • {subject || "STUDY SESSION"} •
          </span>
          {isPomo && (
            <span className="text-[11px] font-bold text-accent">
              [{mode === "focus" ? `FOCUS ${round}/${totalRounds}` : "BREAK"}]
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {alerts && (
            <button
              onClick={alerts.toggle}
              title="Chime alert"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 px-2.5 py-1 text-[11px] font-bold text-cream/70 transition active:scale-95"
            >
              {alerts.enabled ? "🔔" : "🔕"}
            </button>
          )}
          {togglePip && (
            <button
              onClick={togglePip}
              title="Mini Timer PiP"
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition active:scale-95 flex items-center gap-1.5 border border-white/5 ${
                isPipActive ? "bg-accent text-ink" : "bg-white/5 text-cream/70 hover:bg-white/10"
              }`}
            >
              <ExternalLink className="size-3" />
            </button>
          )}
          {enterFocus && (
            <button
              onClick={enterFocus}
              title="Fullscreen Zen"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 px-2.5 py-1 text-[11px] font-bold text-cream/70 transition active:scale-95"
            >
              ⛶
            </button>
          )}
        </div>
      </div>

      {/* Main Monolith Time Display */}
      <div className="my-6 flex flex-col items-center justify-center text-center">
        {/* Massive Space Grotesk Tabular Digits */}
        <p
          className={`font-display font-black leading-none tabular-nums tracking-tighter text-cream drop-shadow-[0_0_28px_rgba(232,90,60,0.25)] select-none transition-all ${
            clockText.length > 5
              ? "text-4xl sm:text-5xl md:text-6xl"
              : "text-6xl sm:text-7xl md:text-8xl"
          }`}
          aria-label={`${modeLabel} timer ${clockText}`}
        >
          {clockText}
        </p>

        {/* Horizontal Segmented Progress Ribbon */}
        {isPomo && (
          <div className="mt-5 w-full max-w-md">
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand via-accent to-mint transition-all duration-1000 ease-linear shadow-[0_0_12px_rgba(244,184,56,0.5)]"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-cream/50 px-1">
              <span>0%</span>
              <span className="text-accent">{progress}% Complete</span>
              <span>100%</span>
            </div>
          </div>
        )}

        {/* Active Task Quote Spotlight */}
        {focusTask ? (
          <div className="mt-4 max-w-md rounded-2xl bg-white/5 border border-white/5 px-4 py-2 text-center">
            <p className="text-xs font-medium text-cream/90 italic">
              "{focusTask.title}"
            </p>
          </div>
        ) : (
          <SubjectPickerModal
            subject={subject}
            subjects={subjects}
            onPickSubject={onPickSubject}
            onSaveSubjects={props.onSaveSubjects}
            variant="minimal"
            triggerClassName="mt-3"
          />
        )}

        {/* Micro Ambient Audio Quick-Toggle Strip */}
        {ambient && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-white/[0.04] border border-white/5 p-1.5">
            <span className="text-[10px] font-bold text-cream/40 uppercase tracking-wider px-2">
              Soundscape:
            </span>
            {soundscapes.map((s) => (
              <button
                key={s.key}
                onClick={() => ambient.play(s.key as any)}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold transition active:scale-95 ${
                  ambient.kind === s.key
                    ? "bg-brand text-brand-foreground shadow-sm"
                    : "text-cream/60 hover:text-cream hover:bg-white/5"
                }`}
              >
                {s.icon}
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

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

      {/* Tactile Split Controls: [-5m] [❚❚ PAUSE] [+5m] [FINISH] */}
      <div className="mt-2 flex items-center justify-center gap-2 sm:gap-3">
        {onAdjustTime && (
          <button
            onClick={() => onAdjustTime(-300)}
            title="Subtract 5 mins"
            className="flex items-center gap-0.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 px-3 py-3 text-xs font-bold text-cream/70 hover:text-cream transition active:scale-95 shrink-0"
          >
            <Minus className="size-3" /> 5m
          </button>
        )}

        <button
          onClick={toggleRun}
          className="flex-1 max-w-xs rounded-2xl bg-cream text-ink hover:bg-cream/90 font-extrabold py-3.5 text-base sm:text-lg transition active:scale-95 shadow-lg"
        >
          {running ? "❚❚ PAUSE" : "▶ START FLOW"}
        </button>

        {onAdjustTime && (
          <button
            onClick={() => onAdjustTime(300)}
            title="Add 5 mins"
            className="flex items-center gap-0.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 px-3 py-3 text-xs font-bold text-accent hover:text-accent/90 transition active:scale-95 shrink-0"
          >
            <Plus className="size-3" /> 5m
          </button>
        )}

        {isPomo && mode === "break" && (
          <Button
            variant="ghost"
            onClick={skipBreak}
            className="rounded-2xl bg-white/5 px-4 py-3.5 text-sm font-bold text-cream hover:bg-white/10 transition"
          >
            Skip
          </Button>
        )}

        <button
          onClick={endAndSave}
          disabled={isPendingSave}
          className="rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 px-4 py-3.5 text-sm font-bold text-cream/70 hover:text-cream transition disabled:opacity-50"
        >
          Finish
        </button>
      </div>

      {hint && <p className="relative mt-3 text-center text-[11px] font-medium text-cream/50">{hint}</p>}
    </div>
  );
}
