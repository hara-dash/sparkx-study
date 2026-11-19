import { useState, useEffect } from "react";
import { Check, ExternalLink, Sparkles, Layout, Flame, Zap, Shield, Eye, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfig, useLandingVersion } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";
import { toast } from "sonner";

export function LandingPageStudio() {
  const config = useConfig();
  const serverVersion = useLandingVersion();
  const save = useSaveConfig();

  // Local state for immediate optimistic feedback (defaults to server active version, or beta)
  const [selectedVersion, setSelectedVersion] = useState<"classic" | "beta">(() => {
    if (typeof window !== "undefined") {
      const local = localStorage.getItem("studyspark_landing_version");
      if (local === "classic" || local === "beta") return local;
    }
    return serverVersion === "classic" ? "classic" : "beta";
  });

  useEffect(() => {
    const local = typeof window !== "undefined" ? localStorage.getItem("studyspark_landing_version") : null;
    if (local === "classic" || local === "beta") {
      setSelectedVersion(local);
    } else {
      setSelectedVersion(serverVersion);
    }
  }, [serverVersion]);

  function handleSelectVersion(version: "classic" | "beta") {
    setSelectedVersion(version);
    if (typeof window !== "undefined") {
      localStorage.setItem("studyspark_landing_version", version);
    }

    save.mutate(
      { key: "landing_version", value: version },
      {
        onSuccess: () => {
          toast.success(`Landing page updated to ${version === "classic" ? "Classic (OG)" : "Beta (Modern)"}!`);
        },
        onError: (err) => {
          toast.error(`Failed to update landing page: ${err instanceof Error ? err.message : String(err)}`);
        },
      }
    );
  }

  const isClassicActive = selectedVersion === "classic";
  const isBetaActive = selectedVersion === "beta";

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/10 text-brand border border-brand/25">
              <Layout className="size-3.5" />
              <span>Landing Page Command Center</span>
            </div>
            <h2 className="font-display text-2xl font-black text-foreground">
              Homepage Layout Switcher 🚀
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              Switch between your beloved original <strong>Classic (OG)</strong> landing page and the experimental <strong>Beta (Modern)</strong> landing page anytime with one click.
            </p>
          </div>

          {/* Current Active Indicator */}
          <div className="rounded-2xl border border-border/70 bg-background/80 px-4 py-3 shadow-inner flex items-center gap-3">
            <span className="size-3 rounded-full bg-emerald-500 animate-ping" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block">
                Live Visitor Status
              </span>
              <span className="text-sm font-black text-foreground">
                {isClassicActive ? "Classic OG Landing (Active Primary)" : "Beta Modern Landing (Active)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Version Option Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Option 1: Classic OG Landing Page */}
        <div
          className={`rounded-3xl border-2 p-6 sm:p-7 space-y-5 transition-all duration-200 relative overflow-hidden flex flex-col justify-between ${
            isClassicActive
              ? "border-brand bg-card shadow-lg ring-2 ring-brand/20"
              : "border-border/70 bg-card/60 hover:border-brand/40 hover:bg-card"
          }`}
        >
          {isClassicActive && (
            <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-black uppercase tracking-wider">
              <Check className="size-3.5" />
              <span>Active Primary</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 grid place-items-center text-amber-500 font-black">
                <Flame className="size-6 fill-amber-500" />
              </div>
              <div>
                <h3 className="font-display text-xl font-black text-foreground flex items-center gap-2">
                  Classic OG Landing
                </h3>
                <span className="text-xs font-bold text-muted-foreground">The Original Proven Experience</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Your original, rock-solid Study Spark homepage. Clean cream & dark sanctuary aesthetic, 3D interactive tilt cards, magnetic CTAs, live focus sprint knob, 4-step daily rhythm, and mystery classified ranker vault.
            </p>

            {/* Feature Highlights */}
            <div className="space-y-2 rounded-2xl bg-background/60 p-4 border border-border/60 text-xs">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Sparkles className="size-3.5 text-amber-500 shrink-0" />
                <span>Original cream/ink theme matching internal app UI</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Zap className="size-3.5 text-brand shrink-0" />
                <span>3D interactive tilt cards & tactile sprint knob</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Shield className="size-3.5 text-emerald-500 shrink-0" />
                <span>Classified ranker vault & 4-step repeatable focus loop</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Check className="size-3.5 text-violet-500 shrink-0" />
                <span>100% lightweight, low memory & battery consumption</span>
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center gap-3 border-t border-border/60">
            <Button
              type="button"
              disabled={isClassicActive || save.isPending}
              onClick={() => handleSelectVersion("classic")}
              className={`w-full sm:flex-1 h-11 rounded-2xl font-black text-xs uppercase tracking-wider transition ${
                isClassicActive
                  ? "bg-emerald-600 hover:bg-emerald-600 text-white cursor-default"
                  : "bg-brand text-brand-foreground hover:brightness-110 active:scale-95 shadow-sm"
              }`}
            >
              {isClassicActive ? "✓ Active Primary" : "Set as Active Primary"}
            </Button>

            <Button
              asChild
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto h-11 rounded-2xl font-bold text-xs border-border/80 hover:bg-muted"
            >
              <a href="/?v=classic" target="_blank" rel="noreferrer" className="flex items-center gap-1.5">
                <Eye className="size-3.5 text-brand" />
                <span>Live Preview</span>
                <ExternalLink className="size-3 opacity-60 ml-0.5" />
              </a>
            </Button>
          </div>
        </div>

        {/* Option 2: Beta Modern Landing Page */}
        <div
          className={`rounded-3xl border-2 p-6 sm:p-7 space-y-5 transition-all duration-200 relative overflow-hidden flex flex-col justify-between ${
            isBetaActive
              ? "border-brand bg-card shadow-lg ring-2 ring-brand/20"
              : "border-border/70 bg-card/60 hover:border-brand/40 hover:bg-card"
          }`}
        >
          {isBetaActive && (
            <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-black uppercase tracking-wider">
              <Check className="size-3.5" />
              <span>Active Primary</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 grid place-items-center text-cyan-500 font-black">
                <Sparkles className="size-6" />
              </div>
              <div>
                <h3 className="font-display text-xl font-black text-foreground flex items-center gap-2">
                  Beta Modern Landing
                </h3>
                <span className="text-xs font-bold text-muted-foreground">Single-Viewport Experimental Layout</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              The single-viewport, full-bleed retro dot-matrix layout with hardware-cached focus chronometer dial, live ease-out metrics counter, responsive pillars, and companion previews. Kept safe for future upgrades.
            </p>

            {/* Feature Highlights */}
            <div className="space-y-2 rounded-2xl bg-background/60 p-4 border border-border/60 text-xs">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Sparkles className="size-3.5 text-cyan-500 shrink-0" />
                <span>Bubbledot retro dot-matrix display typography</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Zap className="size-3.5 text-brand shrink-0" />
                <span>Centered symmetrical still chronometer dial</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Shield className="size-3.5 text-emerald-500 shrink-0" />
                <span>Ease-out animated 4-metric statistics strip</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Check className="size-3.5 text-violet-500 shrink-0" />
                <span>Integrated classic timer knob at #demo-timer</span>
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center gap-3 border-t border-border/60">
            <Button
              type="button"
              disabled={isBetaActive || save.isPending}
              onClick={() => handleSelectVersion("beta")}
              className={`w-full sm:flex-1 h-11 rounded-2xl font-black text-xs uppercase tracking-wider transition ${
                isBetaActive
                  ? "bg-emerald-600 hover:bg-emerald-600 text-white cursor-default"
                  : "bg-brand text-brand-foreground hover:brightness-110 active:scale-95 shadow-sm"
              }`}
            >
              {isBetaActive ? "✓ Active Primary" : "Set as Active Primary"}
            </Button>

            <Button
              asChild
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto h-11 rounded-2xl font-bold text-xs border-border/80 hover:bg-muted"
            >
              <a href="/?v=beta" target="_blank" rel="noreferrer" className="flex items-center gap-1.5">
                <Eye className="size-3.5 text-brand" />
                <span>Live Preview</span>
                <ExternalLink className="size-3 opacity-60 ml-0.5" />
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Safety Notice & Direct Access Card */}
      <div className="rounded-3xl border border-border/70 bg-background/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <h4 className="font-display text-base font-black text-foreground">
            Zero Disruption Guarantee 🛡️
          </h4>
          <p className="text-xs text-muted-foreground">
            Both landing pages are permanently preserved and isolated. Switching is instant and safe. You can also view either version by adding <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-mono">?v=classic</code> or <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-mono">?v=beta</code> to the URL.
          </p>
        </div>

        <Button
          asChild
          variant="secondary"
          className="rounded-2xl font-bold text-xs shrink-0"
        >
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2">
            <span>View Current Homepage</span>
            <ArrowRight className="size-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
