import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  NAV_DESKTOP_KEY,
  NAV_MOBILE_KEY,
  STREAK_UI_KEY,
  UI_PREFS_EVENT,
} from "@/lib/ui-preferences";

export const FLAGS = {
  sparkAi: "Spark AI chat",
  circles: "Circles",
  community: "Community feed",
  materials: "Materials",
  mockTests: "Mock tests",
  ambientSound: "Background sound",
  forest: "Focus forest",
  quiz: "AI quiz",
  sessionSummary: "Post-session summary",
  yptFocusRoom: "Circle Study Hall (Desks & Avatars)",
  studiconAvatar: "Spark Avatar System",
  sparkOrbs: "Spark Orbs & Store Bazaar",
  ghostRival: "Ghost Study Rival (Pro)",
  referrals: "Refer & Earn (Beta)",
} as const;
export type FlagKey = keyof typeof FLAGS;

export const TEXT_KEYS = [
  { key: "focus.title", label: "Focus page heading", fallback: "Time to focus." },
  { key: "focus.customize", label: "Focus 'Customize' button", fallback: "Customize" },
  { key: "hub.title", label: "Exam Hub heading", fallback: "Exam Hub" },
  {
    key: "hub.sub",
    label: "Exam Hub subtitle",
    fallback: "Rate every chapter, spot weak ones, shape your own syllabus.",
  },
] as const;

export type NavItem = { to: string; label: string; icon: string; hidden?: boolean };
export const DEFAULT_NAV: NavItem[] = [
  { to: "/focus", label: "Focus", icon: "focus" },
  { to: "/circles", label: "Circles", icon: "circles" },
  { to: "/hub", label: "Exam Hub", icon: "hub" },
  { to: "/feed", label: "FEED", icon: "feed" },
  { to: "/you", label: "You", icon: "you" },
];
const LOCKED = new Set(["/focus", "/you"]);

export type CustomCard = {
  id: string;
  title: string;
  body: string;
  place: "focus" | "hub" | "materials";
  buttonLabel: string;
  url: string;
  on: boolean;
  size?: "compact" | "normal" | "large" | "half" | "full";
  color?: "brand" | "ink" | "accent" | "mint" | "card";
  order?: number;
};

export type DonationsConfig = {
  enabled: boolean;
  title: string;
  message: string;
  primaryMethod: "upi" | "link" | "qr" | "both";
  upiId: string;
  upiName: string;
  qrUrl: string;
  paymentLink: string;
  suggestedAmounts: number[];
  supportEmail: string;
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export const configNumber = (
  v: unknown,
  d: number,
  min: number,
  max: number,
) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, Math.round(v)))
    : d;

export function mergeNav(saved: unknown): NavItem[] {
  const byTo = new Map(DEFAULT_NAV.map((n) => [n.to, n]));
  const out: NavItem[] = [];
  for (const value of Array.isArray(saved) ? saved : []) {
    const s = obj(value);
    const base = typeof s["to"] === "string" ? byTo.get(s["to"]) : undefined;
    if (!base) continue;
    byTo.delete(base.to);
    out.push({
      ...base,
      label: String(s["label"] ?? base.label).slice(0, 14) || base.label,
      icon: typeof s["icon"] === "string" && s["icon"].trim() ? s["icon"].trim() : base.icon,
      hidden: Boolean(s["hidden"]) && !LOCKED.has(base.to),
    });
  }
  return [...out, ...byTo.values()];
}

