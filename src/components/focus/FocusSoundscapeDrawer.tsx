import { useState, useEffect } from "react";
import { 
  Headphones, Volume2, VolumeX, Sparkles, X, Play, Square, 
  Zap, Waves, Moon, Shield, CloudRain, Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  binauralEngine, 
  BINAURAL_PRESETS, 
  BinauralPresetId, 
  BinauralPreset 
} from "@/lib/binaural-beats";

interface FocusSoundscapeDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function FocusSoundscapeDrawer({ open, onClose }: FocusSoundscapeDrawerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePresetId, setActivePresetId] = useState<BinauralPresetId>("gamma_40");
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    setIsPlaying(binauralEngine.getIsRunning());
    const preset = binauralEngine.getActivePreset();
    if (preset) setActivePresetId(preset.id);
    setVolume(binauralEngine.getVolume());

    const handleState = (e: any) => {
      setIsPlaying(e.detail.isRunning);
      if (e.detail.preset) setActivePresetId(e.detail.preset.id);
      setVolume(e.detail.volume);
    };

    window.addEventListener("study-spark-binaural-state-change", handleState);
    return () => window.removeEventListener("study-spark-binaural-state-change", handleState);
  }, []);

  function togglePlay() {
    if (isPlaying) {
      binauralEngine.stop();
    } else {
      binauralEngine.start(activePresetId, volume);
    }
  }

  function selectPreset(id: BinauralPresetId) {
    setActivePresetId(id);
    if (isPlaying) {
      binauralEngine.start(id, volume);
    }
  }

  function handleVolumeChange(newVol: number) {
    setVolume(newVol);
    binauralEngine.setVolume(newVol);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/15 bg-card/95 text-card-foreground p-5 sm:p-6 shadow-2xl backdrop-blur-2xl ring-1 ring-border/50 scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-2xl bg-brand/15 text-brand border border-brand/30">
              <Headphones className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-black text-ink dark:text-cream flex items-center gap-1.5">
                Binaural Brainwave Synth & Focus Soundscapes
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Synthesized client-side via Web Audio API. 0 latency, zero streaming buffering.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted transition"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Headphones Advisory Banner */}
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
          <Info className="size-3.5 shrink-0" />
          <span>Use stereo headphones for genuine 40Hz / 10Hz neural phase-locking effects.</span>
        </div>

        {/* Live Audio Visualizer Bar when playing */}
        {isPlaying && (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand/10 border border-brand/25 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-end gap-1 h-5">
                {[0.4, 0.8, 1.0, 0.6, 0.9, 0.5, 0.7].map((h, i) => (
                  <span
                    key={i}
                    className="w-1 bg-brand rounded-full animate-pulse"
                    style={{
                      height: `${h * 100}%`,
                      animationDelay: `${i * 0.15}s`,
                      animationDuration: "0.8s",
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-black text-brand">
                Synthesizing {BINAURAL_PRESETS[activePresetId].name}...
              </span>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider text-brand/80">
              {BINAURAL_PRESETS[activePresetId].badge}
            </span>
          </div>
        )}

        {/* Preset Cards Grid */}
        <div className="mt-4 space-y-2.5">
          <label className="block text-xs font-bold text-muted-foreground">Select Brainwave Frequency & Soundscape</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(BINAURAL_PRESETS) as BinauralPresetId[]).map((key) => {
              const preset = BINAURAL_PRESETS[key];
              const isSelected = activePresetId === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectPreset(key)}
                  className={`rounded-2xl p-3 text-left border transition-all ${
                    isSelected
                      ? "bg-brand/15 border-brand ring-1 ring-brand shadow-sm"
                      : "bg-background/80 border-border/70 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-lg">{preset.icon}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase ${
                        isSelected ? "bg-brand text-cream" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-xs font-black text-ink dark:text-cream">{preset.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{preset.subtitle}</p>
                  <p className="text-[9px] text-brand/80 dark:text-brand-foreground/75 font-semibold mt-1">
                    Best for: {preset.recommendedFor}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Volume & Controls Strip */}
        <div className="mt-5 space-y-3 pt-3 border-t border-border/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
              {volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              <span>Volume</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="flex-1 max-w-[240px] accent-brand cursor-pointer"
            />
            <span className="text-xs font-mono font-bold text-muted-foreground w-8 text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              className={`flex-1 gap-2 font-black shadow-md ${
                isPlaying ? "bg-rose-500 hover:bg-rose-600 text-white" : "bg-brand hover:opacity-95 text-cream"
              }`}
              onClick={togglePlay}
            >
              {isPlaying ? (
                <>
                  <Square className="size-4 fill-white" /> Pause Soundscape
                </>
              ) : (
                <>
                  <Play className="size-4 fill-current" /> Start {BINAURAL_PRESETS[activePresetId].name}
                </>
              )}
            </Button>
            <Button variant="outline" onClick={onClose} className="font-bold">
              Done
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
