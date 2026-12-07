import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { X, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

interface TourStep {
  id: string;
  route: string;
  selector: string;
  title: string;
  description: string;
  mimoImg: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "focus-timer",
    route: "/focus",
    selector: '[data-tour="focus-timer"]',
    title: "Focus Timer & Sparks",
    description:
      "Switch between Pomodoro and Normal timer, pick your subject, and hit Start. Every focused minute earns Sparks and protects your streak.",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
  },
  {
    id: "nav-hub",
    route: "/focus",
    selector: '[data-tour="nav-hub"]',
    title: "Exam Hub (PYQs & Mocks)",
    description:
      "Tap Exam Hub to access 6,000+ JEE, NEET, GATE & UPSC questions, full-length CBT mocks, and NCERT-ordered chapter drills.",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
  },
  {
    id: "nav-circles",
    route: "/focus",
    selector: '[data-tour="nav-circles"]',
    title: "Live Study Circles",
    description:
      "Join real-time study halls, study alongside friends or ghost peers, and climb the daily leaderboard.",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
  },
  {
    id: "streak-chip",
    route: "/focus",
    selector: '[data-tour="streak-chip"]',
    title: "Streak & Streak Shield",
    description:
      "Your daily flame counter lives here! Study every day to level up—Streak Shields automatically save you on busy days.",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
  },
  {
    id: "quick-support",
    route: "/focus",
    selector: '[data-tour="quick-support"]',
    title: "2-Tap Smart Help",
    description:
      "Hit a snag or spot a broken question? Tap this Help button anytime and pick what went wrong in 2 taps—zero typing needed!",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
  },
  {
    id: "pro-pill",
    route: "/focus",
    selector: '[data-tour="pro-pill"]',
    title: "Pro Pass / VIP Status",
    description:
      "Check your Pro VIP status or unlock unlimited CBT mocks, full chapter drills, and Pro Priority Support right here.",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
  },
];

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

function findVisibleElement(selector: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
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
  const autoCheckedRef = useRef<string | null>(null);

  const step = TOUR_STEPS[stepIdx];

  const markWalkthroughSeen = useCallback(
    async (userId: string) => {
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
    },
    []
  );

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
        // Onboarding is still active; Onboarding will trigger walkthrough upon completion
        return { shouldShow: false };
      }
      const fl = (data.focus_layout && typeof data.focus_layout === "object" ? data.focus_layout : {}) as Record<string, unknown>;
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

    // Mark seen immediately so it never pops up a second time even if user closes tab mid-tour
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
      setOpen(true);
      if (user?.id) {
        void markWalkthroughSeen(user.id);
      }
      if (window.location.pathname !== TOUR_STEPS[0].route) {
        void navigate({ to: TOUR_STEPS[0].route as any });
      }
    };
    window.addEventListener("sparkx:start-walkthrough", handler);
    return () => window.removeEventListener("sparkx:start-walkthrough", handler);
  }, [navigate, user?.id, markWalkthroughSeen]);

  useEffect(() => {
    if (!open || !step) return;

    if (window.location.pathname !== step.route) {
      void navigate({ to: step.route as any });
    }

    let attempts = 0;
    let rafId = 0;
    const locateAndScroll = () => {
      const el = findVisibleElement(step.selector);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.top < 70 || r.bottom > window.innerHeight - 180) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        measureTarget();
        return;
      }
      attempts++;
      if (attempts < 30) {
        rafId = requestAnimationFrame(locateAndScroll);
      } else {
        setTargetRect(null);
      }
    };

    const timer = setTimeout(locateAndScroll, 120);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, step, navigate, measureTarget]);

  const close = () => {
    setOpen(false);
    setTargetRect(null);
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
    try {
      sessionStorage.setItem("sparkx_tour_step", String(next));
    } catch {}
  };

  if (!open || !step) return null;

  const isLast = stepIdx === TOUR_STEPS.length - 1;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  // Compute smart tooltip position anchored next to the highlighted element
  const cardWidth = Math.min(340, vw - 24);
  let cardTop = Math.round(vh / 2 - 120);
  let cardLeft = Math.round((vw - cardWidth) / 2);

  if (targetRect) {
    const spaceBelow = vh - (targetRect.top + targetRect.height);
    if (spaceBelow >= 215) {
      cardTop = targetRect.top + targetRect.height + 14;
    } else if (targetRect.top >= 225) {
      cardTop = Math.max(12, targetRect.top - 220);
    } else {
      cardTop = Math.min(vh - 230, targetRect.top + targetRect.height + 12);
    }
    const centerX = targetRect.left + targetRect.width / 2;
    cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, Math.round(centerX - cardWidth / 2)));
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

      {/* Anchored Mimo Coachmark Card */}
      <div
        className="fixed z-[145] rounded-3xl border border-border/80 bg-card p-4 shadow-2xl space-y-3 transition-all duration-300 ease-out animate-in fade-in zoom-in-95"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={step.mimoImg}
              alt="Mimo Guide"
              className="size-11 rounded-2xl object-cover border-2 border-brand/40 shadow-sm shrink-0 bg-cream"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-brand">
                <Sparkles className="size-3" />
                Mimo Guide · {stepIdx + 1}/{TOUR_STEPS.length}
              </div>
              <h4 className="font-display text-sm font-black text-foreground leading-tight truncate">
                {step.title}
              </h4>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close tour"
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="text-xs font-medium text-muted-foreground leading-relaxed">
          {step.description}
        </p>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
          <button
            type="button"
            onClick={close}
            className="text-[11px] font-bold text-muted-foreground hover:text-foreground transition"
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
                className="h-7 rounded-xl px-2.5 text-xs font-bold"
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
              className="h-7 rounded-xl bg-brand px-3.5 text-xs font-black text-white hover:bg-brand/90"
            >
              {isLast ? "Done 🎉" : (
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
