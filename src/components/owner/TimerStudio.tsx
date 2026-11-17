import React, { useState, useEffect } from "react";
import { TIMER_THEMES, TimerThemeId, useTimerTheme } from "@/lib/timer-themes";
import { TimerDispatcher } from "@/components/timer-themes/TimerDispatcher";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Zap,
  RotateCcw,
  CheckCircle2,
  Sliders,
  Check,
  Globe,
  Eye,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

const card = "rounded-3xl bg-card p-5 sm:p-6 shadow-sm ring-1 ring-border/60";

export function TimerStudio() {
  const {
    activeThemeId,
    allThemes,
    previewTheme,
    publishTheme,
    isPublishing,
    serverThemeId,
  } = useTimerTheme();

  // Selected theme in the studio (default to currently active)
  const [selectedTheme, setSelectedTheme] = useState<TimerThemeId>(activeThemeId);

  // Sandbox interactive simulation state
  const [simRunning, setSimRunning] = useState(false);
  const [simProgress, setSimProgress] = useState(48); // default to 48% for great visuals
  const [simSeconds, setSimSeconds] = useState(1498); // 24m 58s
  const [simMode, setSimMode] = useState<"focus" | "break">("focus");
  const [simType, setSimType] = useState<"pomodoro" | "normal">("pomodoro");
  const [simRound, setSimRound] = useState(2);
  const [simSubject, setSimSubject] = useState("Physics");
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  // Keep studio selected theme in sync on initial mount
  useEffect(() => {
    setSelectedTheme(activeThemeId);
  }, [activeThemeId]);

  // Live timer tick inside sandbox when running
  useEffect(() => {
    if (!simRunning) return;
    const interval = setInterval(() => {
      setSimSeconds((s) => {
        if (s <= 1) {
          setSimRunning(false);
          return 0;
        }
        return s - 1;
      });
      setSimProgress((p) => Math.min(100, p + 0.2));
    }, 1000);
    return () => clearInterval(interval);
  }, [simRunning]);

  // Format seconds to mm:ss or hh:mm:ss
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const currentMeta = TIMER_THEMES[selectedTheme];
  const isCurrentlyPublished = serverThemeId === selectedTheme;

  const handlePublish = async (themeId: TimerThemeId) => {
    try {
      await publishTheme(themeId);
    } catch (err: any) {
      toast.error(err.message || "Failed to publish theme");
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={`${card} relative overflow-hidden bg-gradient-to-br from-[#19181F] via-[#211E2A] to-[#14131A] text-cream border border-white/10`}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-12 -bottom-12 size-56 rounded-full bg-accent/20 blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-accent/25 text-accent border border-accent/40 px-3 py-0.5 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="size-3.5" />
                Pure Visual Timer Themes
              </span>
              <span className="flex items-center gap-1.5 text-xs font-bold text-cream/70 bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10">
                <Globe className="size-3 text-mint" />
                Live in App: <strong className="text-accent">{TIMER_THEMES[serverThemeId]?.name || "Neon Eclipse"}</strong>
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-cream">
              Clean Timer Redesign Lab
            </h2>
            <p className="text-sm text-cream/75 max-w-2xl leading-relaxed">
              100% exact 1:1 controls, zero bloat, zero clutter. Every design keeps your exact layout (mode label, round count, action icons, numbers, subject pill, round pills, and big magnetic buttons) with high-end modern visual dial finishes.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              onClick={() => handlePublish(selectedTheme)}
              disabled={isPublishing || isCurrentlyPublished}
              className={`rounded-2xl px-5 py-6 text-sm font-black shadow-lg transition active:scale-95 ${
                isCurrentlyPublished
                  ? "bg-mint/20 text-mint border border-mint/40 cursor-default"
                  : "bg-gradient-to-r from-accent via-amber-400 to-brand text-ink hover:opacity-95"
              }`}
            >
              {isCurrentlyPublished ? (
                <>
                  <CheckCircle2 className="size-4 mr-2" />
                  Currently Live in Production
                </>
              ) : isPublishing ? (
                <>
                  <RefreshCw className="size-4 mr-2 animate-spin" />
                  Publishing to Live App...
                </>
              ) : (
                <>
                  <Zap className="size-4 mr-2 fill-current" />
                  Publish "{currentMeta.shortName}" to App
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Theme Cards Grid Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {allThemes.map((t) => {
          const isSelected = selectedTheme === t.id;
          const isLive = serverThemeId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTheme(t.id);
                previewTheme(t.id);
              }}
              className={`relative flex flex-col justify-between rounded-3xl p-4 text-left transition-all duration-300 border ${
                isSelected
                  ? "bg-card ring-2 ring-brand shadow-md border-transparent"
                  : "bg-card/70 hover:bg-card border-border/80 hover:border-brand/40"
              }`}
            >
              {isLive && (
                <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-mint/15 text-mint border border-mint/30 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                  <span className="size-1.5 rounded-full bg-mint animate-pulse" />
                  LIVE
                </span>
              )}

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{t.icon}</span>
                  <span className="text-[10px] font-black uppercase tracking-wider rounded-md bg-accent/15 text-accent px-1.5 py-0.5">
                    {t.badge}
                  </span>
                </div>
                <h4 className="font-display text-sm font-bold text-foreground leading-snug">
                  {t.name}
                </h4>
                <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                  {t.tagline}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
                <span className={`text-[10px] font-bold ${isSelected ? "text-brand" : "text-muted-foreground"}`}>
                  {isSelected ? "Active in Sandbox" : "Click to Preview"}
                </span>
                <span className="text-xs">{isSelected ? "●" : "○"}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Interactive Sandbox Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6 items-start">
        {/* Left: The Live Rendered Timer */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
              <Eye className="size-4 text-brand" />
              Live Interactive Sandbox — {currentMeta.name}
            </h3>
            <span className="text-xs font-semibold text-muted-foreground">
              Interact, tap buttons & test states below
            </span>
          </div>

          <div className="rounded-[36px] bg-[#0F0E14] p-2.5 sm:p-3.5 shadow-2xl border border-white/10">
            <TimerDispatcher
              themeOverride={selectedTheme}
              clockText={formatTime(simSeconds)}
              modeLabel={simType === "normal" ? "Stopwatch" : simMode === "focus" ? "Focus session" : "Break"}
              mode={simMode}
              timerType={simType}
              round={simRound}
              totalRounds={4}
              running={simRunning}
              progress={simProgress}
              subject={simSubject}
              subjects={["Physics", "Chemistry", "Maths"]}
              onPickSubject={(s) => setSimSubject(s)}
              focusTask={{ title: "Solve Optics PYQs" }}
              toggleRun={() => setSimRunning((r) => !r)}
              runLabel={simRunning ? "Pause" : "Start"}
              endAndSave={() => {
                toast.success("End clicked: In live app, this saves the focus session.");
                setSimRunning(false);
              }}
              skipBreak={() => {
                setSimMode("focus");
                setSimRound((r) => Math.min(4, r + 1));
                toast.info("Break skipped, back to focus session!");
              }}
              alerts={{
                enabled: alertsEnabled,
                toggle: () => setAlertsEnabled((e) => !e),
              }}
              togglePip={() => toast.info("Picture-in-Picture test")}
              isPipActive={false}
              enterFocus={() => toast.info("Fullscreen focus mode test")}
              hint="End to log 24m 58s"
            />
          </div>
        </div>

        {/* Right: Sandbox Controls & Theme Specs */}
        <div className="space-y-4">
          {/* Quick Simulation Adjusters Card */}
          <div className={`${card} space-y-4`}>
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
                <Sliders className="size-4 text-accent" />
                Sandbox Controls
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSimRunning(false);
                  setSimProgress(48);
                  setSimSeconds(1498);
                  setSimMode("focus");
                  setSimType("pomodoro");
                  setSimRound(2);
                }}
                className="h-7 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3 mr-1" /> Reset
              </Button>
            </div>

            {/* Progress Slider (Test all stages instantly) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-muted-foreground">Elapsed Arc Simulation:</span>
                <span className="text-brand font-mono">{Math.round(simProgress)}% Complete</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={simProgress}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSimProgress(val);
                  setSimSeconds(Math.round(1500 * (1 - val / 100)));
                }}
                className="w-full accent-brand cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground font-semibold px-0.5">
                <span>0% Start</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100% Complete</span>
              </div>
            </div>

            {/* Mode & Phase Switches */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                size="sm"
                variant={simMode === "focus" ? "default" : "outline"}
                onClick={() => setSimMode("focus")}
                className="text-xs font-bold rounded-xl"
              >
                Focus Phase
              </Button>
              <Button
                size="sm"
                variant={simMode === "break" ? "default" : "outline"}
                onClick={() => setSimMode("break")}
                className="text-xs font-bold rounded-xl"
              >
                Break Phase
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant={simType === "pomodoro" ? "secondary" : "outline"}
                onClick={() => setSimType("pomodoro")}
                className="text-xs font-bold rounded-xl"
              >
                Pomodoro
              </Button>
              <Button
                size="sm"
                variant={simType === "normal" ? "secondary" : "outline"}
                onClick={() => setSimType("normal")}
                className="text-xs font-bold rounded-xl"
              >
                Stopwatch
              </Button>
            </div>

            {/* Round Stepper */}
            {simType === "pomodoro" && (
              <div className="flex items-center justify-between text-xs font-bold pt-1">
                <span className="text-muted-foreground">Round:</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((r) => (
                    <button
                      key={r}
                      onClick={() => setSimRound(r)}
                      className={`size-7 rounded-lg text-xs font-bold transition ${
                        simRound === r
                          ? "bg-brand text-brand-foreground shadow-sm"
                          : "bg-muted/70 hover:bg-muted text-foreground"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Specs & Description Card */}
          <div className={`${card} space-y-3`}>
            <div className="flex items-center gap-2">
              <span className="text-xl">{currentMeta.icon}</span>
              <div>
                <h4 className="font-display text-sm font-bold text-foreground">
                  {currentMeta.name}
                </h4>
                <p className="text-xs text-muted-foreground">{currentMeta.tagline}</p>
              </div>
            </div>

            <p className="text-xs text-foreground/85 leading-relaxed bg-muted/40 p-3 rounded-2xl border border-border/50">
              {currentMeta.description}
            </p>

            <div className="pt-2 border-t border-border/60 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePublish("classic")}
                className="text-xs rounded-xl"
              >
                Revert to Classic OG
              </Button>

              <Button
                size="sm"
                onClick={() => handlePublish(selectedTheme)}
                disabled={isPublishing || isCurrentlyPublished}
                className={`rounded-xl text-xs font-bold ${
                  isCurrentlyPublished
                    ? "bg-mint/20 text-mint border border-mint/40"
                    : "bg-brand text-brand-foreground"
                }`}
              >
                {isCurrentlyPublished ? "Live in App" : "Publish This Theme"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
