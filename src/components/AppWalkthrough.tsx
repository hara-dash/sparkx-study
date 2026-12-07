import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { X, ArrowRight, ArrowLeft, Sparkles, Flame, Award, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

interface TourStep {
  id: string;
  route: string;
  routeLabel: string;
  selector: string;
  badge: string;
  title: string;
  description: string;
  mimoImg: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "focus-timer",
    route: "/focus",
    routeLabel: "Focus Timer",
    selector: '[data-tour="focus-timer"]',
    badge: "Focus & AI",
    title: "Focus Timer & AI Debrief",
    description:
      "Switch between Pomodoro & Normal mode, pick your subject, and hit Start. Every minute earns Sparks & Orbs—and AI Smart Debrief recaps your study session!",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
  },
  {
    id: "quick-support",
    route: "/focus",
    routeLabel: "Focus Timer",
    selector: '[data-tour="quick-support"]',
    badge: "1-Tap Help",
    title: "1-Tap Bug Report & AI Fix",
    description:
      "Hit a snag? Tap Help anytime—Mimo auto-detects your current page, gives an instant AI troubleshooting fix, and raises a support ticket with update alerts!",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
  },
  {
    id: "feed-materials",
    route: "/feed",
    routeLabel: "Feed & Study Materials",
    selector: '[data-tour="feed-materials-tab"]',
    badge: "Hidden Gem",
    title: "Study Materials Inside Feed",
    description:
      "Don't miss this tab! Tap Study Materials right here in Feed to unlock Formula Sheets, Organic Reaction Roadmaps & Topper Notes.",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
  },
  {
    id: "community-dm",
    route: "/feed",
    routeLabel: "Feed & Community",
    selector: '[data-tour="community-dm-composer"]',
    badge: "Secret Feature",
    title: "Personal DMs & @Mentions",
    description:
      "Want to message a study buddy privately? Type @name in the composer and toggle Private DM—your private inbox & whispers live right here!",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
  },
  {
    id: "circles-types",
    route: "/circles",
    routeLabel: "Study Circles",
    selector: '[data-tour="circles-tabs"]',
    badge: "2 Circle Types",
    title: "Public Halls & Private Squads",
    description:
      "Join Official Public Communities to study with thousands, or create a Private Circle just for your friends with live study desks & avatars!",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
  },
  {
    id: "hub-engines",
    route: "/hub",
    routeLabel: "Exam Hub",
    selector: '[data-tour="hub-modes"], [data-tour="hub-header"]',
    badge: "3 Exam Engines",
    title: "Syllabus, CBT Mocks & Spark Engine",
    description:
      "Switch between 3 modes: Syllabus Checklist (track weak chapters), SparkPrep CBT Mocks (past papers), and Spark Engine (21,300+ PYQs & topic clusters)!",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
  },
  {
    id: "you-avatar-orbs",
    route: "/you",
    routeLabel: "Your Profile & Vault",
    selector: '[data-tour="you-avatar-orbs"]',
    badge: "Avatar & Bazaar",
    title: "Spark Avatar & Orbs Bazaar",
    description:
      "Pick your cute Studyicon Avatar (shown live in Circle Study Halls!) and spend earned Spark Orbs in the Bazaar for special rewards.",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
  },
  {
    id: "you-stats-trio",
    route: "/you",
    routeLabel: "Your Profile & Vault",
    selector: '[data-tour="you-stats-trio"]',
    badge: "Peek Inside",
    title: "Sparks, Streak & Level Badges",
    description:
      "There's way more tucked inside each card! Tap the buttons below one by one to peek inside Sparks, Streak Vault, and Level Badges:",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
  },
];

type YouPanel = "sparks" | "streak" | "badges";

