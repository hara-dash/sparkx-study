import { useEffect, useState } from "react";
import { Sparkles, LayoutTemplate, X, Check } from "lucide-react";
import { useUser } from "@/lib/auth";
import {
  applyUiPreset,
  getStoredUiPreset,
  UI_PROMPT_DISMISSED_PREFIX,
  type UiPreset,
} from "@/lib/ui-preferences";
import { toast } from "sonner";

export function UiPresetPrompt() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<UiPreset>(() => getStoredUiPreset());

  useEffect(() => {
    if (!user?.id) return;

    const seenKey = `${UI_PROMPT_DISMISSED_PREFIX}${user.id}`;
    try {
      if (localStorage.getItem(seenKey) === "1") return;
    } catch {
      return;
    }

    const timer = setTimeout(() => {
      try {
        if (sessionStorage.getItem("sparkx_tour_active") === "true") return;
      } catch {}
      setOpen(true);
    }, 1800);

    return () => clearTimeout(timer);
  }, [user?.id]);

  if (!open || !user?.id) return null;

  const markSeen = () => {
    try {
      localStorage.setItem(`${UI_PROMPT_DISMISSED_PREFIX}${user.id}`, "1");
    } catch {}
    setOpen(false);
  };

  const handleApply = (preset: UiPreset) => {
    setSelected(preset);
    applyUiPreset(preset);
    markSeen();
    toast.success(
      preset === "classic"
        ? "Classic mode enabled — downside nav bar & Classic OG timer active!"
        : "Minimalist mode active — you can customize anytime in Settings.",
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ui-preset-prompt-title"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-border/70 bg-card/95 p-5 shadow-2xl">
        <button
          type="button"
          onClick={markSeen}
          aria-label="Close style prompt"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold text-brand mb-2">
            <LayoutTemplate className="h-3 w-3" />
            Choose Your Vibe
          </div>
          <h2
            id="ui-preset-prompt-title"
            className="font-display text-lg font-black tracking-tight text-foreground"
          >
            Minimalist or Classic Study SparkX?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Pick how you want your navigation bar and focus timer to look. You can change presets anytime in{" "}
            <span className="font-semibold text-foreground">Settings → Appearance</span>.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleApply("minimalist")}
            className={`group text-left rounded-2xl border p-3.5 transition-all ${
              selected === "minimalist"
                ? "border-brand bg-brand/10 ring-1 ring-brand/40"
                : "border-border/70 bg-background/60 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-brand" />
                Minimalist
              </span>
              {selected === "minimalist" && (
                <span className="rounded-full bg-brand px-1.5 py-0.5 text-[9px] font-black text-white">
                  Current
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Floating capsule navigation bar &amp; Neon Eclipse dark timer dial.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleApply("classic")}
            className={`group text-left rounded-2xl border p-3.5 transition-all ${
              selected === "classic"
                ? "border-brand bg-brand/10 ring-1 ring-brand/40"
                : "border-border/70 bg-background/60 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-foreground">
                🎯 Classic
              </span>
              {selected === "classic" && (
                <Check className="h-3.5 w-3.5 text-brand" />
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Downside navigation bar &amp; Classic OG pulse-ring timer.
            </p>
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={markSeen}
            className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            Keep current &amp; don&apos;t ask again
          </button>
        </div>
      </div>
    </div>
  );
}
