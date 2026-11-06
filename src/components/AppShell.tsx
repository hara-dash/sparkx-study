import { useEffect, useState, type ReactNode, type ComponentProps } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { PanelLeftClose, PanelLeftOpen, Pencil } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { Brand } from "@/components/Brand";
import { useIsAdmin, useUser } from "@/lib/auth";
import { useMyStreak, useMyStats } from "@/lib/stats";
import { NavIcon } from "@/components/NavIcon";
import { NotificationBell } from "@/components/Notifications";
import { Button } from "@/components/ui/button";
import { SparkAIFloating } from "@/components/SparkAI";
import { AvatarMigration, useMediaUrl } from "@/lib/media";
import { Onboarding } from "@/components/Onboarding";
import { LegalFooter } from "@/components/LegalFooter";

import { useConfig, useNav, useFlag } from "@/lib/app-config";
import { useStudio } from "@/lib/studio";
function Banner() {
 const {banner}=useConfig(); const [gone,setGone]=useState(true);
 useEffect(()=>{setGone(localStorage.getItem('study-spark-banner')===banner.text);},[banner.text]);
 if(!banner.on||!banner.text||gone)return null;
 return <div role="status" className={`flex items-start justify-between gap-3 px-4 py-2 text-sm font-bold ${banner.tone==='warn'?'bg-accent text-accent-foreground':'bg-brand text-brand-foreground'}`}><span>{banner.text}</span><Button variant="ghost" size="icon" aria-label="Dismiss" onClick={()=>{localStorage.setItem('study-spark-banner',banner.text);setGone(true);}}>✕</Button></div>;
}

export function ThemeToggle() {
  const { dark, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid size-9 place-items-center rounded-full bg-card text-base transition active:scale-90"
    >
      {dark ? "☀" : "☾"}
    </button>
  );
}

function StreakChip() {
  const { user } = useUser();
  const streak = useMyStreak(user?.id);
  const myStats = useMyStats(user?.id);
  const saverReady = myStats.data?.saverReady;
  const isAtRisk = myStats.data?.status === "at_risk";

  return (
    <Link
      to="/you"
      aria-label={`${streak.data ?? 0} day streak`}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold tabular-nums transition active:scale-95 ${
        isAtRisk
          ? "bg-accent/40 text-ink ring-1 ring-accent"
          : "bg-card text-ink"
      }`}
    >
      <span>{streak.data ?? 0}</span>
      <span>🔥</span>
      {saverReady && (
        <span
          title="Streak Shield Active — 1 Missed Day Protected"
          className="text-xs text-brand"
        >
          🛡️
        </span>
      )}
    </Link>
  );
}

function OwnerEditPill() {
  const admin = useIsAdmin();
  const studio = useStudio();
  if (!admin) return null;
  return (
    <button
      type="button"
      onClick={() => studio.setEditing(!studio.editing)}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition shadow-sm ${
        studio.editing
          ? "bg-brand text-white ring-2 ring-brand/40 animate-pulse"
          : "bg-ink/5 text-ink/75 hover:bg-ink/10"
      }`}
      title={studio.editing ? "Exit Edit Mode" : "Click to edit page layout and elements"}
    >
      <Pencil className="size-3 text-accent" />
      {studio.editing ? "Done" : "Edit App"}
    </button>
  );
}

