import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { playMentionChime, type MentionData } from "@/lib/mentions";
import { Component, useEffect, useState, type ReactNode, type ComponentProps, type ErrorInfo } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { PanelLeftClose, PanelLeftOpen, Pencil, X, Menu, LifeBuoy, RotateCcw } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { Brand, StudySparkIcon, BrandText } from "@/components/Brand";
import { useBranding } from "@/lib/branding";
import { useIsAdmin, useUser, initials } from "@/lib/auth";
import { useUnreadDmCount } from "@/lib/dm";
import { useMyStreak, useMyStats } from "@/lib/stats";
import { NavIcon } from "@/components/NavIcon";
import { NotificationBell } from "@/components/Notifications";
import { Button } from "@/components/ui/button";
import { SparkAIFloating } from "@/components/SparkAI";
import { SparkLogo } from "@/components/SparkLogo";
import { AvatarMigration, useMediaUrl } from "@/lib/media";
import { Onboarding } from "@/components/Onboarding";
import { AppWalkthrough } from "@/components/AppWalkthrough";
import { PushOptInPrompt } from "@/components/PushOptInPrompt";
import { QuickSupportDrawer, openQuickSupport } from "@/components/QuickSupportDrawer";
import { useIsPremium } from "@/components/PremiumGate";
import { LegalFooter } from "@/components/LegalFooter";

import { useConfig, useNav, useFlag, useDesktopNavMode, useMobileNavMode } from "@/lib/app-config";
import { hydrateAppAccentOnBoot } from "@/lib/ui-preferences";
import { useStudio } from "@/lib/studio";
import { GlobalLiveStudyTracker } from "@/lib/live-study-presence";
import { OfflineBanner } from "@/components/OfflineBanner";
import { IncognitoAvatarIcon, DefaultUserAvatarIcon } from "@/components/avatar/IncognitoAvatarIcon";
import { isIncognitoLabel } from "@/lib/privacy-identities";
function ProPassPill({ onClick, compact = false }: { onClick?: () => void; compact?: boolean }) {
  const isPremium = !!useIsPremium().data;
  if (isPremium) {
    return (
      <Link
        to="/premium"
        onClick={onClick}
        data-tour="pro-pill"
        className={`${compact ? "inline-flex" : "hidden xl:inline-flex"} items-center gap-1 rounded-full border border-emerald-500/35 bg-gradient-to-r from-amber-500/15 to-emerald-500/15 px-2.5 py-1 text-xs font-black text-amber-600 shadow-xs transition-all hover:brightness-105 active:scale-95 dark:text-amber-300 shrink-0`}
        title="Pro VIP Active"
      >
        <span>👑</span>
        <span>Pro VIP</span>
      </Link>
    );
  }
  return (
    <Link
      to="/premium"
      onClick={onClick}
      data-tour="pro-pill"
      className={`${compact ? "inline-flex" : "hidden xl:inline-flex"} items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-black text-amber-600 transition-all hover:bg-amber-500/20 active:scale-95 dark:text-amber-400 shrink-0`}
      title="Unlock Pro Pass"
    >
      <span>👑</span>
      <span>Pro Pass</span>
    </Link>
  );
}

class ShellErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  override state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ShellErrorBoundary]", error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-md rounded-3xl border border-border/80 bg-card p-6 text-center shadow-lg space-y-4">
          <img
            src="/assets/mascot/mimo_chai.jpg"
            alt="Mimo Recovery"
            className="mx-auto size-20 rounded-2xl object-cover border border-brand/30 shadow-sm"
          />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-black text-foreground">
              Oops! Mimo caught a quick hiccup
            </h2>
            <p className="text-xs text-muted-foreground">
              This view ran into an unexpected snag. Reload it cleanly or let us know in 2 taps.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="rounded-xl bg-brand text-white text-xs font-bold gap-1.5"
            >
              <RotateCcw className="size-3.5" /> Reload View
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openQuickSupport()}
              className="rounded-xl text-xs font-bold gap-1.5"
            >
              <LifeBuoy className="size-3.5" /> 2-Tap Report
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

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
      className="grid size-8 sm:size-9 place-items-center rounded-full bg-card text-sm sm:text-base transition active:scale-90 shrink-0"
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
  const isSavedYesterday = myStats.data?.status === "saved_yesterday";

  return (
    <Link
      to="/you"
      data-tour="streak-chip"
      aria-label={`${streak.data ?? 0} day streak`}
      title={
        isSavedYesterday
          ? "Frost Shield Active: Streak saved yesterday! Study today to rekindle Red Flame 🔥"
          : `${streak.data ?? 0} day streak`
      }
      className={`flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-extrabold tabular-nums transition active:scale-95 shrink-0 ${
        isSavedYesterday
          ? "bg-sky-500/15 text-sky-400 border border-sky-400/40 shadow-xs"
          : isAtRisk
          ? "bg-accent/40 text-ink ring-1 ring-accent"
          : "bg-card text-ink"
      }`}
    >
      <span>{streak.data ?? 0}</span>
      <span>{isSavedYesterday ? "🔷" : "🔥"}</span>
      {saverReady && (
        <span
          title="Streak Shield Active — 1 Missed Day Protected"
          className={isSavedYesterday ? "text-xs text-sky-400" : "text-xs text-brand"}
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

function TopNavUserAvatar() {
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
  const oauthAvatar =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined);
  const resolved =
    (profile.data?.avatar_url && /^(https?:|data:)/.test(profile.data.avatar_url)
      ? profile.data.avatar_url
      : photo.data) || oauthAvatar;

  const label = initials(profile.data?.display_name || user?.email);

  return (
    <Link
      to="/you"
      title="Your Profile & Settings"
      className="group relative flex size-8 sm:size-9 items-center justify-center rounded-full border border-border/80 bg-card p-0.5 shadow-xs transition hover:scale-105 active:scale-95 shrink-0"
      activeProps={{
        className:
          "group relative flex size-8 sm:size-9 items-center justify-center rounded-full border-2 border-brand bg-card p-0.5 shadow-sm ring-2 ring-brand/30 transition scale-105 active:scale-95 shrink-0",
      }}
    >
      {resolved ? (
        <img
          src={resolved}
          alt="Profile"
          className="size-full rounded-full object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center rounded-full bg-brand/15 text-[11px] font-black text-brand">
          {label || "ME"}
        </div>
      )}
      <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card bg-emerald-500 shadow-xs" />
    </Link>
  );
}

export function InAppBrandLogo({
  size = "md",
  showName = true,
  compact = false,
}: {
  size?: "sm" | "md" | "lg";
  showName?: boolean;
  compact?: boolean;
}) {
  const b = useBranding();
  const mode = b.inAppLogoMode;
  const logoSrc = mode === "official"
    ? (b.pwaLogo || "/brand/study-spark-icon.png")
    : (b.logoUrl || b.logo || "/brand/study-spark-icon.png");

  const numSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 min-w-0">
      <Link to="/focus" className="group flex items-center gap-2 min-w-0">
        {mode === "official" ? (
          <StudySparkIcon size={numSize} />
        ) : mode === "custom" && logoSrc ? (
          <div
            className="flex items-center justify-center rounded-[24%] bg-transparent transition group-hover:scale-105 shrink-0 overflow-hidden"
            style={{ width: numSize, height: numSize }}
          >
            <img
              src={logoSrc}
              alt={b.name}
              className="size-full rounded-[24%] object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/brand/study-spark-icon.png?v=20261119";
              }}
            />
          </div>
        ) : mode === "reticle" ? (
          <div
            className="flex items-center justify-center rounded-2xl border border-brand/40 bg-brand/10 text-brand shadow-inner transition group-hover:scale-105 shrink-0"
            style={{ width: numSize, height: numSize }}
          >
            <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 9A8 8 0 0 1 9 4.5" />
              <path d="M15 4.5A8 8 0 0 1 19.5 9" />
              <path d="M19.5 15A8 8 0 0 1 15 19.5" />
              <path d="M9 19.5A8 8 0 0 1 4.5 15" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
            </svg>
          </div>
        ) : mode === "orbital" ? (
          <div
            className="flex items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 text-primary shadow-inner transition group-hover:scale-105 shrink-0"
            style={{ width: numSize, height: numSize }}
          >
            <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
              <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
            </svg>
          </div>
        ) : mode === "flame" ? (
          <div
            className="flex items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-500 shadow-inner transition group-hover:scale-105 shrink-0"
            style={{ width: numSize, height: numSize }}
          >
            <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.5c1.5 2.5 4 4.5 4 8.5a6 6 0 0 1-12 0c0-2.5 1.5-5 3.5-6.5-.5 2 0 3.5 1.5 4.5.5-2 1.5-4 3-6.5z" />
            </svg>
          </div>
        ) : (
          <StudySparkIcon size={numSize} />
        )}

        {showName && (
          <BrandText
            name={b.name}
            size={size === "sm" ? "xs" : size === "lg" ? "lg" : "sm"}
          />
        )}
      </Link>
    </div>
  );
}