export function startMimoWalkthrough() {
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("sparkx_tour_active", "true");
      sessionStorage.setItem("sparkx_tour_step", "0");
    } catch {}
    window.dispatchEvent(new CustomEvent("sparkx:start-walkthrough"));
  }
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleElement(selectorList: string): HTMLElement | null {
  const selectors = selectorList
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const selector of selectors) {
    const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

export function AppWalkthrough() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("sparkx_tour_active") === "true";
    } catch {
      return false;
    }
  });
  const [stepIdx, setStepIdx] = useState(() => {
    if (typeof window === "undefined") return 0;
    try {
      const saved = Number(sessionStorage.getItem("sparkx_tour_step") || "0");
      return Number.isFinite(saved) && saved >= 0 && saved < TOUR_STEPS.length ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [shiftingTo, setShiftingTo] = useState<{ label: string; img: string } | null>(null);
  const [activeYouPeek, setActiveYouPeek] = useState<YouPanel | null>(null);
  const [peekedPanels, setPeekedPanels] = useState<YouPanel[]>([]);
  const autoCheckedRef = useRef<string | null>(null);

  const step = TOUR_STEPS[stepIdx];

  const markWalkthroughSeen = useCallback(async (userId: string) => {
    try {
      localStorage.setItem(`sparkx_walkthrough_v1_done_${userId}`, "true");
    } catch {}
    try {
      const { data } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .maybeSingle();
      const curFl =
        data?.focus_layout && typeof data.focus_layout === "object"
          ? { ...(data.focus_layout as Record<string, unknown>) }
          : {};
      if (!curFl.walkthrough_v1_done) {
        curFl.walkthrough_v1_done = true;
        await supabase
          .from("profiles")
          .update({ focus_layout: curFl as any })
          .eq("id", userId);
      }
    } catch {}
  }, []);

  // Check once per signed-in user so both new and existing users see the walkthrough strictly once
  const tourStatusQuery = useQuery({
    queryKey: ["walkthrough-v1-status", user?.id],
    enabled: !!user?.id,
    staleTime: Infinity,
    queryFn: async () => {
      if (!user?.id) return { shouldShow: false };
      try {
        if (localStorage.getItem(`sparkx_walkthrough_v1_done_${user.id}`) === "true") {
          return { shouldShow: false };
        }
      } catch {}
      const { data } = await supabase
        .from("profiles")
        .select("onboarded_at, focus_layout")
        .eq("id", user.id)
        .maybeSingle();
      if (!data || !data.onboarded_at) {
        return { shouldShow: false };
      }
      const fl = (
        data.focus_layout && typeof data.focus_layout === "object" ? data.focus_layout : {}
      ) as Record<string, unknown>;
      if (fl.walkthrough_v1_done === true) {
        try {
          localStorage.setItem(`sparkx_walkthrough_v1_done_${user.id}`, "true");
        } catch {}
        return { shouldShow: false };
      }
      return { shouldShow: true };
    },
  });

  useEffect(() => {
    if (!user?.id || !tourStatusQuery.data?.shouldShow) return;
    if (autoCheckedRef.current === user.id) return;
    autoCheckedRef.current = user.id;

    void markWalkthroughSeen(user.id);
    startMimoWalkthrough();
  }, [user?.id, tourStatusQuery.data, markWalkthroughSeen]);

  const measureTarget = useCallback(() => {
    if (!open || !step) return;
    const el = findVisibleElement(step.selector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 8;
    setTargetRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
  }, [open, step]);

  useEffect(() => {
    const handler = () => {
      setStepIdx(0);
      setActiveYouPeek(null);
      setPeekedPanels([]);
      setOpen(true);
      if (user?.id) {
        void markWalkthroughSeen(user.id);
      }
      if (window.location.pathname !== TOUR_STEPS[0].route) {
        setShiftingTo({ label: TOUR_STEPS[0].routeLabel, img: TOUR_STEPS[0].mimoImg });
        void navigate({ to: TOUR_STEPS[0].route as any });
      }
    };
    window.addEventListener("sparkx:start-walkthrough", handler);
    return () => window.removeEventListener("sparkx:start-walkthrough", handler);
  }, [navigate, user?.id, markWalkthroughSeen]);

  useEffect(() => {
    if (!open || !step) return;

    const needsRouteShift = window.location.pathname !== step.route;
    let shiftTimer: ReturnType<typeof setTimeout> | undefined;

    if (needsRouteShift) {
      setTargetRect(null);
      setShiftingTo({ label: step.routeLabel, img: step.mimoImg });
      void navigate({ to: step.route as any });
      shiftTimer = setTimeout(() => setShiftingTo(null), 580);
    } else {
      setShiftingTo(null);
    }

    let attempts = 0;
    let rafId = 0;
    let postScrollTimer: ReturnType<typeof setTimeout> | undefined;

    const locateAndScroll = () => {
      const el = findVisibleElement(step.selector);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.top < 76 || r.bottom > window.innerHeight - 240) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          postScrollTimer = setTimeout(measureTarget, 240);
        }
        measureTarget();
        return;
      }
      attempts++;
      if (attempts < 60) {
        rafId = requestAnimationFrame(locateAndScroll);
      } else {
        setTargetRect(null);
      }
    };

    const timer = setTimeout(locateAndScroll, needsRouteShift ? 560 : 140);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);

    return () => {
      clearTimeout(timer);
      if (shiftTimer) clearTimeout(shiftTimer);
      if (postScrollTimer) clearTimeout(postScrollTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, step, navigate, measureTarget]);

  const close = () => {
    setOpen(false);
    setTargetRect(null);
    setShiftingTo(null);
    try {
      sessionStorage.removeItem("sparkx_tour_active");
      sessionStorage.removeItem("sparkx_tour_step");
    } catch {}
    if (user?.id) {
      void markWalkthroughSeen(user.id);
    }
  };

  const goToStep = (next: number) => {
    setStepIdx(next);
    if (TOUR_STEPS[next]?.id !== "you-stats-trio") {
      setActiveYouPeek(null);
    }
    try {
      sessionStorage.setItem("sparkx_tour_step", String(next));
    } catch {}
  };

  const handlePeekYouPanel = (panel: YouPanel) => {
    const next = activeYouPeek === panel ? null : panel;
    setActiveYouPeek(next);
    if (next && !peekedPanels.includes(next)) {
      setPeekedPanels((prev) => [...prev, next]);
    }
    window.dispatchEvent(new CustomEvent("sparkx:tour-open-you-panel", { detail: next }));
    setTimeout(measureTarget, 180);
  };

  if (!open || !step) return null;

  const isLast = stepIdx === TOUR_STEPS.length - 1;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  // Smooth animated transition banner when shifting between pages
  if (shiftingTo) {
    return (
      <div className="fixed inset-0 z-[140] flex items-center justify-center bg-[#070e26]/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-brand/35 bg-card/95 px-7 py-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 max-w-xs text-center">
          <div className="size-24 rounded-3xl overflow-hidden border-4 border-card ring-2 ring-brand/50 shadow-xl bg-cream animate-bounce">
            <img src={shiftingTo.img} alt="Mimo" className="h-full w-full object-cover" />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand">
              🐾 Mimo is warping you to
            </p>
            <h4 className="font-display text-lg font-black text-foreground">
              {shiftingTo.label}
            </h4>
          </div>
          <div className="h-1.5 w-36 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-full origin-left animate-pulse rounded-full bg-brand" />
          </div>
        </div>
      </div>
    );
  }

  // Smart tooltip positioning leaving generous room for Mimo's pop-out portrait
  const cardWidth = Math.min(380, vw - 24);
  const estimatedCardHeight = isLast ? 300 : 250;
  let cardTop = Math.round(vh / 2 - 120);
  let cardLeft = Math.round((vw - cardWidth) / 2);

  if (targetRect) {
    const spaceBelow = vh - (targetRect.top + targetRect.height);
    if (spaceBelow >= estimatedCardHeight + 20) {
      cardTop = targetRect.top + targetRect.height + 28;
    } else if (targetRect.top >= estimatedCardHeight + 56) {
      cardTop = Math.max(58, targetRect.top - estimatedCardHeight - 16);
    } else {
      cardTop = Math.max(58, Math.min(vh - estimatedCardHeight - 16, targetRect.top + targetRect.height + 16));
    }
    const centerX = targetRect.left + targetRect.width / 2;
    cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, Math.round(centerX - cardWidth / 2)));
  } else {
    cardTop = Math.max(64, cardTop);
  }

  return (
    <div className="fixed inset-0 z-[140] pointer-events-auto">
      {/* Backdrop click closes tour, or spotlight cutout dims everything else */}
      {targetRect ? (
        <>
          <div
            onClick={close}
            className="fixed inset-0 bg-transparent"
            aria-hidden="true"
          />
          <div
            className="fixed rounded-2xl border-2 border-brand ring-4 ring-brand/30 transition-all duration-300 ease-out pointer-events-none"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow: "0 0 0 9999px rgba(7, 14, 38, 0.72)",
            }}
          />
        </>
      ) : (
        <div
          onClick={close}
          className="fixed inset-0 bg-[#070e26]/75 backdrop-blur-[2px]"
          aria-hidden="true"
        />
      )}

      {/* Anchored Mimo Coachmark Card with Big Pop-Out Mascot */}
      <div
        className="fixed z-[145] rounded-3xl border border-brand/30 bg-card/95 backdrop-blur-md p-4 pt-5 shadow-2xl space-y-3 transition-all duration-300 ease-out animate-in fade-in zoom-in-95"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          {/* Big Expressive Mimo Portrait */}
          <div className="relative -mt-12 shrink-0">
            <div className="size-24 sm:size-26 rounded-3xl overflow-hidden border-4 border-card ring-2 ring-brand/45 shadow-xl bg-cream">
              <img
                src={step.mimoImg}
                alt="Mimo Cat Guide"
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-black text-white shadow-md">
              Mimo 🐾
            </span>
          </div>

          <div className="flex-1 min-w-0 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/12 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-brand">
                <Sparkles className="size-2.5" />
                {step.badge} · {stepIdx + 1}/{TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={close}
                aria-label="Close tour"
                className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition shrink-0"
              >
                <X className="size-4" />
              </button>
            </div>
            <h4 className="mt-1.5 font-display text-base font-black text-foreground leading-snug">
              {step.title}
            </h4>
          </div>
        </div>

        <p className="text-xs sm:text-[13px] font-medium text-muted-foreground leading-relaxed">
          {step.description}
        </p>

        {/* Interactive 3-Card Peek on Step 8 (/you) */}
        {step.id === "you-stats-trio" && (
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            {(
              [
                { id: "sparks", label: "Sparks", icon: Sparkles },
                { id: "streak", label: "Streak", icon: Flame },
                { id: "badges", label: "Badges", icon: Award },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeYouPeek === item.id;
              const isPeeked = peekedPanels.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePeekYouPanel(item.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                    isActive
                      ? "border-brand bg-brand text-white shadow-sm"
                      : isPeeked
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-border bg-muted/40 text-foreground hover:border-brand/50 hover:bg-brand/5"
                  }`}
                >
                  {isPeeked && !isActive ? (
                    <Check className="size-3 shrink-0" />
                  ) : (
                    <Icon className="size-3 shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Step Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIdx
                  ? "w-6 bg-brand"
                  : idx < stepIdx
                  ? "w-2 bg-brand/45 hover:bg-brand/70"
                  : "w-2 bg-muted-foreground/25 hover:bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
          <button
            type="button"
            onClick={close}
            className="text-[11px] font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-1.5">
            {stepIdx > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => goToStep(stepIdx - 1)}
                className="h-8 rounded-xl px-2.5 text-xs font-bold"
              >
                <ArrowLeft className="size-3 mr-1" /> Back
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (isLast) close();
                else goToStep(stepIdx + 1);
              }}
              className="h-8 rounded-xl bg-brand px-4 text-xs font-black text-white hover:bg-brand/90 shadow-sm"
            >
              {isLast ? "Let's Study! 🎉" : (
                <>
                  Next <ArrowRight className="size-3 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
