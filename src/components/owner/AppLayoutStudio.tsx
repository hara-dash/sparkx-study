import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Sparkles,
  Smartphone,
  Monitor,
  Check,
  RotateCcw,
  ExternalLink,
  Layers,
  Palette,
  Compass,
  LayoutGrid,
  Pencil,
  PanelTop,
  PanelLeft,
  ChevronDown,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import {
  useConfig,
  useConfigRaw,
  type CustomCard,
  type NavItem,
  DEFAULT_NAV,
} from "@/lib/app-config";
import {
  useLayout,
  BLOCKS,
  fullOrder,
  type Layout,
} from "@/lib/studio";
import { Link } from "@tanstack/react-router";
import { NavIconGlyph, NAV_ICON_OPTIONS } from "@/components/NavIcon";
import { useBranding, type InAppLogoMode } from "@/lib/branding";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";

type SpanType = "third" | "half" | "twothirds" | "full";

const SPAN_LABELS: Record<SpanType, string> = {
  third: "1/3 Width (2 cols)",
  half: "1/2 Width (3 cols)",
  twothirds: "2/3 Width (4 cols)",
  full: "Full Width (6 cols)",
};

const CARD_SIZES: Record<NonNullable<CustomCard["size"]>, string> = {
  compact: "Compact Banner",
  normal: "Standard Card",
  large: "Hero Spotlight",
  half: "Split 50%",
  full: "Full Width 100%",
};

const COLOR_THEMES: Record<NonNullable<CustomCard["color"]>, { label: string; bg: string; text: string }> = {
  brand: { label: "Brand Coral", bg: "bg-brand", text: "text-brand-foreground" },
  ink: { label: "Deep Ink", bg: "bg-ink", text: "text-cream" },
  accent: { label: "Accent Amber", bg: "bg-accent", text: "text-accent-foreground" },
  mint: { label: "Mint Green", bg: "bg-mint", text: "text-white" },
  card: { label: "Clean Card", bg: "bg-card", text: "text-ink" },
};