function TopNavBar({
  action,
  isClassicTopbar = false,
}: {
  action?: ReactNode;
  isClassicTopbar?: boolean;
}) {
  const b = useBranding();
  const { user } = useUser();
  const unreadDmCount = useUnreadDmCount(user?.id);
  const tabs = useNav();
  const navTabs = tabs.filter((t) => t.to !== "/you");
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (isClassicTopbar) {
      setScrolled(false);
      return;
    }
    const handleScroll = () => {
      const isPast = window.scrollY > 24;
      setScrolled(isPast);
      if (!isPast) {
        setDropdownOpen(false);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isClassicTopbar]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dropdownOpen]);

  return (
    <>
      {/* 1. Full Expanded Header (Floating Capsule or Classic Fixed Topbar) */}
      <header
        className={
          isClassicTopbar
            ? "sticky top-0 z-50 hidden w-full border-b border-border/80 bg-card/95 px-4 sm:px-6 md:flex backdrop-blur-xl shadow-xs"
            : `sticky top-2 sm:top-3 z-50 hidden w-full px-4 sm:px-6 md:flex transition-all duration-300 ease-out ${
                scrolled ? "-translate-y-24 opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
              }`
        }
      >
        <nav
          className={
            isClassicTopbar
              ? "mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-2 lg:gap-3 py-2"
              : "mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 lg:gap-3 rounded-full border border-border/80 bg-card/90 px-3 sm:px-5 py-2 shadow-sm backdrop-blur-xl transition-all hover:shadow-md"
          }
        >
          {/* Left: Brand */}
          <InAppBrandLogo />

          {/* Center: Nav pills (Compact on 768px-1024px, expanding on lg+) */}
          <div className="flex items-center gap-1 font-sans min-w-0">
            {navTabs.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to as NonNullable<LinkProps["to"]>}
                title={tab.label}
                data-tour={`nav-${tab.to.replace(/^\//, "") || "home"}`}
                className="relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs lg:px-3 lg:text-sm font-bold text-muted-foreground transition-all duration-150 hover:bg-muted/70 hover:text-foreground active:scale-95 shrink-0"
                activeProps={{
                  className:
                    "relative flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1.5 text-xs lg:px-3 lg:text-sm font-extrabold text-brand ring-1 ring-brand/30 shadow-xs active:scale-95 shrink-0",
                }}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} size="sm" />
                    <span className="hidden lg:inline">{tab.label}</span>
                    {tab.to === "/feed" && unreadDmCount > 0 && (
                      <span
                        title={`${unreadDmCount} unread DM${unreadDmCount > 1 ? "s" : ""}`}
                        className="absolute -top-0.5 right-0.5 size-2.5 rounded-full bg-rose-500 ring-2 ring-card animate-pulse"
                      />
                    )}
                    {tab.to === "/feed" && unreadDmCount === 0 && (
                      <span className="rounded bg-accent/40 px-1 py-0.2 text-[8px] sm:text-[9px] font-mono font-black text-ink">
                        NEW
                      </span>
                    )}
                  </>
                )}
              </Link>
            ))}
          </div>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2">
            {action}
            <ProPassPill />
            <StreakChip />
            <NotificationBell />
            <ThemeToggle />
            <div className="ml-0.5 border-l border-border/60 pl-1.5 sm:pl-2 shrink-0">
              <TopNavUserAvatar />
            </div>
          </div>
        </nav>
      </header>

      {/* 2. Compact Collapsed Menu Pill (docked at top when scrolled down) */}
      {!isClassicTopbar && scrolled && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 hidden md:flex items-center gap-2 animate-in fade-in zoom-in-95 duration-200">
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-label="Open navigation menu"
            className={`group flex items-center gap-2.5 rounded-full border px-4 py-2 shadow-lg backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
              dropdownOpen
                ? "border-brand bg-card ring-2 ring-brand/30 shadow-brand/20"
                : "border-border/80 bg-card/95 hover:border-brand/40"
            }`}
          >
            <div className="flex size-6 items-center justify-center rounded-full bg-brand/10 text-brand shrink-0 overflow-hidden">
              {(b.inAppLogoMode === "official" || b.inAppLogoMode === "custom") && (b.logoUrl || b.logo || b.pwaLogo || "/app-launcher-icon.png") ? (
                <img
                  src={b.inAppLogoMode === "official" ? (b.pwaLogo || "/app-launcher-icon.png") : (b.logoUrl || b.logo || "/app-launcher-icon.png")}
                  alt=""
                  className="size-full rounded-full object-cover"
                />
              ) : (
                <span className="text-xs leading-none font-black">⚡</span>
              )}
            </div>
            <span className="font-display text-xs font-black tracking-tight text-foreground">
              Menu
            </span>
            <div className="flex items-center pl-1 border-l border-border/60">
              <span className="flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground transition group-hover:bg-brand/15 group-hover:text-brand">
                {dropdownOpen ? <X className="size-3" /> : <Menu className="size-3" />}
              </span>
            </div>
          </button>

          <StreakChip />
          <ThemeToggle />
          <TopNavUserAvatar />
        </div>
      )}

      {/* 3. Floating Quick Navigation Dock (opens when collapsed menu button is clicked) */}
      {scrolled && dropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-xs transition-opacity"
            onClick={() => setDropdownOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-lg animate-in fade-in zoom-in-95 slide-in-from-top-3 duration-200">
            <div className="rounded-3xl border border-border/80 bg-card/95 p-4 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-border/50 px-1">
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-brand text-brand-foreground text-xs font-black">
                    ⚡
                  </span>
                  <span className="font-display text-sm font-black text-foreground">Quick Navigation</span>
                </div>
                <div className="flex items-center gap-2">
                  <ProPassPill compact onClick={() => setDropdownOpen(false)} />
                  <button
                    onClick={() => setDropdownOpen(false)}
                    aria-label="Close menu"
                    className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3">
                {tabs.map((tab) => (
                  <Link
                    key={tab.to}
                    to={tab.to as NonNullable<LinkProps["to"]>}
                    onClick={() => setDropdownOpen(false)}
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/60 bg-muted/30 p-3 text-center transition hover:border-brand/40 hover:bg-card hover:shadow-xs active:scale-95 group"
                    activeProps={{
                      className:
                        "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-brand bg-brand/10 p-3 text-center text-brand font-bold shadow-xs active:scale-95 group",
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} size="md" />
                        <span className="text-xs font-extrabold text-foreground group-hover:text-brand transition-colors">
                          {tab.label}
                        </span>
                      </>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Sidebar({ action }: { action?: ReactNode }) {
  const { user } = useUser();
  const unreadDmCount = useUnreadDmCount(user?.id);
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
            className={`relative group flex items-center rounded-2xl py-2.5 text-sm font-extrabold text-ink/55 transition hover:bg-card active:scale-[0.98] ${collapsed ? "justify-center px-2" : "gap-3 px-3"}`}
            activeProps={{
              className:
                `relative group flex items-center rounded-2xl bg-card py-2.5 text-sm font-extrabold text-brand ${collapsed ? "justify-center px-2" : "gap-3 px-3"}`,
            }}
          >
            {({ isActive }) => (
              <>
                <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} />
                {!collapsed && tab.label}
                {tab.to === "/feed" && unreadDmCount > 0 && (
                  <span className="ml-auto size-2.5 rounded-full bg-rose-500 animate-pulse" />
                )}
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
          <button
            type="button"
            data-tour="quick-support-sidebar"
            onClick={() => openQuickSupport()}
            title="1-Tap Bug Report & AI Help"
            aria-label="1-Tap Bug Report & AI Help"
            className="inline-flex size-8 items-center justify-center rounded-full border border-border/70 bg-card/80 text-muted-foreground transition hover:border-brand/40 hover:text-brand active:scale-95 shrink-0"
          >
            <LifeBuoy className="size-4" />
          </button>
          <NotificationBell />
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}


function MentionListener() {
  const { user } = useUser();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;
    const channelName = `user-mentions-${user.id}`;
    const channel = supabase
      .channel(channelName)
      .on("broadcast", { event: "new-mention" }, (msg) => {
        const payload = msg.payload as MentionData;
        if (!payload) return;

        playMentionChime();
        void qc.invalidateQueries({ queryKey: ["inbox-mentions", user.id] });

        toast.custom(
          (t) => (
            <div className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border-2 border-brand/40 bg-card p-4 text-ink shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-brand">
                  <span>💬</span> New Mention
                </span>
                <span className="text-[10px] font-semibold text-muted-foreground">{payload.context}</span>
              </div>
              <div>
                <p className="text-xs font-black text-ink">{payload.senderName} mentioned you:</p>
                <p className="mt-0.5 line-clamp-2 text-xs italic text-muted-foreground">"{payload.text}"</p>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Link
                  to={payload.url}
                  onClick={() => toast.dismiss(t)}
                  className="rounded-xl bg-brand px-3 py-1.5 text-xs font-black text-cream hover:opacity-90 transition active:scale-95"
                >
                  View Discussion →
                </Link>
                <button
                  type="button"
                  onClick={() => toast.dismiss(t)}
                  className="rounded-xl bg-muted px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-ink"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ),
          { duration: 9000 }
        );
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, qc]);

  return null;
}

function FloatingMiniTimer() {
  const [runningTimer, setRunningTimer] = useState<{ mode: string; runStart: number; acc: number; timerType: string } | null>(null);
  const [clockStr, setClockStr] = useState("");

  useEffect(() => {
    const check = () => {
      if (typeof window === "undefined" || window.location.pathname === "/focus") {
        setRunningTimer(null);
        return;
      }
      try {
        const raw =
          localStorage.getItem("spark-timer-state") ||
          localStorage.getItem("sprout-timer") ||
          localStorage.getItem("sprout-timer-v1");
        if (!raw) {
          setRunningTimer(null);
          return;
        }
        const parsed = JSON.parse(raw);
        if (parsed.running && parsed.runStart) {
          setRunningTimer(parsed);
          const now = Date.now();
          const elapsed = (parsed.acc || 0) + (now - parsed.runStart) / 1000;
          if (parsed.timerType === "normal") {
            const m = Math.floor(elapsed / 60);
            const s = Math.floor(elapsed % 60);
            setClockStr(`${m}:${s < 10 ? "0" : ""}${s}`);
          } else {
            const focusLen = 25 * 60;
            const left = Math.max(0, focusLen - elapsed);
            const m = Math.floor(left / 60);
            const s = Math.floor(left % 60);
            setClockStr(`${m}:${s < 10 ? "0" : ""}${s}`);
          }
        } else {
          setRunningTimer(null);
        }
      } catch {
        setRunningTimer(null);
      }
    };
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, []);

  if (!runningTimer) return null;

  return (
    <div className="fixed bottom-16 right-4 z-40 md:bottom-6 md:right-6">
      <Link
        to="/focus"
        className="flex items-center gap-2 rounded-full border border-brand/50 bg-ink px-4 py-2 text-cream shadow-2xl transition hover:scale-105 active:scale-95"
      >
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75"></span>
          <span className="relative inline-flex size-2.5 rounded-full bg-brand"></span>
        </span>
        <span className="font-mono text-sm font-black tabular-nums">{clockStr}</span>
        <span className="text-[11px] font-bold text-accent">Focus Active →</span>
      </Link>
    </div>
  );
}

export function AppShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  const { user } = useUser();
  const unreadDmCount = useUnreadDmCount(user?.id);
  const tabs = useNav();
  const { maintenance } = useConfig();
  const isAdmin = useIsAdmin();
  const sparkAi = useFlag("sparkAi");
  const desktopNavMode = useDesktopNavMode();
  const mobileNavMode = useMobileNavMode();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    hydrateAppAccentOnBoot();
    const handler = (e: Event) => {
      setMobileDrawerOpen(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener("sparkx:tour-drawer", handler);
    return () => window.removeEventListener("sparkx:tour-drawer", handler);
  }, []);
  const [mobileScrolled, setMobileScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const isPast = window.scrollY > 24;
      setMobileScrolled(isPast);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileDrawerOpen]);

  if (maintenance.on && !isAdmin) return <div className="grid min-h-dvh place-items-center bg-background p-6 text-center text-foreground"><div><Brand /><p className="mt-4 font-display text-xl">{maintenance.message}</p></div></div>;
  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      <Banner />
      {/* Desktop top nav bar (when topbar or classic_topbar mode) */}
      {desktopNavMode !== "sidebar" && desktopNavMode !== "bottom_bar" && (
        <TopNavBar action={action} isClassicTopbar={desktopNavMode === "classic_topbar"} />
      )}
      {/* Desktop slim utility bar (when downside bottom_bar mode is active) */}
      {desktopNavMode === "bottom_bar" && (
        <header className="sticky top-0 z-40 hidden w-full border-b border-border/60 bg-card/95 px-4 sm:px-6 md:flex backdrop-blur-xl">
          <div className="mx-auto flex h-13 w-full max-w-6xl items-center justify-between gap-2">
            <InAppBrandLogo />
            <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
              {action}
              <ProPassPill />
              <StreakChip />
              <NotificationBell />
              <ThemeToggle />
              <div className="ml-0.5 border-l border-border/60 pl-2 shrink-0">
                <TopNavUserAvatar />
              </div>
            </div>
          </div>
        </header>
      )}
      <div className={`flex-1 ${desktopNavMode !== "sidebar" ? "md:block" : "md:flex"}`}>
        <Onboarding />
        <AppWalkthrough />
        <PushOptInPrompt />
        <QuickSupportDrawer />
        <AvatarMigration />
        <MentionListener />
        <GlobalLiveStudyTracker />
        <OfflineBanner />
        <FloatingMiniTimer />
        {/* Desktop Sidebar: only in sidebar mode */}
        {desktopNavMode === "sidebar" && <Sidebar action={action} />}
        <div className={`mx-auto flex min-h-dvh w-full flex-col ${desktopNavMode !== "sidebar" ? "max-w-5xl px-0 md:px-6" : "max-w-3xl md:max-w-6xl md:px-6 lg:px-10"}`}>
        {/* Mobile top control bar: flat classic bar in bottom_bar mode, floating capsule otherwise */}
        {mobileNavMode === "bottom_bar" ? (
          <header className="pt-safe sticky top-0 z-40 border-b border-border/60 bg-card/95 px-3 py-2 md:hidden backdrop-blur-xl">
            <div className="flex h-10 items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  data-tour="menu-trigger"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open side navigation menu"
                  className="flex items-center justify-center rounded-xl bg-brand/10 hover:bg-brand/20 p-1.5 text-brand transition active:scale-90 shrink-0"
                  title="Menu"
                >
                  <Menu className="size-4" />
                </button>
                <InAppBrandLogo size="sm" compact />
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {action}
                <StreakChip />
                <NotificationBell />
                <ThemeToggle />
                <TopNavUserAvatar />
              </div>
            </div>
          </header>
        ) : (
          <>
            <header
              className={`pt-safe sticky top-2 z-40 px-2 sm:px-3 md:hidden transition-all duration-300 ease-out ${
                mobileScrolled
                  ? "-translate-y-24 opacity-0 pointer-events-none scale-95"
                  : "translate-y-0 opacity-100 scale-100"
              }`}
            >
              <div className="flex h-12 sm:h-13 items-center justify-between gap-1.5 sm:gap-2 rounded-full border border-border/80 bg-card/90 px-2.5 sm:px-3.5 shadow-md backdrop-blur-2xl ring-1 ring-border/40 transition-all">
                <div className="flex items-center gap-1.5 min-w-0">
                  {/* Side menu trigger button */}
                  <button
                    type="button"
                    data-tour="menu-trigger"
                    onClick={() => setMobileDrawerOpen(true)}
                    aria-label="Open side navigation menu"
                    className="flex items-center gap-1 rounded-full bg-brand/10 hover:bg-brand/20 px-2 sm:px-2.5 py-1 text-brand font-black text-xs transition active:scale-90 shrink-0"
                    title="Open Side Menu"
                  >
                    <Menu className="size-3.5 sm:size-4" />
                    <span className="text-[11px] font-extrabold hidden xs:inline">Menu</span>
                  </button>

                  <InAppBrandLogo size="sm" compact />
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  {action}
                  <StreakChip />
                  <NotificationBell />
                  <ThemeToggle />
                  <TopNavUserAvatar />
                </div>
              </div>
            </header>

            {/* Mobile Collapsed Floating Menu Button (Appears docked at top when scrolled down) */}
            {mobileScrolled && (
              <div className="fixed top-2.5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200 md:hidden max-w-[calc(100vw-1rem)] px-1">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open side navigation menu"
                  className="group flex items-center gap-1.5 rounded-full border border-brand/40 bg-card/95 px-3 py-1.5 shadow-xl shadow-brand/10 backdrop-blur-2xl ring-2 ring-brand/20 transition-all duration-200 hover:scale-105 active:scale-95 text-foreground cursor-pointer"
                >
                  <div className="flex size-6 items-center justify-center rounded-full bg-brand/15 text-brand group-hover:bg-brand group-hover:text-white transition-colors shrink-0">
                    <Menu className="size-3.5" />
                  </div>
                  <span className="font-display text-xs font-black tracking-tight text-foreground">
                    Menu
                  </span>
            </button>
            <StreakChip />
            <ThemeToggle />
            <TopNavUserAvatar />
          </div>
        )}
          </>
        )}

        <main className="flex-1 space-y-3 px-3 pt-4 pb-24 sm:pt-5 md:space-y-6 md:px-0 md:pb-6 md:py-8">
          <ShellErrorBoundary>{children}</ShellErrorBoundary>
        </main>
        <SparkAIFloating />

        {/* Mobile Slidebar Drawer (opens when side menu button is clicked) */}
        {mobileDrawerOpen && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity md:hidden"
              onClick={() => setMobileDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="fixed inset-y-0 left-0 z-50 flex w-[84vw] max-w-[320px] flex-col justify-between bg-card/98 p-5 shadow-2xl backdrop-blur-2xl animate-in slide-in-from-left duration-200 md:hidden border-r border-border/70">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div onClick={() => setMobileDrawerOpen(false)}>
                    <InAppBrandLogo size="lg" />
                  </div>
                  <button
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close navigation"
                    className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition active:scale-90"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100dvh-240px)] pr-1">
                  {tabs.map((tab) => (
                    <Link
                      key={tab.to}
                      to={tab.to as NonNullable<LinkProps["to"]>}
                      onClick={() => setMobileDrawerOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold text-muted-foreground transition hover:bg-muted/80 hover:text-foreground active:scale-95"
                      activeProps={{
                        className:
                          "flex items-center gap-3 rounded-2xl bg-brand/15 px-3.5 py-2.5 text-sm font-extrabold text-brand ring-1 ring-brand/30 shadow-xs",
                      }}
                    >
                      {({ isActive }) => (
                        <>
                          <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} />
                          <span className="flex-1">{tab.label}</span>
                          {tab.to === "/feed" && (
                            <span className="ml-auto rounded bg-accent/40 px-1.5 py-0.5 text-[10px] font-mono font-black text-ink">
                              NEW
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="border-t border-border/60 pt-4 space-y-2.5">
                <div className="flex items-center justify-center gap-2">
                  <ProPassPill compact onClick={() => setMobileDrawerOpen(false)} />
                  <button
                    type="button"
                    data-tour="quick-support"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      openQuickSupport();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-bold text-foreground hover:border-brand/50 hover:text-brand transition active:scale-95"
                  >
                    <LifeBuoy className="size-3.5" /> 1-Tap Help
                  </button>
                </div>
                <div className="flex items-center justify-between px-1">
                  <StreakChip />
                  <div className="flex items-center gap-2">
                    <ThemeToggle />
                    <TopNavUserAvatar />
                  </div>
                </div>
              </div>
            </aside>
          </>
        )}

        {/* Desktop downside bar (shown when classic/bottom_bar desktop mode is selected) */}
        {desktopNavMode === "bottom_bar" && (
          <nav className="sticky bottom-0 z-30 hidden w-full border-t border-border/60 bg-card/95 px-4 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl md:flex items-center justify-center gap-2">
            {tabs.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to as NonNullable<LinkProps["to"]>}
                data-tour={`nav-${tab.to.replace(/^\//, "") || "home"}`}
                className="relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-muted-foreground transition-all hover:bg-muted/70 hover:text-foreground"
                activeProps={{
                  className:
                    "relative flex items-center gap-2 rounded-xl bg-brand/15 px-4 py-2 text-xs font-extrabold text-brand ring-1 ring-brand/30",
                }}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} size="sm" />
                    <span>{tab.label}</span>
                    {tab.to === "/feed" && unreadDmCount > 0 && (
                      <span className="absolute top-1 right-1 size-2 rounded-full bg-rose-500 animate-pulse" />
                    )}
                  </>
                )}
              </Link>
            ))}
          </nav>
        )}

        {/* Mobile bottom nav (shown by default in bottom_bar mode) */}
        {mobileNavMode === "bottom_bar" && (
          <nav className="pb-safe sticky bottom-0 z-30 flex items-center justify-around border-t border-border/40 bg-background/90 px-1 pt-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl md:hidden">
            {tabs.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to as NonNullable<LinkProps["to"]>}
                data-tour={`nav-${tab.to.replace(/^\//, "") || "home"}`}
                className="relative group flex min-w-12 sm:min-w-14 flex-col items-center gap-0.5 py-1 text-ink/40"
                activeProps={{
                  className: "relative group flex min-w-12 sm:min-w-14 flex-col items-center gap-0.5 py-1 text-brand",
                }}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={tab.icon as ComponentProps<typeof NavIcon>["name"]} active={isActive} size="sm" />
                    {tab.to === "/feed" && unreadDmCount > 0 && (
                      <span className="absolute top-0.5 right-2.5 size-2 rounded-full bg-rose-500 animate-pulse" />
                    )}
                    {tabs.length <= 5 && (
                      <span className={`text-[9px] sm:text-[10px] font-extrabold transition-colors ${isActive ? "text-brand" : "text-ink/50"}`}>
                        {tab.label}
                      </span>
                    )}
                  </>
                )}
              </Link>
            ))}
          </nav>
        )}
      </div>
      </div>
    </div>
  );
}

const palette: Record<string, string> = {
  brand: "bg-brand text-brand-foreground",
  accent: "bg-accent text-accent-foreground",
  mint: "bg-mint text-neutral-900",
  ink: "bg-ink text-cream",
};

export function Bubble({
  label,
  color = "brand",
  size = "md",
  src,
  className,
  isIncognito,
}: {
  label?: string | null | undefined;
  color?: string | null | undefined;
  size?: "sm" | "md" | "lg" | undefined;
  src?: string | null | undefined;
  className?: string | undefined;
  isIncognito?: boolean;
}) {
  const photo = useMediaUrl(src);
  const [imgFailed, setImgFailed] = useState(false);
  const dims =
    size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-20 text-2xl" : "size-9 text-sm";
  const iconSize = size === "sm" ? "size-3.5" : size === "lg" ? "size-10" : "size-5";
  const resolved = src && /^(https?:|data:)/.test(src) ? src : photo.data;

  useEffect(() => {
    setImgFailed(false);
  }, [resolved]);

  if (resolved && !imgFailed) {
    return (
      <img
        src={resolved}
        alt={label || "Avatar"}
        onError={() => setImgFailed(true)}
        className={`${dims} shrink-0 rounded-full object-cover ${className ?? ""}`}
      />
    );
  }

  const isAnon = isIncognito ?? isIncognitoLabel(label);

  return (
    <div
      title={label || (isAnon ? "Incognito Learner" : "User")}
      aria-label={label || (isAnon ? "Incognito Learner" : "User")}
      className={`grid shrink-0 place-items-center rounded-full font-display font-bold shadow-xs ${
        (color && palette[color]) ? palette[color] : palette["brand"]
      } ${dims} ${className ?? ""}`}
    >
      {isAnon ? (
        <IncognitoAvatarIcon className={iconSize} />
      ) : (
        <DefaultUserAvatarIcon className={iconSize} />
      )}
    </div>
  );
}
