import type { ReactNode } from "react";
import { useUser, initials } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMediaUrl } from "@/lib/media";

export type NavIconProps = {
  name: string;
  active: boolean;
  size?: "sm" | "md" | undefined;
};

export interface NavIconOption {
  id: string;
  tab: "focus" | "circles" | "hub" | "feed" | "materials";
  label: string;
  description: string;
}

export const NAV_ICON_OPTIONS: Record<string, NavIconOption[]> = {
  focus: [
    {
      id: "focus",
      tab: "focus",
      label: "Classic Chrono",
      description: "Precision stopwatch with spark hand",
    },
    {
      id: "focus_reticle",
      tab: "focus",
      label: "Laser Reticle & Flow Spark",
      description: "4 quadrant aperture ticks with luminous diamond spark core",
    },
    {
      id: "focus_pulse",
      tab: "focus",
      label: "Pulse Core Aperture",
      description: "Concentric focus ring with breathing center node",
    },
    {
      id: "focus_flame",
      tab: "focus",
      label: "Zen Flow Flame",
      description: "Aerodynamic dual-curve flow flame",
    },
    {
      id: "focus_hourglass",
      tab: "focus",
      label: "Minimalist Sandglass",
      description: "Geometric hourglass countdown",
    },
  ],
  circles: [
    {
      id: "circles",
      tab: "circles",
      label: "Classic Venn Bubbles",
      description: "Tri-bubble connection cluster",
    },
    {
      id: "circles_orbital",
      tab: "circles",
      label: "Orbital Squad Rings",
      description: "Twin interlocking elliptical orbits with planet nodes",
    },
    {
      id: "circles_squad",
      tab: "circles",
      label: "Study Squad Huddle",
      description: "Three minimalist student silhouettes around central ember",
    },
    {
      id: "circles_constellation",
      tab: "circles",
      label: "Tri-Star Constellation",
      description: "Interconnected triangulation network nodes",
    },
  ],
  hub: [
    {
      id: "hub",
      tab: "hub",
      label: "Classic Mortarboard",
      description: "Academic graduation cap with target dot",
    },
    {
      id: "hub_shield",
      tab: "hub",
      label: "Tactical Mastery Shield",
      description: "Aerodynamic heraldic crest with center chevron",
    },
    {
      id: "hub_target",
      tab: "hub",
      label: "Precision Bullseye",
      description: "Target radar reticle with 4 crosshairs",
    },
    {
      id: "hub_prism",
      tab: "hub",
      label: "Apex Star Prism",
      description: "Faceted pyramid crystal marking exam mastery",
    },
  ],
  feed: [
    {
      id: "feed",
      tab: "feed",
      label: "Broadcast Waves",
      description: "Dynamic stream waves with beacon dot",
    },
    {
      id: "feed_spark",
      tab: "feed",
      label: "Signal Burst",
      description: "High-voltage antenna broadcast spark",
    },
    {
      id: "feed_chat",
      tab: "feed",
      label: "Live Pulse Channel",
      description: "Dynamic chat pulse wave",
    },
  ],
  materials: [
    {
      id: "materials",
      tab: "materials",
      label: "Classic Open Book",
      description: "Open syllabus book with bookmark ribbon",
    },
    {
      id: "materials_deck",
      tab: "materials",
      label: "Formula Card Deck",
      description: "Stacked crystal cards with illuminated edges",
    },
    {
      id: "materials_scroll",
      tab: "materials",
      label: "Mastery Codex Scroll",
      description: "Enclosed formula scroll / syllabus parchment",
    },
  ],
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function NavIconGlyph({ name, className = "size-full" }: { name: string; className?: string }) {
  switch (name) {
    /* ─── Focus Icons ─────────────────────────────────────── */
    case "focus":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="13.5" r="7" />
          <path d="M12 13.5V9.8" />
          <path d="M9.5 3h5" />
          <path d="M12 3v3" />
          <circle cx="12" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "focus_reticle":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M4.5 9A8 8 0 0 1 9 4.5" />
          <path d="M15 4.5A8 8 0 0 1 19.5 9" />
          <path d="M19.5 15A8 8 0 0 1 15 19.5" />
          <path d="M9 19.5A8 8 0 0 1 4.5 15" />
          <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case "focus_pulse":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2" />
        </svg>
      );
    case "focus_flame":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M12 2.5c1.5 2.5 4 4.5 4 8.5a6 6 0 0 1-12 0c0-2.5 1.5-5 3.5-6.5-.5 2 0 3.5 1.5 4.5.5-2 1.5-4 3-6.5z" />
          <path d="M12 14c-.8 0-1.5-.7-1.5-1.5 0-.8.7-1.5 1.5-2.2.8.7 1.5 1.4 1.5 2.2 0 .8-.7 1.5-1.5 1.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "focus_hourglass":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M6 3h12M6 21h12" />
          <path d="M7 3v3.5l3.5 3.5L7 13.5V21" />
          <path d="M17 3v3.5l-3.5 3.5 3.5 3.5V21" />
          <circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );

    /* ─── Circles Icons ───────────────────────────────────── */
    case "circles":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="8" cy="9" r="4" />
          <circle cx="16" cy="9" r="4" />
          <circle cx="12" cy="15.5" r="4" />
        </svg>
      );
    case "circles_orbital":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <ellipse cx="12" cy="12" rx="9.5" ry="4.5" transform="rotate(-30 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="4.5" transform="rotate(30 12 12)" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="4.5" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="19.5" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );
    case "circles_squad":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="6" r="2.2" />
          <circle cx="6.5" cy="15.5" r="2.2" />
          <circle cx="17.5" cy="15.5" r="2.2" />
          <path d="M9 10.5a4 4 0 0 1 6 0" />
          <path d="M4 20a4 4 0 0 1 5-2.5" />
          <path d="M15 17.5a4 4 0 0 1 5 2.5" />
          <circle cx="12" cy="13.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "circles_constellation":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="4.5" r="2" fill="currentColor" />
          <circle cx="5" cy="17.5" r="2" fill="currentColor" />
          <circle cx="19" cy="17.5" r="2" fill="currentColor" />
          <path d="M12 4.5L5 17.5h14L12 4.5z" />
          <circle cx="12" cy="13" r="1.5" stroke="currentColor" fill="none" />
        </svg>
      );

    /* ─── Exam Hub Icons ──────────────────────────────────── */
    case "hub":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M2.5 9 12 4.5 21.5 9 12 13.5Z" />
          <path d="M6.5 11v4.5c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4V11" />
          <path d="M21.5 9v5.5" />
          <circle cx="21.5" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "hub_shield":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M12 3.5L4 7v6.5c0 5 3.5 7.5 8 8.5 4.5-1 8-3.5 8-8.5V7L12 3.5z" />
          <path d="M8.5 11.5L11 14l4.5-4.5" />
        </svg>
      );
    case "hub_target":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      );
    case "hub_prism":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M12 3l8 7-8 11-8-11 8-7z" />
          <path d="M12 3v18" />
          <path d="M4 10h16" />
        </svg>
      );

    /* ─── Feed Icons ──────────────────────────────────────── */
    case "feed":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M4 11a9 9 0 0 1 9 9" />
          <path d="M4 4a16 16 0 0 1 16 16" />
          <circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "feed_spark":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M13 2L4.5 13.5h6L9.5 22 20 10.5h-6.5L14.5 2z" />
        </svg>
      );
    case "feed_chat":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8.5z" />
          <path d="M8 12h.01M12 12h.01M16 12h.01" />
        </svg>
      );

    /* ─── Materials Icons ─────────────────────────────────── */
    case "materials":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M12 6.5C10.6 5 8.4 4.5 4 4.5v13c4.4 0 6.6.6 8 2 1.4-1.4 3.6-2 8-2v-13c-4.4 0-6.6.5-8 2Z" />
          <path d="M12 6.5v13" />
          <path d="M16.5 4.5v4l1.5-1.2 1.5 1.2v-4" />
        </svg>
      );
    case "materials_deck":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <rect x="6" y="7" width="13" height="14" rx="2.5" />
          <path d="M4.5 17.5V5.5A2.5 2.5 0 0 1 7 3h10" />
          <path d="M10 11h5M10 14.5h3" />
          <circle cx="16" cy="14.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "materials_scroll":
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <path d="M19 4H8.5A3.5 3.5 0 0 0 5 7.5v10A2.5 2.5 0 0 0 7.5 20H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z" />
          <path d="M5 8.5A2.5 2.5 0 0 1 7.5 6H19" />
          <path d="M9 11h7M9 15h5" />
        </svg>
      );

    /* ─── You Icon ────────────────────────────────────────── */
    case "you":
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} {...stroke}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="10" r="2.6" />
          <path d="M6.8 17.5c1.2-2.4 3-3.5 5.2-3.5s4 1.1 5.2 3.5" />
        </svg>
      );
  }
}

