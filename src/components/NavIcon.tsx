import type { ReactNode } from "react";
import { useUser, initials } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMediaUrl } from "@/lib/media";


type NavIconProps = {
  name: "focus" | "circles" | "hub" | "materials" | "you" | "feed";
  active: boolean;
  size?: "sm" | "md" | undefined;
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Glyph({ name }: { name: NavIconProps["name"] }) {
  switch (name) {
    case "focus":
      // timer with a spark hand
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <circle cx="12" cy="13.5" r="7" />
          <path d="M12 13.5V9.8" />
          <path d="M9.5 3h5" />
          <path d="M12 3v3" />
          <circle cx="12" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "circles":
      // three linked bubbles
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <circle cx="8" cy="9" r="4" />
          <circle cx="16" cy="9" r="4" />
          <circle cx="12" cy="15.5" r="4" />
        </svg>
      );
    case "hub":
      // graduation cap with a target dot
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <path d="M2.5 9 12 4.5 21.5 9 12 13.5Z" />
          <path d="M6.5 11v4.5c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4V11" />
          <path d="M21.5 9v5.5" />
          <circle cx="21.5" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "materials":
      // open book with a bookmark
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <path d="M12 6.5C10.6 5 8.4 4.5 4 4.5v13c4.4 0 6.6.6 8 2 1.4-1.4 3.6-2 8-2v-13c-4.4 0-6.6.5-8 2Z" />
          <path d="M12 6.5v13" />
          <path d="M16.5 4.5v4l1.5-1.2 1.5 1.2v-4" />
        </svg>
      );
    case "feed":
      // dynamic stream / feed wave icon
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <path d="M4 11a9 9 0 0 1 9 9" />
          <path d="M4 4a16 16 0 0 1 16 16" />
          <circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "you":
      // smiling person in a ring
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...stroke}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="10" r="2.6" />
          <path d="M6.8 17.5c1.2-2.4 3-3.5 5.2-3.5s4 1.1 5.2 3.5" />
        </svg>
      );
  }
}

const tiles: Record<NavIconProps["name"], string> = {
  focus: "bg-brand/15 text-brand",
  circles: "bg-mint/25 text-ink",
  hub: "bg-primary/15 text-primary",
  materials: "bg-accent/25 text-ink",
  feed: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
  you: "bg-ink/10 text-ink",
};

const activeTiles: Record<NavIconProps["name"], string> = {
  focus: "bg-brand text-brand-foreground shadow-lg shadow-brand/30",
  circles: "bg-mint text-ink shadow-lg shadow-mint/40",
  hub: "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
  materials: "bg-accent text-ink shadow-lg shadow-accent/40",
  feed: "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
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

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl transition-all duration-200 group-hover:-rotate-6 group-hover:scale-110 group-active:scale-90 ${dims} ${
        active ? activeTiles[name] : tiles[name]
      }`}
    >
      <Glyph name={name} />
    </span>
  );
}