export function useConfig() {
  const q = useQuery({
    queryKey: ["app-config"],
    staleTime: 30_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("app_config").select("key,value");
      if (error) throw error;
      return Object.fromEntries(
        (data ?? []).map((r) => [r.key, r.value]),
      ) as Record<string, unknown>;
    },
  });

  const raw = q.data ?? {};
  const f = obj(raw["flags"]);
  const t = obj(raw["timer"]);
  const b = obj(raw["banner"]);
  const m = obj(raw["maintenance"]);
  const d = obj(raw["donations_config"]);

  const flags = Object.fromEntries(
    Object.keys(FLAGS).map((k) => [
      k,
      typeof f[k] === "boolean" ? f[k] : true,
    ]),
  ) as Record<FlagKey, boolean>;

  const text = Object.fromEntries(
    Object.entries(obj(raw["text"])).filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

  const cards: CustomCard[] = (
    Array.isArray(raw["cards"]) ? raw["cards"] : []
  )
    .flatMap((v) => {
      const c = obj(v);
      if (typeof c["id"] !== "string" || typeof c["title"] !== "string") return [];
      return [
        {
          id: c["id"],
          title: c["title"],
          body: typeof c["body"] === "string" ? c["body"] : "",
          place: c["place"] === "hub" ? ("hub" as const) : ("focus" as const),
          buttonLabel:
            typeof c["buttonLabel"] === "string" ? c["buttonLabel"] : "",
          url:
            typeof c["url"] === "string" && /^https:\/\//.test(c["url"])
              ? c["url"]
              : "",
          on: c["on"] !== false,
        },
      ];
    })
    .slice(0, 10);

  // Freemium detection: ON by default unless explicitly disabled
  const freemiumRaw = raw["freemium_enabled"];
  const freemiumExplicitlyDisabled =
    freemiumRaw === false ||
    freemiumRaw === "false" ||
    (typeof freemiumRaw === "object" &&
      freemiumRaw !== null &&
      (freemiumRaw as Record<string, unknown>)["enabled"] === false);
  const freemiumEnabled = !freemiumExplicitlyDisabled;

  // Donations configuration
  const donations: DonationsConfig = {
    enabled: d["enabled"] !== false,
    title:
      typeof d["title"] === "string" && d["title"]
        ? d["title"]
        : "Support Study Spark",
    message:
      typeof d["message"] === "string" && d["message"]
        ? d["message"]
        : "Study Spark is free and community-driven. If the app helps your preparation, consider supporting us to cover servers, mock tests, and questions.",
    primaryMethod: [
      "upi",
      "link",
      "qr",
      "both",
    ].includes(d["primaryMethod"] as string)
      ? (d["primaryMethod"] as DonationsConfig["primaryMethod"])
      : "upi",
    upiId: typeof d["upiId"] === "string" ? d["upiId"] : "studyspark@upi",
    upiName: typeof d["upiName"] === "string" ? d["upiName"] : "Study Spark",
    qrUrl: typeof d["qrUrl"] === "string" ? d["qrUrl"] : "",
    paymentLink: typeof d["paymentLink"] === "string" ? d["paymentLink"] : "",
    suggestedAmounts: Array.isArray(d["suggestedAmounts"])
      ? (d["suggestedAmounts"] as number[])
      : [49, 99, 199, 499],
    supportEmail:
      typeof d["supportEmail"] === "string" && d["supportEmail"]
        ? d["supportEmail"]
        : "studysparkx@yahoo.com",
  };

  return {
    ready: q.isSuccess || q.isError,
    flags,
    text,
    cards,
    nav: mergeNav(raw["nav"]),
    timer: {
      focus: configNumber(t["focus"], 25, 1, 180),
      brk: configNumber(t["brk"], 5, 1, 60),
      rounds: configNumber(t["rounds"], 4, 1, 12),
    },
    aiDailyLimit: configNumber(raw["ai_limit"], 30, 1, 500),
    banner: {
      on: b["on"] === true,
      text: String(b["text"] ?? "").slice(0, 200),
      tone: b["tone"] === "warn" ? ("warn" as const) : ("info" as const),
    },
    maintenance: {
      on: m["on"] === true,
      message: String(m["message"] ?? "We'll be back shortly.").slice(0, 200),
    },
    freemiumEnabled,
    donations,
    landingVersion: (raw["landing_version"] === "classic" ? "classic" : "beta") as "classic" | "beta",
    streakUiVersion: (raw["streak_ui_version"] === "classic" ? "classic" : "modern") as "modern" | "classic",
  };
}

export function useConfigRaw() {
  return (
    useQuery({
      queryKey: ["app-config"],
      staleTime: 30_000,
      refetchInterval: 30_000,
      queryFn: async () => {
        const { data, error } = await supabase.from("app_config").select("key,value");
        if (error) throw error;
        return Object.fromEntries(
          (data ?? []).map((r) => [r.key, r.value]),
        ) as Record<string, unknown>;
      },
    }).data ?? {}
  );
}