export function AppLayoutStudio() {
  const cfg = useConfig();
  const raw = useConfigRaw();
  const layout = useLayout();
  const qc = useQueryClient();

  const [activeSubTab, setActiveSubTab] = useState<"nav" | "cards" | "blocks" | "preview">("nav");

  // Nav layout modes (Desktop & Mobile)
  const [desktopNavMode, setDesktopNavMode] = useState<"topbar" | "sidebar" | "classic_topbar">(
    raw["nav_mode"] === "sidebar"
      ? "sidebar"
      : raw["nav_mode"] === "classic_topbar"
        ? "classic_topbar"
        : "topbar"
  );
  const [mobileNavMode, setMobileNavMode] = useState<"bottom_bar" | "slidebar_drawer" | "floating_pill">(
    raw["nav_mode_mobile"] === "bottom_bar"
      ? "bottom_bar"
      : raw["nav_mode_mobile"] === "slidebar_drawer"
        ? "slidebar_drawer"
        : "floating_pill"
  );

  // Nav state
  const brand = useBranding();
  const [navItems, setNavItems] = useState<NavItem[]>(cfg.nav);
  const [navDirty, setNavDirty] = useState(false);
  const [openIconPicker, setOpenIconPicker] = useState<string | null>(null);

  const handleSetInAppLogoMode = (mode: InAppLogoMode) => {
    saveConfig.mutate(
      {
        key: "brand",
        value: {
          name: brand.name,
          shortName: brand.shortName,
          tagline: brand.tagline,
          logo: brand.logo,
          pwaLogo: brand.pwaLogo,
          inAppLogoMode: mode,
          brand: brand.brand,
          accent: brand.accent,
          radius: brand.radius,
        },
      },
      {
        onSuccess: () => {
          toast.success(`In-App Logo updated to ${mode}!`);
        },
      }
    );
  };

  // Cards state
  const [cards, setCards] = useState<CustomCard[]>(cfg.cards);
  const [cardsDirty, setCardsDirty] = useState(false);
  const [cardFilter, setCardFilter] = useState<"all" | "focus" | "hub" | "materials">("all");

  // Page blocks state
  const [selectedPage, setSelectedPage] = useState<"focus" | "hub" | "materials" | "you">("focus");
  const [blockOrder, setBlockOrder] = useState<Record<string, string[]>>(layout.order);
  const [blockSpans, setBlockSpans] = useState<Record<string, SpanType>>(layout.span as Record<string, SpanType>);
  const [hiddenBlocks, setHiddenBlocks] = useState<string[]>(layout.hidden);
  const [blocksDirty, setBlocksDirty] = useState(false);

  // Device preview state
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");

  // Save mutation
  const saveConfig = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: unknown }) => {
      const { error } = await supabase.from("app_config").upsert(
        { key, value: value as Json, updated_at: new Date().toISOString() },
        { onConflict: "key" }
      );
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      toast.success(`Saved ${variables.key} layout successfully!`);
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save"),
  });

  // NAV HANDLERS
  const moveNav = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= navItems.length) return;
    const copy = [...navItems];
    const temp = copy[index];
    copy[index] = copy[target]!;
    copy[target] = temp!;
    setNavItems(copy);
    setNavDirty(true);
  };

  const toggleNavVisibility = (index: number) => {
    const copy = [...navItems];
    const item = copy[index];
    if (!item) return;
    copy[index] = { ...item, hidden: !item.hidden };
    setNavItems(copy);
    setNavDirty(true);
  };

  const updateNavLabel = (index: number, label: string) => {
    const copy = [...navItems];
    const item = copy[index];
    if (!item) return;
    copy[index] = { ...item, label };
    setNavItems(copy);
    setNavDirty(true);
  };

  const handleSaveNav = () => {
    saveConfig.mutate({ key: "nav", value: navItems }, {
      onSuccess: () => setNavDirty(false),
    });
  };

  const handleResetNav = () => {
    setNavItems([...DEFAULT_NAV]);
    setNavDirty(true);
  };

  // CARD HANDLERS
  const moveCard = (id: string, direction: -1 | 1) => {
    const index = cards.findIndex((c) => c.id === id);
    if (index === -1) return;
    const target = index + direction;
    if (target < 0 || target >= cards.length) return;
    const copy = [...cards];
    const temp = copy[index];
    copy[index] = copy[target]!;
    copy[target] = temp!;
    setCards(copy);
    setCardsDirty(true);
  };

  const patchCard = (id: string, patch: Partial<CustomCard>) => {
    setCards((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setCardsDirty(true);
  };

  const deleteCard = (id: string) => {
    setCards((list) => list.filter((c) => c.id !== id));
    setCardsDirty(true);
  };

  const addCard = (place: "focus" | "hub" | "materials" = "focus") => {
    const newCard: CustomCard = {
      id: crypto.randomUUID(),
      title: "New Action Button",
      body: "Optional subtitle or highlight text",
      place,
      buttonLabel: "Click Here",
      url: "/hub",
      on: true,
      size: "normal",
      color: "brand",
    };
    setCards((list) => [...list, newCard]);
    setCardsDirty(true);
  };

  const handleSaveCards = () => {
    saveConfig.mutate({ key: "cards", value: cards.filter((c) => c.title.trim()) }, {
      onSuccess: () => setCardsDirty(false),
    });
  };

  // BLOCK HANDLERS
  const currentPageBlocks = fullOrder(selectedPage, blockOrder[selectedPage]);

  const moveBlock = (blockId: string, direction: -1 | 1) => {
    const currentList = fullOrder(selectedPage, blockOrder[selectedPage]);
    const index = currentList.indexOf(blockId);
    if (index === -1) return;
    const target = index + direction;
    if (target < 0 || target >= currentList.length) return;
    const copy = [...currentList];
    const temp = copy[index];
    copy[index] = copy[target]!;
    copy[target] = temp!;
    setBlockOrder((prev) => ({ ...prev, [selectedPage]: copy }));
    setBlocksDirty(true);
  };

  const setBlockSpan = (blockId: string, span: SpanType) => {
    setBlockSpans((prev) => ({ ...prev, [blockId]: span }));
    setBlocksDirty(true);
  };

  const toggleBlockHidden = (blockId: string) => {
    setHiddenBlocks((prev) =>
      prev.includes(blockId) ? prev.filter((id) => id !== blockId) : [...prev, blockId]
    );
    setBlocksDirty(true);
  };

  const handleSaveBlocks = () => {
    const newLayout: Layout = {
      order: blockOrder,
      span: blockSpans,
      hidden: hiddenBlocks,
    };
    saveConfig.mutate({ key: "layout", value: newLayout }, {
      onSuccess: () => setBlocksDirty(false),
    });
  };

  const handleResetBlocks = () => {
    const defaultOrder = (BLOCKS[selectedPage] ?? []).map((b) => b.id);
    setBlockOrder((prev) => ({ ...prev, [selectedPage]: defaultOrder }));
    setBlockSpans((prev) => {
      const copy = { ...prev };
      defaultOrder.forEach((id) => { copy[id] = "full"; });
      return copy;
    });
    setHiddenBlocks((prev) => prev.filter((id) => !id.startsWith(selectedPage + ".")));
    setBlocksDirty(true);
  };

  return (
    <div className="space-y-6">
      {/* Studio Header Strip */}
      <div className="flex flex-col gap-3 rounded-3xl bg-ink p-6 text-cream shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand/20 px-3 py-1 font-mono text-xs font-black uppercase tracking-wider text-brand">
              Studio Builder
            </span>
            <span className="text-xs text-cream/60">Live Drag, Drop & Resizer</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
            Edit App & Layout Studio
          </h1>
          <p className="mt-1 text-xs text-cream/70 max-w-xl">
            Reorder navigation tabs, drag and resize custom action buttons, modify page grid sections, and customize the student experience.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/focus"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-xs font-bold text-cream backdrop-blur hover:bg-white/20 transition"
          >
            <Pencil className="size-3.5 text-accent" /> Live In-App Editor →
          </Link>
        </div>
      </div>

      {/* Navigation Layout Configuration (Desktop & Mobile) */}
      <div className={box}>
        <div className="border-b border-border/60 pb-4">
          <div className="flex items-center gap-2">
            <Compass className="size-5 text-brand" />
            <h2 className="font-display text-lg font-bold">App Navigation Layout</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Configure what control bars appear in Desktop View and Mobile View. Edit anytime.
          </p>
        </div>

        {/* Desktop View Navigation Mode */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-foreground">
            <Monitor className="size-4 text-primary" />
            <span>Desktop View Navigation</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Screen width &ge; 768px
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {/* 1. Floating Capsule Top Bar */}
            <button
              type="button"
              onClick={() => {
                setDesktopNavMode("topbar");
                saveConfig.mutate({ key: "nav_mode", value: "topbar" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                desktopNavMode === "topbar"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <PanelTop className={`size-4.5 ${desktopNavMode === "topbar" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Floating Capsule</span>
                </div>
                {desktopNavMode === "topbar" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Modern floating rounded island with scroll morphing into a compact menu button. (New)
              </p>
            </button>

            {/* 2. Classic Sidebar */}
            <button
              type="button"
              onClick={() => {
                setDesktopNavMode("sidebar");
                saveConfig.mutate({ key: "nav_mode", value: "sidebar" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                desktopNavMode === "sidebar"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <PanelLeft className={`size-4.5 ${desktopNavMode === "sidebar" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Classic Sidebar</span>
                </div>
                {desktopNavMode === "sidebar" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Left collapsible slidebar drawer with collapse/expand toggle. Classic layout.
              </p>
            </button>

            {/* 3. Full-Width Topbar */}
            <button
              type="button"
              onClick={() => {
                setDesktopNavMode("classic_topbar");
                saveConfig.mutate({ key: "nav_mode", value: "classic_topbar" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                desktopNavMode === "classic_topbar"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <PanelTop className={`size-4.5 ${desktopNavMode === "classic_topbar" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Fixed Top Header</span>
                </div>
                {desktopNavMode === "classic_topbar" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Edge-to-edge persistent top header without island floating or scroll tuck.
              </p>
            </button>
          </div>
        </div>

        {/* Mobile View Navigation Mode */}
        <div className="space-y-3 pt-3 border-t border-border/50">
          <div className="flex items-center gap-2 text-sm font-extrabold text-foreground">
            <Smartphone className="size-4 text-primary" />
            <span>Mobile View Navigation</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Phones &lt; 768px
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {/* 1. Downside Control Panel (Bottom Bar) */}
            <button
              type="button"
              onClick={() => {
                setMobileNavMode("bottom_bar");
                saveConfig.mutate({ key: "nav_mode_mobile", value: "bottom_bar" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                mobileNavMode === "bottom_bar"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <PanelTop className={`size-4.5 rotate-180 ${mobileNavMode === "bottom_bar" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Downside Bar (Dock)</span>
                </div>
                {mobileNavMode === "bottom_bar" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Bottom navigation dock with tabs + top compact status bar. Easiest 1-thumb reach.
              </p>
            </button>

            {/* 2. Classic Slidebar Drawer */}
            <button
              type="button"
              onClick={() => {
                setMobileNavMode("slidebar_drawer");
                saveConfig.mutate({ key: "nav_mode_mobile", value: "slidebar_drawer" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                mobileNavMode === "slidebar_drawer"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <PanelLeft className={`size-4.5 ${mobileNavMode === "slidebar_drawer" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Slidebar Drawer</span>
                </div>
                {mobileNavMode === "slidebar_drawer" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Header hamburger ☰ button opens left slidebar. Frees 100% of vertical screen space.
              </p>
            </button>

            {/* 3. Floating Morphing Island */}
            <button
              type="button"
              onClick={() => {
                setMobileNavMode("floating_pill");
                saveConfig.mutate({ key: "nav_mode_mobile", value: "floating_pill" });
              }}
              className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                mobileNavMode === "floating_pill"
                  ? "border-brand bg-brand/5 shadow-sm"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className={`size-4.5 ${mobileNavMode === "floating_pill" ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="font-display text-xs font-bold sm:text-sm">Floating Morphing Panel</span>
                </div>
                {mobileNavMode === "floating_pill" && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-brand-foreground">Active (New)</span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Ultra-cool top floating control panel that auto-collapses into a sleek side menu button upon scrolling down. 100% immersive view.
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Subtabs Selector */}
      <div className="flex overflow-x-auto rounded-2xl bg-muted/60 p-1.5 gap-1 text-xs font-bold">
        <button
          onClick={() => setActiveSubTab("nav")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 transition ${
            activeSubTab === "nav" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Compass className="size-4 text-brand" /> Navigation Tabs ({navItems.length})
          {navDirty && <span className="size-2 rounded-full bg-brand animate-pulse" />}
        </button>
        <button
          onClick={() => setActiveSubTab("cards")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 transition ${
            activeSubTab === "cards" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <LayoutGrid className="size-4 text-accent" /> Action Buttons & Cards ({cards.length})
          {cardsDirty && <span className="size-2 rounded-full bg-accent animate-pulse" />}
        </button>
        <button
          onClick={() => setActiveSubTab("blocks")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 transition ${
            activeSubTab === "blocks" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="size-4 text-mint" /> Page Sections & Grid Resizer
          {blocksDirty && <span className="size-2 rounded-full bg-mint animate-pulse" />}
        </button>
        <button
          onClick={() => setActiveSubTab("preview")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 transition ${
            activeSubTab === "preview" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Smartphone className="size-4 text-purple-400" /> Interactive Device Preview
        </button>
      </div>

      {/* ============================================================== */}
      {/* 1. NAVIGATION TABS STUDIO                                     */}
      {/* ============================================================== */}
      {activeSubTab === "nav" && (
        <section className={box}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Navigation Tabs & Header Logo Studio</h2>
              <p className="text-xs text-muted-foreground">
                Customize tab icons, order, labels, visibility, and your in-app header emblem anytime.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetNav}
                className="rounded-xl text-xs"
              >
                <RotateCcw className="mr-1.5 size-3.5" /> Reset to Default
              </Button>
              <Button
                size="sm"
                disabled={saveConfig.isPending || !navDirty}
                onClick={handleSaveNav}
                className="rounded-xl bg-brand font-bold text-xs text-white"
              >
                <Check className="mr-1.5 size-3.5" /> Save Navigation
              </Button>
            </div>
          </div>

          {/* In-App Header & Nav Brand Logo Preset Selector */}
          <div className="rounded-2xl border border-brand/30 bg-gradient-to-r from-brand/5 via-card to-card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-brand/15 text-brand flex items-center justify-center shrink-0">
                  <Sparkles className="size-4.5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-black text-foreground">
                    In-App Header & Nav Brand Logo
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Select your emblem shown in desktop topbar, floating menu button, and mobile header
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-brand/15 text-brand px-2.5 py-0.5 text-[11px] font-bold self-start sm:self-auto border border-brand/30">
                Active: {brand.inAppLogoMode === "official" ? "🌟 Official Star" : brand.inAppLogoMode}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 pt-1">
              {[
                { id: "official" as const, label: "🌟 Official Star", icon: "/app-launcher-icon.png", isImg: true },
                { id: "bolt" as const, label: "⚡ Energy Bolt", glyph: "⚡" },
                { id: "reticle" as const, label: "🎯 Laser Reticle", glyph: "reticle" },
                { id: "orbital" as const, label: "🪐 Orbital Core", glyph: "orbital" },
                { id: "flame" as const, label: "🔥 Zen Flame", glyph: "flame" },
                { id: "custom" as const, label: "🖼️ Custom", glyph: "custom" },
                { id: "text" as const, label: "✍️ Text Only", glyph: "text" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSetInAppLogoMode(preset.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition ${
                    brand.inAppLogoMode === preset.id
                      ? "border-brand bg-brand/15 ring-2 ring-brand/40 text-brand font-black shadow-xs"
                      : "border-border/60 bg-background hover:border-brand/40 text-muted-foreground hover:text-foreground font-bold"
                  }`}
                >
                  {preset.isImg ? (
                    <img src={preset.icon} alt="" className="size-5 rounded-lg object-contain shadow-xs" />
                  ) : preset.id === "bolt" ? (
                    <span className="text-base leading-none">⚡</span>
                  ) : preset.id === "reticle" ? (
                    <span className="size-4 text-brand"><NavIconGlyph name="focus_reticle" /></span>
                  ) : preset.id === "orbital" ? (
                    <span className="size-4 text-primary"><NavIconGlyph name="circles_orbital" /></span>
                  ) : preset.id === "flame" ? (
                    <span className="size-4 text-amber-500"><NavIconGlyph name="focus_flame" /></span>
                  ) : preset.id === "custom" ? (
                    <span className="text-sm">🖼️</span>
                  ) : (
                    <span className="text-xs font-mono font-bold">Aa</span>
                  )}
                  <span className="text-[11px] leading-tight truncate w-full">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Tabs Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-ink/60">
                Active Tabs Sequence & Icon Styles:
              </p>
              <p className="text-[11px] text-muted-foreground">
                Click any tab's icon button to pick from alternative designs
              </p>
            </div>
            <div className="grid gap-2.5">
              {navItems.map((item, index) => {
                const isLocked = item.to === "/focus" || item.to === "/you";
                const baseKey = item.to.replace("/", "");
                const availableIcons = NAV_ICON_OPTIONS[baseKey] || Object.values(NAV_ICON_OPTIONS).flat();
                const isPickerOpen = openIconPicker === item.to;

                return (
                  <div key={item.to} className="space-y-2">
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", String(index));
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const fromIdx = Number(e.dataTransfer.getData("text/plain"));
                        if (!isNaN(fromIdx) && fromIdx !== index) {
                          const copy = [...navItems];
                          const [moved] = copy.splice(fromIdx, 1);
                          if (moved) {
                            copy.splice(index, 0, moved);
                            setNavItems(copy);
                            setNavDirty(true);
                          }
                        }
                      }}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-2xl border p-3.5 transition ${
                        item.hidden
                          ? "border-dashed border-border bg-muted/40 opacity-55"
                          : "border-border/80 bg-background shadow-sm hover:border-brand/40"
                      }`}
                    >
                      {/* Drag Handle */}
                      <div className="cursor-grab text-muted-foreground/60 hover:text-ink">
                        <GripVertical className="size-5" />
                      </div>

                      {/* Position Badge */}
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-ink/5 font-mono text-xs font-bold text-ink">
                        #{index + 1}
                      </span>

                      {/* Icon Style Selector Button */}
                      {item.to !== "/you" ? (
                        <button
                          type="button"
                          onClick={() => setOpenIconPicker(isPickerOpen ? null : item.to)}
                          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition shadow-xs ${
                            isPickerOpen
                              ? "border-brand bg-brand/10 text-brand ring-1 ring-brand"
                              : "border-border/80 bg-card hover:border-brand/50 text-foreground"
                          }`}
                          title="Click to choose a different icon style"
                        >
                          <div className="size-4 text-brand shrink-0">
                            <NavIconGlyph name={item.icon || baseKey} />
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground max-w-[80px] truncate">
                            {item.icon || baseKey}
                          </span>
                          <ChevronDown className={`size-3 text-muted-foreground transition-transform ${isPickerOpen ? "rotate-180" : ""}`} />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-card/60 px-2.5 py-1.5 text-xs font-bold text-muted-foreground">
                          <div className="size-4 text-brand shrink-0">
                            <NavIconGlyph name="you" />
                          </div>
                          <span className="font-mono text-[11px]">avatar</span>
                        </div>
                      )}

                      {/* Tab Route & Label */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-muted-foreground">
                            {item.to}
                          </span>
                          {isLocked && (
                            <span className="rounded bg-ink/5 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                              Required
                            </span>
                          )}
                        </div>
                        <input
                          value={item.label}
                          maxLength={14}
                          onChange={(e) => updateNavLabel(index, e.target.value)}
                          placeholder="Tab Label"
                          className="mt-1 w-full max-w-xs rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold outline-none focus:border-brand"
                        />
                      </div>

                      {/* Move & Visibility controls */}
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={index === 0}
                          onClick={() => moveNav(index, -1)}
                          className="size-8 rounded-lg"
                          title="Move Up/Left"
                        >
                          <ArrowUp className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={index === navItems.length - 1}
                          onClick={() => moveNav(index, 1)}
                          className="size-8 rounded-lg"
                          title="Move Down/Right"
                        >
                          <ArrowDown className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={isLocked}
                          onClick={() => toggleNavVisibility(index)}
                          className={`size-8 rounded-lg ${item.hidden ? "text-muted-foreground" : "text-brand"}`}
                          title={item.hidden ? "Show Tab" : "Hide Tab"}
                        >
                          {item.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </Button>
                      </div>
                    </div>

                    {/* Expandable Icon Selection Tray for this Tab */}
                    {isPickerOpen && (
                      <div className="rounded-2xl border-2 border-brand/40 bg-card p-4 space-y-3 shadow-md">
                        <div className="flex items-center justify-between border-b border-border/60 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-brand">
                              Choose Icon Style for {item.label} ({item.to})
                            </span>
                            <span className="rounded-full bg-brand/10 text-brand px-2 py-0.5 text-[10px] font-bold">
                              {availableIcons.length} Options
                            </span>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setOpenIconPicker(null)}
                            className="size-7 p-0 rounded-lg"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                          {availableIcons.map((opt) => {
                            const isSelected = item.icon === opt.id || (!item.icon && opt.id === baseKey);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  const copy = [...navItems];
                                  copy[index] = { ...item, icon: opt.id };
                                  setNavItems(copy);
                                  setNavDirty(true);
                                  setOpenIconPicker(null);
                                  toast.success(`Icon for "${item.label}" updated to "${opt.label}"! Click "Save Navigation" to publish.`);
                                }}
                                className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                                  isSelected
                                    ? "border-brand bg-brand/10 ring-2 ring-brand/40 shadow-xs"
                                    : "border-border/70 bg-background hover:border-brand/40 hover:bg-muted/30"
                                }`}
                              >
                                <div className={`size-7 rounded-lg p-1 shrink-0 mt-0.5 flex items-center justify-center ${
                                  isSelected ? "bg-brand text-white" : "bg-muted text-foreground"
                                }`}>
                                  <NavIconGlyph name={opt.id} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-xs text-foreground truncate">{opt.label}</span>
                                    {isSelected && (
                                      <span className="rounded bg-brand px-1 py-0.2 text-[9px] font-black text-white shrink-0">
                                        Equipped
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-muted-foreground leading-tight line-clamp-2 mt-0.5">
                                    {opt.description}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Mobile Navbar Simulator */}
          <div className="rounded-2xl bg-ink/5 p-4 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink/60">
              Live Bottom Navigation Bar Preview:
            </span>
            <div className="flex items-center justify-around rounded-2xl bg-card p-3 shadow-sm border border-border/80">
              {navItems
                .filter((item) => !item.hidden)
                .map((item, idx) => (
                  <div key={item.to} className="flex flex-col items-center gap-1">
                    <div className={`size-7 flex items-center justify-center rounded-xl p-1 transition-all ${
                      idx === 0 ? "bg-brand text-white shadow-xs scale-105" : "text-muted-foreground hover:text-foreground"
                    }`}>
                      <NavIconGlyph name={item.icon || (item.to.replace("/", "") || "focus")} />
                    </div>
                    <span className={`text-[11px] font-extrabold ${idx === 0 ? "text-brand" : "text-foreground/70"}`}>
                      {item.label}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 2. ACTION BUTTONS & CUSTOM CARDS STUDIO                       */}
      {/* ============================================================== */}
      {activeSubTab === "cards" && (
        <section className={box}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Action Buttons & Custom Cards</h2>
              <p className="text-xs text-muted-foreground">
                Drag to rearrange, choose element sizes (compact, half, full, hero), pick color themes, and configure button targets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addCard("focus")}
                className="rounded-xl text-xs font-bold"
              >
                <Plus className="mr-1.5 size-3.5" /> + Add Button / Card
              </Button>
              <Button
                size="sm"
                disabled={saveConfig.isPending || !cardsDirty}
                onClick={handleSaveCards}
                className="rounded-xl bg-brand font-bold text-xs text-white"
              >
                <Check className="mr-1.5 size-3.5" /> Save Cards ({cards.length})
              </Button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex gap-2">
            {(["all", "focus", "hub", "materials"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setCardFilter(p)}
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition ${
                  cardFilter === p ? "bg-ink text-cream" : "bg-muted text-muted-foreground hover:text-ink"
                }`}
              >
                {p === "all" ? "All Pages" : `${p} page`}
              </button>
            ))}
          </div>

          {/* Cards List with Drag Handle and Resizing */}
          <div className="space-y-4">
            {cards
              .filter((c) => cardFilter === "all" || c.place === cardFilter)
              .map((c, index) => {
                const color = c.color || "brand";
                const size = c.size || "normal";
                return (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", c.id);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = e.dataTransfer.getData("text/plain");
                      if (sourceId && sourceId !== c.id) {
                        const fromIdx = cards.findIndex((x) => x.id === sourceId);
                        const toIdx = cards.findIndex((x) => x.id === c.id);
                        if (fromIdx !== -1 && toIdx !== -1) {
                          const copy = [...cards];
                          const [moved] = copy.splice(fromIdx, 1);
                          if (moved) {
                            copy.splice(toIdx, 0, moved);
                            setCards(copy);
                            setCardsDirty(true);
                          }
                        }
                      }
                    }}
                    className={`rounded-3xl border p-4 transition space-y-3 ${
                      !c.on
                        ? "border-dashed border-border bg-muted/30 opacity-60"
                        : "border-border/80 bg-background shadow-sm hover:border-brand/40"
                    }`}
                  >
                    {/* Header Row: Placement, Drag Handle, Move & Delete */}
                    <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="cursor-grab text-muted-foreground/60 hover:text-ink" title="Drag to reorder">
                          <GripVertical className="size-4" />
                        </div>
                        <span className="font-mono text-xs font-bold text-muted-foreground">
                          #{index + 1}
                        </span>
                        <select
                          value={c.place}
                          onChange={(e) => patchCard(c.id, { place: e.target.value as "focus" | "hub" | "materials" })}
                          className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold capitalize"
                        >
                          <option value="focus">Focus Page</option>
                          <option value="hub">Exam Hub</option>
                          <option value="materials">Materials Page</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={index === 0}
                          onClick={() => moveCard(c.id, -1)}
                          className="size-7 rounded-lg"
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={index === cards.length - 1}
                          onClick={() => moveCard(c.id, 1)}
                          className="size-7 rounded-lg"
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => patchCard(c.id, { on: !c.on })}
                          className={`size-7 rounded-lg ${c.on ? "text-brand" : "text-muted-foreground"}`}
                        >
                          {c.on ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteCard(c.id)}
                          className="size-7 rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Inputs Row */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Card Title</label>
                        <input
                          value={c.title}
                          maxLength={60}
                          onChange={(e) => patchCard(c.id, { title: e.target.value })}
                          placeholder="e.g. Formula Sheet Vault"
                          className={`${field} w-full mt-1 font-bold`}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Button Label & Action</label>
                        <div className="mt-1 flex gap-2">
                          <input
                            value={c.buttonLabel}
                            maxLength={24}
                            onChange={(e) => patchCard(c.id, { buttonLabel: e.target.value })}
                            placeholder="e.g. Open Notes"
                            className={`${field} flex-1 font-bold`}
                          />
                          <input
                            value={c.url}
                            onChange={(e) => patchCard(c.id, { url: e.target.value })}
                            placeholder="/materials or https://..."
                            className={`${field} flex-1`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Subtitle / Body */}
                    <div>
                      <label className="text-[11px] font-bold text-muted-foreground">Subtitle / Text (Optional)</label>
                      <input
                        value={c.body}
                        maxLength={250}
                        onChange={(e) => patchCard(c.id, { body: e.target.value })}
                        placeholder="Brief summary or motivational note for students"
                        className={`${field} w-full mt-1 text-xs`}
                      />
                    </div>

                    {/* Element Sizing & Color Palette Selectors */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/40 p-3">
                      {/* Size Selector */}
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-muted-foreground">Element Size:</span>
                        {(["compact", "half", "normal", "large"] as const).map((sz) => (
                          <button
                            key={sz}
                            onClick={() => patchCard(c.id, { size: sz })}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                              size === sz
                                ? "bg-ink text-cream shadow-sm"
                                : "bg-card text-muted-foreground hover:text-ink"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      {/* Color Theme Selector */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-muted-foreground mr-1">Theme:</span>
                        {(Object.keys(COLOR_THEMES) as NonNullable<CustomCard["color"]>[]).map((thm) => (
                          <button
                            key={thm}
                            onClick={() => patchCard(c.id, { color: thm })}
                            title={COLOR_THEMES[thm].label}
                            className={`size-6 rounded-full transition ${COLOR_THEMES[thm].bg} ${
                              color === thm ? "ring-2 ring-ink ring-offset-2 scale-110" : "opacity-80 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

            {cards.length === 0 && (
              <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center space-y-2">
                <p className="font-display font-bold">No custom buttons or cards yet</p>
                <p className="text-xs text-muted-foreground">
                  Tap “+ Add Button / Card” above to create custom study links, notes cards, or banners.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 3. PAGE SECTIONS & GRID RESIZER STUDIO                        */}
      {/* ============================================================== */}
      {activeSubTab === "blocks" && (
        <section className={box}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Page Sections & Grid Matrix</h2>
              <p className="text-xs text-muted-foreground">
                Reorder page elements and customize their width across the 6-column grid layout.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetBlocks}
                className="rounded-xl text-xs"
              >
                <RotateCcw className="mr-1.5 size-3.5" /> Reset {selectedPage}
              </Button>
              <Button
                size="sm"
                disabled={saveConfig.isPending || !blocksDirty}
                onClick={handleSaveBlocks}
                className="rounded-xl bg-brand font-bold text-xs text-white"
              >
                <Check className="mr-1.5 size-3.5" /> Save {selectedPage} Layout
              </Button>
            </div>
          </div>

          {/* Page Picker */}
          <div className="flex gap-2">
            {(["focus", "hub", "materials", "you"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setSelectedPage(p)}
                className={`rounded-2xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  selectedPage === p ? "bg-ink text-cream shadow-sm" : "bg-card text-muted-foreground hover:text-ink ring-1 ring-border"
                }`}
              >
                {p === "focus" ? "Focus Page" : p === "hub" ? "Exam Hub" : p === "materials" ? "Materials" : "Profile (You)"}
              </button>
            ))}
          </div>

          {/* Block Grid Editor */}
          <div className="space-y-3">
            {currentPageBlocks.map((blockId, index) => {
              const label = BLOCKS[selectedPage]?.find((b) => b.id === blockId)?.label ?? blockId;
              const span: SpanType = blockSpans[blockId] || "full";
              const isHidden = hiddenBlocks.includes(blockId);

              return (
                <div
                  key={blockId}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", blockId);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const sourceId = e.dataTransfer.getData("text/plain");
                    if (sourceId && sourceId !== blockId) {
                      const copy = [...currentPageBlocks];
                      const fromIdx = copy.indexOf(sourceId);
                      const toIdx = copy.indexOf(blockId);
                      if (fromIdx !== -1 && toIdx !== -1) {
                        const [moved] = copy.splice(fromIdx, 1);
                        if (moved) {
                          copy.splice(toIdx, 0, moved);
                          setBlockOrder((prev) => ({ ...prev, [selectedPage]: copy }));
                          setBlocksDirty(true);
                        }
                      }
                    }
                  }}
                  className={`rounded-2xl border p-4 transition space-y-2 ${
                    isHidden
                      ? "border-dashed border-border bg-muted/40 opacity-55"
                      : "border-border/80 bg-background shadow-sm hover:border-brand/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="cursor-grab text-muted-foreground/60 hover:text-ink" title="Drag to reorder">
                        <GripVertical className="size-4" />
                      </div>
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        #{index + 1}
                      </span>
                      <span className="font-display text-sm font-bold">{label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">({blockId})</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === 0}
                        onClick={() => moveBlock(blockId, -1)}
                        className="size-7 rounded-lg"
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === currentPageBlocks.length - 1}
                        onClick={() => moveBlock(blockId, 1)}
                        className="size-7 rounded-lg"
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => toggleBlockHidden(blockId)}
                        className={`size-7 rounded-lg ${isHidden ? "text-muted-foreground" : "text-brand"}`}
                      >
                        {isHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      </Button>
                    </div>
                  </div>

                  {/* Width Grid Selector */}
                  <div className="flex items-center gap-2 pt-1 border-t border-border/40">
                    <span className="text-[11px] font-bold text-muted-foreground">Section Width:</span>
                    {(["third", "half", "twothirds", "full"] as const).map((sp) => (
                      <button
                        key={sp}
                        onClick={() => setBlockSpan(blockId, sp)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          span === sp
                            ? "bg-ink text-cream shadow-sm"
                            : "bg-muted text-muted-foreground hover:text-ink"
                        }`}
                      >
                        {sp === "third" ? "1/3 (Col 2)" : sp === "half" ? "1/2 (Col 3)" : sp === "twothirds" ? "2/3 (Col 4)" : "Full (Col 6)"}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* 4. INTERACTIVE DEVICE PREVIEW                                  */}
      {/* ============================================================== */}
      {activeSubTab === "preview" && (
        <section className={box}>
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold">Interactive Device Simulation</h2>
              <p className="text-xs text-muted-foreground">
                See your active layout, navigation tabs, and cards rendered in real-time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={previewDevice === "mobile" ? "default" : "outline"}
                onClick={() => setPreviewDevice("mobile")}
                className="rounded-xl text-xs"
              >
                <Smartphone className="mr-1.5 size-3.5" /> Mobile Phone
              </Button>
              <Button
                size="sm"
                variant={previewDevice === "desktop" ? "default" : "outline"}
                onClick={() => setPreviewDevice("desktop")}
                className="rounded-xl text-xs"
              >
                <Monitor className="mr-1.5 size-3.5" /> Desktop / Tablet
              </Button>
            </div>
          </div>

          <div className="flex justify-center py-4 bg-muted/20 rounded-3xl p-6">
            <div
              className={`rounded-[36px] bg-cream p-4 shadow-xl ring-8 ring-ink/10 transition-all ${
                previewDevice === "mobile" ? "w-[360px] min-h-[580px]" : "w-full max-w-2xl min-h-[480px]"
              }`}
            >
              {/* Phone Header / Island */}
              <div className="flex items-center justify-between border-b border-ink/10 pb-3 px-2">
                <span className="font-display font-black text-sm text-ink">Study Spark</span>
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                  Live Preview
                </span>
              </div>

              {/* Sample Content & Cards */}
              <div className="py-4 space-y-3">
                <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand">Focus Room</span>
                  <p className="font-display font-bold text-sm">Target JEE 2026 Focus Session</p>
                  <p className="text-xs text-muted-foreground">25:00 active timer · Streak protected</p>
                </div>

                {/* Custom Cards Rendered */}
                {cards
                  .filter((c) => c.on && (c.place === "focus" || c.place === "hub"))
                  .slice(0, 3)
                  .map((c) => {
                    const thm = COLOR_THEMES[c.color || "brand"];
                    return (
                      <div
                        key={c.id}
                        className={`rounded-2xl p-4 shadow-sm ${thm.bg} ${thm.text} space-y-1`}
                      >
                        <p className="font-display text-sm font-bold">{c.title}</p>
                        {c.body && <p className="text-[11px] opacity-80">{c.body}</p>}
                        {c.buttonLabel && (
                          <div className="pt-2">
                            <span className="inline-block rounded-xl bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur">
                              {c.buttonLabel} →
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Simulated Bottom Nav */}
              <div className="mt-8 flex items-center justify-around rounded-2xl bg-white/90 p-3 shadow-md ring-1 ring-border/50">
                {navItems
                  .filter((item) => !item.hidden)
                  .map((item, idx) => (
                    <div key={item.to} className="flex flex-col items-center gap-0.5">
                      <span className={`size-2 rounded-full ${idx === 0 ? "bg-brand" : "bg-ink/30"}`} />
                      <span className={`text-[10px] font-bold ${idx === 0 ? "text-brand" : "text-ink/70"}`}>
                        {item.label}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