function Sidebar({ action }: { action?: ReactNode }) {
  const tabs = useNav();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("study-spark-sidebar") === "collapsed");
  }, []);

  function toggleSidebar() {
    setCollapsed((current) => {
      const next = !current;
      localStorage.setItem("study-spark-sidebar", next ? "collapsed" : "open");
      return next;
    });
  }

  return (
    <aside className={`sticky top-0 z-40 hidden h-dvh shrink-0 flex-col gap-6 border-r border-ink/5 py-6 transition-[width] md:flex ${collapsed ? "w-20 px-3" : "w-60 px-5 lg:w-64"}`}>
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed && <Link to="/focus" className="flex items-center gap-2.5 px-2"><Brand /></Link>}
        <Button type="button" size="icon" variant="ghost" onClick={toggleSidebar} aria-label={collapsed ? "Open navigation" : "Hide navigation"} title={collapsed ? "Open navigation" : "Hide navigation"}>
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <nav className="flex flex-col gap-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to as NonNullable<LinkProps["to"]>}
            aria-label={tab.label}
            title={collapsed ? tab.label : undefined}
            className={`group flex items-center rounded-2xl py-2.5 text-sm font-extrabold text-ink/55 transition hover:bg-card active:scale-[0.98] ${collapsed ? "justify-center px-2" : "gap-3 px-3"}`}
            activeProps={{
              className:
                `group flex items-center rounded-2xl bg-card py-2.5 text-sm font-extrabold text-brand ${collapsed ? "justify-center px-2" : "gap-3 px-3"}`,
            }}
          >
            {({ isActive }) => (
              <>
                <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} />
                {!collapsed && tab.label}
              </>
            )}
          </Link>
        ))}
      </nav>
      <div className={`mt-auto flex flex-col gap-3 ${collapsed ? "items-center" : ""}`}>
        {action && !collapsed && <div className="flex flex-wrap gap-2">{action}</div>}
        <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}>
          {!collapsed && <StreakChip />}
          {!collapsed && <OwnerEditPill />}
          <NotificationBell />
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}

export function AppShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  const tabs = useNav();
  const { maintenance } = useConfig();
  const isAdmin = useIsAdmin();
  const sparkAi = useFlag("sparkAi");
  if (maintenance.on && !isAdmin) return <div className="grid min-h-dvh place-items-center bg-cream p-6 text-center text-ink"><div><Brand /><p className="mt-4 font-display text-xl">{maintenance.message}</p></div></div>;
  return (
    <div className="min-h-dvh bg-cream text-ink md:flex">
      <Banner />
      <Onboarding />
      <AvatarMigration />
      <Sidebar action={action} />
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col md:max-w-6xl md:px-6 lg:px-10">
        <header className="pt-safe flex items-center justify-between gap-2 px-4 pb-3 md:hidden">
          <Link to="/focus" className="flex items-center gap-2.5">
            <Brand />
          </Link>
          <div className="flex items-center gap-2">
            {action}
            <OwnerEditPill />
            <StreakChip />
            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 space-y-4 px-4 pb-4 md:space-y-6 md:px-0 md:py-8">{children}</main>
        {sparkAi && <SparkAIFloating />}

        <nav className="pb-safe sticky bottom-0 z-30 flex items-center justify-around border-t border-ink/5 bg-cream/95 px-2 pt-3 backdrop-blur md:hidden">
          {tabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to as NonNullable<LinkProps["to"]>}
              className="group flex min-w-16 flex-col items-center gap-1 py-1 text-ink/40"
              activeProps={{
                className: "group flex min-w-16 flex-col items-center gap-1 py-1 text-brand",
              }}
            >
              {({ isActive }) => (
                <>
                  <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} size="sm" />
                  <span className="text-[10px] font-extrabold">{tab.label}</span>
                </>
              )}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

const palette: Record<string, string> = {
  brand: "bg-brand text-brand-foreground",
  accent: "bg-accent text-ink",
  mint: "bg-mint text-ink",
  ink: "bg-ink text-cream",
};

export function Bubble({
  label,
  color = "brand",
  size = "md",
  src,
}: {
  label: string;
  color?: string | undefined;
  size?: "sm" | "md" | "lg" | undefined;
  src?: string | null | undefined;
}) {
  const photo = useMediaUrl(src);
  const dims =
    size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-20 text-2xl" : "size-9 text-sm";
  const resolved = src && /^(https?:|data:)/.test(src) ? src : photo.data;
  if (resolved) {
    return <img src={resolved} alt={label} className={`${dims} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full font-display font-bold ${
        palette[color] ?? palette["brand"]
      } ${dims}`}
    >
      {label}
    </div>
  );
}