export function useConfigKey<T>(key: string, fallback: T): T {
  const v = useConfigRaw()[key];
  return (v !== undefined && v !== null ? v : fallback) as T;
}

export const useFlag = (k: FlagKey) => useConfig().flags[k];

export type DesktopNavMode = "topbar" | "sidebar" | "classic_topbar" | "bottom_bar";
export type MobileNavMode = "bottom_bar" | "slidebar_drawer" | "floating_pill";

function useUiPrefsTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    window.addEventListener(UI_PREFS_EVENT, onChange);
    return () => window.removeEventListener(UI_PREFS_EVENT, onChange);
  }, []);
}

export function useDesktopNavMode(): DesktopNavMode {
  useUiPrefsTick();
  const raw = useConfigRaw();
  if (typeof window !== "undefined") {
    try {
      const local = window.localStorage.getItem(NAV_DESKTOP_KEY);
      if (local === "sidebar" || local === "classic_topbar" || local === "bottom_bar" || local === "topbar") {
        return local;
      }
    } catch {}
  }
  const v = raw["nav_mode"];
  if (v === "sidebar") return "sidebar";
  if (v === "classic_topbar") return "classic_topbar";
  if (v === "bottom_bar") return "bottom_bar";
  return "topbar";
}

export function useMobileNavMode(): MobileNavMode {
  useUiPrefsTick();
  const raw = useConfigRaw();
  if (typeof window !== "undefined") {
    try {
      const local = window.localStorage.getItem(NAV_MOBILE_KEY);
      if (local === "slidebar_drawer" || local === "bottom_bar" || local === "floating_pill") {
        return local;
      }
    } catch {}
  }
  const v = raw["nav_mode_mobile"];
  if (v === "slidebar_drawer") return "slidebar_drawer";
  if (v === "bottom_bar") return "bottom_bar";
  return "floating_pill";
}

export function useNavMode(): "sidebar" | "topbar" {
  const d = useDesktopNavMode();
  return d === "sidebar" ? "sidebar" : "topbar";
}

export type StreakUiVersion = "modern" | "classic";

export function useStreakUiVersion(): StreakUiVersion {
  useUiPrefsTick();
  const raw = useConfigRaw();
  if (typeof window !== "undefined") {
    try {
      const local = window.localStorage.getItem(STREAK_UI_KEY);
      if (local === "classic" || local === "modern") return local;
    } catch {}
  }
  return raw["streak_ui_version"] === "classic" ? "classic" : "modern";
}
export function useText(key: string, fallback: string) {
  return useConfig().text[key]?.trim() || fallback;
}
export function useFreemium() {
  return useConfig().freemiumEnabled;
}
export function useDonations() {
  return useConfig().donations;
}
export function useLandingVersion(): "classic" | "beta" {
  if (typeof window !== "undefined") {
    try {
      const local = window.localStorage.getItem("studyspark_landing_version");
      if (local === "classic" || local === "beta") return local;
    } catch {}
  }
  return useConfig().landingVersion ?? "beta";
}

export type CirclesUiVersion = "v2" | "classic";

export function useCirclesUiVersion(): CirclesUiVersion {
  const raw = useConfigRaw();
  if (typeof window !== "undefined") {
    try {
      const local = localStorage.getItem("sparkx_circles_ui_version");
      if (local === "v2" || local === "classic") return local;
    } catch {}
  }
  if (raw["circles_ui_version"] === "v2") {
    return "v2";
  }
  return "classic";
}

export function useNav() {
  const { nav, flags } = useConfig();
  const pages = useQuery({
    queryKey: ["nav-pages"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_pages")
        .select("slug,title")
        .eq("published", true)
        .eq("in_nav", true)
        .order("sort_order")
        .limit(4);
      if (error) throw error;
      return data;
    },
  });
  const base = nav.filter(
    (t) =>
      !t.hidden &&
      !(t.to === "/circles" && !flags.circles) &&
      !(t.to === "/materials" && !flags.materials),
  );
  const extra: NavItem[] = (pages.data ?? []).map((p) => ({
    to: `/p/${p.slug}`,
    label: p.title.slice(0, 14),
    icon: "materials",
  }));
  const i = base.findIndex((t) => t.to === "/you");
  return i === -1 ? [...base, ...extra] : [...base.slice(0, i), ...extra, ...base.slice(i)];
}