function getBaseCategory(name: string): "focus" | "circles" | "hub" | "materials" | "feed" | "you" {
  if (name.startsWith("focus")) return "focus";
  if (name.startsWith("circle")) return "circles";
  if (name.startsWith("hub")) return "hub";
  if (name.startsWith("feed")) return "feed";
  if (name.startsWith("material")) return "materials";
  if (name.startsWith("you")) return "you";
  return "focus";
}

const tiles: Record<string, string> = {
  focus: "bg-brand/15 text-brand",
  circles: "bg-mint/25 text-ink",
  hub: "bg-primary/15 text-primary",
  materials: "bg-accent/25 text-ink",
  feed: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
  you: "bg-ink/10 text-ink",
};

const activeTiles: Record<string, string> = {
  focus: "bg-brand text-brand-foreground shadow-lg shadow-brand/30",
  circles: "bg-mint text-ink shadow-lg shadow-mint/40",
  hub: "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
  materials: "bg-accent text-ink shadow-lg shadow-accent/40",
  feed: "bg-purple-600 text-white shadow-lg shadow-purple-500/30",
  you: "bg-ink text-cream shadow-lg shadow-ink/30",
};

function YouNavIcon({ active }: { active: boolean }) {
  const { user } = useUser();
  const profile = useQuery({
    queryKey: ["nav-user-profile", user?.id],
    enabled: !!user?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("avatar_url, display_name, color")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  const photo = useMediaUrl(profile.data?.avatar_url);
  const resolved = profile.data?.avatar_url && /^(https?:|data:)/.test(profile.data.avatar_url)
    ? profile.data.avatar_url
    : photo.data;

  if (resolved) {
    return (
      <img
        src={resolved}
        alt="Profile"
        className={`size-full rounded-full object-cover transition-all duration-200 ${
          active ? "ring-2 ring-brand scale-105 shadow-md shadow-brand/30" : "ring-1 ring-border/70 opacity-90"
        }`}
      />
    );
  }

  const label = initials(profile.data?.display_name || user?.email);
  return (
    <div
      className={`size-full rounded-full grid place-items-center font-display font-black text-[11px] transition-all duration-200 ${
        active
          ? "bg-brand text-cream ring-2 ring-brand shadow-md shadow-brand/30 scale-105"
          : "bg-ink/10 text-ink ring-1 ring-border/50"
      }`}
    >
      {label || "ME"}
    </div>
  );
}

export function NavIcon({ name, active, size = "md" }: NavIconProps): ReactNode {
  const dims = size === "sm" ? "size-8 p-1.5" : "size-9 p-2";
  if (name === "you") {
    return (
      <span
        aria-hidden
        className={`grid shrink-0 place-items-center rounded-full transition-all duration-200 group-hover:scale-110 group-active:scale-95 ${dims} p-0.5`}
      >
        <YouNavIcon active={active} />
      </span>
    );
  }

  const category = getBaseCategory(name);
  const tileClass = active ? (activeTiles[category] || activeTiles.focus) : (tiles[category] || tiles.focus);

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl transition-all duration-200 group-hover:-rotate-6 group-hover:scale-110 group-active:scale-90 ${dims} ${tileClass}`}
    >
      <NavIconGlyph name={name} />
    </span>
  );
}
