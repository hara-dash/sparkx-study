import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BRAND_DEFAULTS, useBranding, type BrandCfg } from "@/lib/branding";
import { useSaveConfig } from "@/lib/save-config";
import { Button } from "@/components/ui/button";
import {
  Smartphone,
  Monitor,
  Sparkles,
  Upload,
  RotateCcw,
  Check,
  Palette,
  Image as ImageIcon,
  Sliders,
  Globe,
  CheckCircle2,
} from "lucide-react";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";

export function StudioBranding() {
  const cur = useBranding();
  const save = useSaveConfig();
  const [draft, setDraft] = useState<BrandCfg>({ ...cur });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft({ ...cur });
  }, [
    cur.name,
    cur.shortName,
    cur.tagline,
    cur.brand,
    cur.accent,
    cur.radius,
    cur.logo,
    cur.logoUrl,
    cur.pwaLogo,
    cur.inAppLogoMode,
    dirty,
  ]);

  const patch = (p: Partial<BrandCfg>) => {
    setDirty(true);
    setDraft((d) => ({ ...d, ...p }));
  };

  async function uploadImageFile(file: File, target: "inApp" | "pwa") {
    if (!/^image\/(png|jpe?g|webp|svg\+xml)$/.test(file.type)) {
      toast.error("Please use a PNG, JPG, WebP, or SVG image");
      return;
    }
    if (file.size > 2_500_000) {
      toast.error("Image file must be under 2.5 MB");
      return;
    }
    setBusy(true);

    const reader = new FileReader();
    const readDataUrl = new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    try {
      const dataUrl = await readDataUrl;
      const ext =
        file.type === "image/svg+xml"
          ? "svg"
          : (file.type.split("/")[1] ?? "png").replace("jpeg", "jpg");
      const path = `${target}-logo-${Date.now()}.${ext}`;

      let finalUrl = dataUrl;
      try {
        const { error } = await supabase.storage
          .from("branding")
          .upload(path, file, { contentType: file.type, upsert: true });
        if (!error) {
          const { data } = await supabase.storage.from("branding").createSignedUrl(path, 86400 * 365);
          if (data?.signedUrl) {
            finalUrl = data.signedUrl;
          }
        }
      } catch (storageErr) {
        console.warn("Storage upload failed, using Data URL fallback:", storageErr);
      }

      if (target === "inApp") {
        patch({ logo: finalUrl, inAppLogoMode: "custom" });
      } else {
        patch({ pwaLogo: finalUrl });
      }
      toast.success(`${target === "pwa" ? "App Launcher" : "In-App"} logo updated! Click "Save Changes" to publish.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  const handleSave = () => {
    save.mutate(
      {
        key: "brand",
        value: {
          name: draft.name.trim() || BRAND_DEFAULTS.name,
          shortName: draft.shortName.trim() || BRAND_DEFAULTS.shortName,
          tagline: draft.tagline,
          logo: draft.logo,
          pwaLogo: draft.pwaLogo || BRAND_DEFAULTS.pwaLogo,
          inAppLogoMode: draft.inAppLogoMode || "bolt",
          brand: draft.brand,
          accent: draft.accent,
          radius: draft.radius,
        },
      },
      {
        onSuccess: () => {
          setDirty(false);
          toast.success("App setup & branding saved successfully!");
        },
      }
    );
  };

  const handleReset = () => {
    if (!confirm("Reset branding to Study Spark default settings?")) return;
    save.mutate(
      { key: "brand", value: {} },
      {
        onSuccess: () => {
          setDraft({ ...BRAND_DEFAULTS });
          setDirty(false);
          toast.success("Reset to defaults");
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* ─── Hero Overview Card ───────────────────────────────────────── */}
      <div className="rounded-3xl bg-gradient-to-br from-brand/20 via-card to-card p-6 border border-border/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-brand text-brand-foreground text-xs font-black">
              ⚡
            </span>
            <h1 className="font-display text-xl font-black text-foreground">
              App Setup & Logo Customization
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground max-w-xl font-medium">
            Configure how your app looks across different surfaces: choose different logos for browser-downloaded PWA app launchers versus inside the active app.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400 animate-pulse">
              ● Unsaved Changes
            </span>
          )}
          <Button
            size="sm"
            onClick={handleSave}
            disabled={save.isPending || busy}
            className="rounded-full px-5 text-xs font-bold shadow-sm"
          >
            <Check className="size-3.5 mr-1.5" /> Save Changes
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleReset}
            disabled={save.isPending || busy}
            className="rounded-full text-xs font-bold"
          >
            <RotateCcw className="size-3.5 mr-1" /> Reset
          </Button>
        </div>
      </div>

      {/* ─── Section 1: Multi-Purpose Logo Manager ────────────────────── */}
      <div className={box}>
        <div className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="size-5 text-brand" />
            <h2 className="font-display text-lg font-bold">Multi-Purpose Logo Setup</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Assign different logos for different purposes (Downloaded app launcher vs. Inside the app navbar).
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Card A: Browser Download / PWA App Launcher Icon */}
          <div className="rounded-2xl border-2 border-brand/30 bg-brand/5 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="size-4.5 text-brand" />
                <div>
                  <h3 className="font-display text-sm font-black text-foreground">
                    Downloaded App Launcher Icon
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Shown when students download / install through browser to home screen
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">
                Active
              </span>
            </div>

            {/* Live Phone Home Screen Mockup */}
            <div className="rounded-2xl bg-gradient-to-b from-neutral-800 to-neutral-900 p-5 text-center text-white shadow-inner flex flex-col items-center justify-center">
              <p className="text-[10px] uppercase tracking-widest text-neutral-400 mb-2 font-bold">
                📱 Phone Home Screen Preview
              </p>
              <div className="relative size-18 rounded-2xl bg-black/40 p-1 shadow-2xl ring-2 ring-white/10">
                <img
                  src={draft.pwaLogo || "/app-launcher-icon.png"}
                  alt="App Launcher Icon"
                  className="size-full rounded-2xl object-cover shadow-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/app-launcher-icon.png";
                  }}
                />
              </div>
              <span className="mt-2 font-display text-xs font-black tracking-tight text-neutral-200">
                {draft.shortName || "Study Spark"}
              </span>
              <span className="text-[9px] text-neutral-400">PWA Installed App</span>
            </div>

            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                Launcher Icon Source (URL or file)
              </label>
              <input
                type="text"
                value={draft.pwaLogo || ""}
                onChange={(e) => patch({ pwaLogo: e.target.value })}
                placeholder="/app-launcher-icon.png"
                className={`${field} w-full text-xs font-mono`}
              />
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted transition">
                  <Upload className="size-3.5" />
                  <span>Upload Launcher Icon</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    disabled={busy}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadImageFile(f, "pwa");
                    }}
                  />
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => patch({ pwaLogo: "/app-launcher-icon.png" })}
                  className="rounded-xl text-xs font-semibold"
                >
                  Reset to Current Star Squircle
                </Button>
              </div>
            </div>
          </div>

          {/* Card B: Inside the App (Navbar & Sidebar Logo) */}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="size-4.5 text-primary" />
                <div>
                  <h3 className="font-display text-sm font-black text-foreground">
                    In-App Header & Nav Logo
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Shown inside the app in desktop top capsule and mobile header
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                In-App
              </span>
            </div>

            {/* In-App Live Preview */}
            <div className="rounded-2xl border border-border/80 bg-background/80 p-4 shadow-xs">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 font-bold text-center">
                💻 In-App Header Preview
              </p>
              <div className="mx-auto flex h-12 max-w-sm items-center justify-between rounded-full border border-border/80 bg-card px-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  {draft.inAppLogoMode === "official" ? (
                    <div className="flex size-7 items-center justify-center rounded-xl border border-border/70 bg-background p-0.5 shadow-inner shrink-0 overflow-hidden">
                      <img
                        src={draft.pwaLogo || "/app-launcher-icon.png"}
                        alt=""
                        className="size-full rounded-lg object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/app-launcher-icon.png";
                        }}
                      />
                    </div>
                  ) : draft.inAppLogoMode === "custom" && (cur.logoUrl || draft.logo) ? (
                    <img
                      src={cur.logoUrl || draft.logo || ""}
                      alt=""
                      className="size-7 rounded-xl object-contain shrink-0"
                    />
                  ) : draft.inAppLogoMode === "reticle" ? (
                    <div className="flex size-7 items-center justify-center rounded-xl border border-brand/40 bg-brand/10 text-brand shrink-0">
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 9A8 8 0 0 1 9 4.5" />
                        <path d="M15 4.5A8 8 0 0 1 19.5 9" />
                        <path d="M19.5 15A8 8 0 0 1 15 19.5" />
                        <path d="M9 19.5A8 8 0 0 1 4.5 15" />
                        <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
                      </svg>
                    </div>
                  ) : draft.inAppLogoMode === "orbital" ? (
                    <div className="flex size-7 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-primary shrink-0">
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
                        <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
                      </svg>
                    </div>
                  ) : draft.inAppLogoMode === "flame" ? (
                    <div className="flex size-7 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-500 shrink-0">
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2.5c1.5 2.5 4 4.5 4 8.5a6 6 0 0 1-12 0c0-2.5 1.5-5 3.5-6.5-.5 2 0 3.5 1.5 4.5.5-2 1.5-4 3-6.5z" />
                      </svg>
                    </div>
                  ) : draft.inAppLogoMode === "text" ? null : (
                    <div className="flex size-7 items-center justify-center rounded-full bg-brand/10 text-brand shrink-0">
                      <span className="text-xs leading-none font-black">⚡</span>
                    </div>
                  )}
                  <span className="font-display text-xs font-black tracking-tight text-foreground truncate">
                    {(draft.name || "STUDY SPARK").toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-bold">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">Nav Pills</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                In-App Logo Style (Select Preset or Upload)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-muted p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "official" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "official"
                      ? "bg-card text-brand shadow-xs ring-1 ring-brand/40"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🌟 Official Star
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "bolt" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "bolt"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  ⚡ Energy Bolt
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "reticle" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "reticle"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🎯 Laser Reticle
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "orbital" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "orbital"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🪐 Orbital Core
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "flame" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "flame"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🔥 Zen Flame
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "custom" })}
                  className={`rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "custom"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🖼️ Custom Graphic
                </button>
                <button
                  type="button"
                  onClick={() => patch({ inAppLogoMode: "text" })}
                  className={`col-span-2 sm:col-span-2 rounded-lg py-1.5 px-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                    draft.inAppLogoMode === "text"
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  ✍️ Brand Text Only
                </button>
              </div>

              {draft.inAppLogoMode === "custom" && (
                <div className="space-y-2 pt-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                    In-App Logo Source (Image URL or uploaded file)
                  </label>
                  <input
                    type="text"
                    value={draft.logo || ""}
                    onChange={(e) => patch({ logo: e.target.value, inAppLogoMode: "custom" })}
                    placeholder="https://... or upload image below"
                    className={`${field} w-full text-xs font-mono`}
                  />
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted transition">
                      <Upload className="size-3.5" />
                      <span>Upload In-App Logo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        disabled={busy}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void uploadImageFile(f, "inApp");
                        }}
                      />
                    </label>
                    {draft.logo && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => patch({ logo: null, inAppLogoMode: "bolt" })}
                        className="rounded-xl text-xs font-semibold"
                      >
                        Reset to ⚡ Symbol
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Section 2: App Names & Details ──────────────────────────── */}
      <div className={box}>
        <div className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="size-5 text-brand" />
            <h2 className="font-display text-lg font-bold">App Identity & Text</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Configure application names and branding labels across web and installed versions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Full Application Name
            </label>
            <input
              className={`${field} w-full mt-1 font-bold`}
              maxLength={30}
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Study Spark"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Displayed on in-app headers, emails, and page titles.
            </p>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Mobile Short Name
            </label>
            <input
              className={`${field} w-full mt-1 font-bold`}
              maxLength={20}
              value={draft.shortName || ""}
              onChange={(e) => patch({ shortName: e.target.value })}
              placeholder="Study Spark"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Shown below the launcher icon on student phone home screens (keep short).
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Tagline / Subtitle
            </label>
            <input
              className={`${field} w-full mt-1`}
              maxLength={70}
              value={draft.tagline}
              onChange={(e) => patch({ tagline: e.target.value })}
              placeholder="Make every hour count."
            />
          </div>
        </div>
      </div>

      {/* ─── Section 3: Colors & Styling ──────────────────────────────── */}
      <div className={box}>
        <div className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Palette className="size-5 text-brand" />
            <h2 className="font-display text-lg font-bold">Theme & Accent Colors</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Customize primary theme tones and button corner roundness.
          </p>
        </div>

        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={!!(draft.brand || draft.accent)}
              onChange={(e) =>
                patch({
                  brand: e.target.checked ? "#e8704a" : "",
                  accent: e.target.checked ? "#f2c94c" : "",
                })
              }
              className="rounded"
            />
            <span>Enable custom theme colors (override defaults)</span>
          </label>

          {!!(draft.brand || draft.accent) && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Primary Brand Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.brand || "#e8704a"}
                    onChange={(e) => patch({ brand: e.target.value })}
                    className="size-10 cursor-pointer rounded-xl border border-border"
                  />
                  <input
                    type="text"
                    value={draft.brand || "#e8704a"}
                    onChange={(e) => patch({ brand: e.target.value })}
                    className={`${field} w-28 font-mono text-xs`}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Highlight Accent Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.accent || "#f2c94c"}
                    onChange={(e) => patch({ accent: e.target.value })}
                    className="size-10 cursor-pointer rounded-xl border border-border"
                  />
                  <input
                    type="text"
                    value={draft.accent || "#f2c94c"}
                    onChange={(e) => patch({ accent: e.target.value })}
                    className={`${field} w-28 font-mono text-xs`}
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="flex items-center gap-2 text-sm font-bold cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={!!draft.radius}
                onChange={(e) => patch({ radius: e.target.checked ? 1 : 0 })}
                className="rounded"
              />
              <span>Custom UI Corner Roundness</span>
            </label>
            {!!draft.radius && (
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={draft.radius}
                  onChange={(e) => patch({ radius: Number(e.target.value) })}
                  className="w-full max-w-xs"
                />
                <span className="font-mono text-xs font-bold text-muted-foreground">
                  {draft.radius.toFixed(2)}rem
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-2 border-t border-border/50">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={save.isPending || busy}
            className="rounded-full px-5 text-xs font-bold"
          >
            <Check className="size-3.5 mr-1" /> Save All Branding Settings
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleReset}
            disabled={save.isPending || busy}
            className="rounded-full text-xs font-bold"
          >
            Reset to Original
          </Button>
        </div>
      </div>
    </div>
  );
}
