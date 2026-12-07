import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X, ArrowRight, Sparkles, Timer, BookOpen, Users, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth";

interface WalkthroughStep {
  id: string;
  title: string;
  subtitle: string;
  route?: string;
  mimoImg: string;
  mimoLine: string;
  icon: typeof Timer;
  accent: string;
}

const STEPS: WalkthroughStep[] = [
  {
    id: "focus",
    title: "Focus Sanctuary",
    subtitle: "Lock in with smart Pomodoro timers, ambient study audio, and your study companion.",
    route: "/focus",
    mimoImg: "/assets/mascot/mimo_chai.jpg",
    mimoLine: "Grab a chai and start a timer—I'll guard your streak!",
    icon: Timer,
    accent: "from-amber-500/20 to-brand/20 text-brand",
  },
  {
    id: "hub",
    title: "Exam Hub & CBT Mocks",
    subtitle: "Practice official PYQs, full-length CBT mocks, and NCERT-ordered chapter drills.",
    route: "/hub",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
    mimoLine: "JEE, NEET, GATE, UPSC & more—all organized chapter by chapter.",
    icon: BookOpen,
    accent: "from-cyan-500/20 to-blue-500/20 text-cyan-600 dark:text-cyan-400",
  },
  {
    id: "circles",
    title: "Live Study Circles",
    subtitle: "Study alongside peers in real-time halls, share progress, and climb the leaderboard.",
    route: "/circles",
    mimoImg: "/assets/mascot/mimo_excited.jpg",
    mimoLine: "Studying together makes hard days way easier!",
    icon: Users,
    accent: "from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "support",
    title: "2-Tap Smart Help",
    subtitle: "Hit any snag? Tap the Help (?) icon in the top bar—pick a category and we handle the rest.",
    mimoImg: "/assets/mascot/mimo_welcome.jpg",
    mimoLine: "No long forms! Just 2 taps and our team gets the exact context.",
    icon: LifeBuoy,
    accent: "from-violet-500/20 to-brand/20 text-violet-600 dark:text-violet-400",
  },
];

export function startMimoWalkthrough() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sparkx:start-walkthrough"));
  }
}

export function AppWalkthrough() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const handler = () => {
      setIndex(0);
      setOpen(true);
    };
    window.addEventListener("sparkx:start-walkthrough", handler);
    return () => window.removeEventListener("sparkx:start-walkthrough", handler);
  }, []);

  const close = () => {
    setOpen(false);
    if (user?.id) {
      try {
        localStorage.setItem(`sparkx_walkthrough_done_${user.id}`, "true");
      } catch {}
    }
  };

  if (!open) return null;

  const current = STEPS[index];
  const Icon = current.icon;
  const isLast = index === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      close();
      return;
    }
    setIndex((i) => i + 1);
  };

  const handleVisit = () => {
    if (current.route) {
      void navigate({ to: current.route as any });
    }
    close();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl border border-border/80 bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-brand">
            <Sparkles className="size-3" />
            Quick Tour · {index + 1}/{STEPS.length}
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
            aria-label="Skip walkthrough"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Mimo mascot + speech bubble */}
        <div className="flex items-center gap-3.5 rounded-2xl bg-muted/40 p-3.5 border border-border/50">
          <div className="relative size-16 shrink-0 rounded-2xl overflow-hidden border-2 border-brand/30 shadow-md bg-cream">
            <img
              src={current.mimoImg}
              alt="Mimo the Study SparkX Cat"
              className="size-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-wider text-brand">
              Mimo · Brand Ambassador
            </p>
            <p className="mt-0.5 text-xs font-semibold text-foreground/90 leading-snug">
              "{current.mimoLine}"
            </p>
          </div>
        </div>

        {/* Feature card */}
        <div className="space-y-2.5 text-center px-2">
          <div className={`mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br ${current.accent}`}>
            <Icon className="size-6" />
          </div>
          <h3 className="font-display text-xl font-black text-foreground">
            {current.title}
          </h3>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">
            {current.subtitle}
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5">
          {STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === index ? "w-6 bg-brand" : "w-2 bg-muted-foreground/25 hover:bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={close}
            className="rounded-xl text-xs font-bold text-muted-foreground"
          >
            Skip tour
          </Button>
          <div className="flex items-center gap-2">
            {current.route && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleVisit}
                className="rounded-xl text-xs font-bold"
              >
                Open {current.title.split(" ")[0]}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={handleNext}
              className="rounded-xl bg-brand px-5 text-xs font-black text-white hover:bg-brand/90"
            >
              {isLast ? "Let's Go! 🎉" : (
                <>
                  Next <ArrowRight className="ml-1 size-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
