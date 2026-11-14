import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  ChevronRight,
  Flame,
  Ghost,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  TimerReset,
  Trophy,
  Zap,
} from "lucide-react";
import { useUser } from "@/lib/auth";
import { captureReferralFromUrl } from "@/lib/referrals";
import { Brand } from "@/components/Brand";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";

/* ── Six Flagship Pillars ── */
const flagshipPillars = [
  {
    icon: TimerReset,
    title: "Smart Focus Timer",
    tag: "DEEP WORK RHYTHM",
    copy: "Configurable pomodoro intervals, ambient focus audio, and streak syncing. Lock your mind into pure flow state with zero friction.",
    badge: "Flow Engine",
    color: "from-brand/20 to-orange-500/20 text-brand border-brand/30",
  },
  {
    icon: Ghost,
    title: "Ghost Peer & Study Partner",
    tag: "NEVER STUDY ALONE",
    copy: "Study accountability reimagined. Replay real focus rhythms of top students alongside you as a virtual desk rival to shatter procrastination.",
    badge: "Accountability",
    color: "from-violet-500/20 to-cyan-500/20 text-violet-500 border-violet-500/30",
  },
  {
    icon: Brain,
    title: "24/7 Spark AI Assistant",
    tag: "INSTANT STUDY CLARITY",
    copy: "Stuck on a tricky problem, formula derivation, or concept? Spark AI provides step-by-step breakdowns, explanations, and custom drill questions.",
    badge: "AI Powered",
    color: "from-purple-500/20 to-pink-500/20 text-purple-500 border-purple-500/30",
  },
  {
    icon: Award,
    title: "48 Evolution Companions",
    tag: "GAMIFIED STUDY GRIND",
    copy: "Turn every focused study session into companion XP. Hatch mythical eggs and evolve them from trainees into God-Tier warriors like Cyber Ronin and Solar Phoenix.",
    badge: "48 Avatars",
    color: "from-emerald-500/20 to-teal-500/20 text-emerald-500 border-emerald-500/30",
  },
  {
    icon: Zap,
    title: "Exam Hub & CBT Simulators",
    tag: "PRECISION EXAM PREP",
    copy: "Engineered for JEE, NEET & competitive rankers. Access 21,300+ topic PYQs, rate chapter mastery, and simulate real 3-hour timed NTA exams.",
    badge: "21.3k PYQs",
    color: "from-amber-500/20 to-orange-500/20 text-amber-500 border-amber-500/30",
  },
  {
    icon: ShieldCheck,
    title: "100% Ad-Free Sanctuary",
    tag: "ZERO DISTRACTIONS",
    copy: "Zero banner ads, zero video interruptions, zero sponsored spam. Enter an uninterrupted deep-work chamber designed for maximum retention.",
    badge: "Pure Focus",
    color: "from-rose-500/20 to-red-500/20 text-rose-500 border-rose-500/30",
  },
];

/* ── Four Grounded Statistics ── */
const STAT_CARDS = [
  {
    glyph: "<",
    target: 25,
    decimals: 0,
    suffix: "min",
    label: "Flow Sprint Block",
    delay: "0.5s",
  },
  {
    glyph: "%",
    target: 100,
    decimals: 0,
    suffix: "%",
    label: "Ad-Free Sanctuary",
    delay: "0.58s",
  },
  {
    glyph: "*",
    target: 24,
    decimals: 0,
    suffix: "/7",
    label: "Spark AI Study Partner",
    delay: "0.66s",
  },
  {
    glyph: "#",
    target: 21.3,
    decimals: 1,
    suffix: "k",
    label: "Precision PYQs & Mocks",
    delay: "0.74s",
  },
];

export function BetaLanding() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const { dark: isDark, toggle: toggleTheme } = useTheme();

  /* ── Interactive Classic Timer State ── */
  const [demoSeconds, setDemoSeconds] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);

  /* ── Nav & UI State ── */
  const [activeNav, setActiveNav] = useState<string>("timer");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [animatedStats, setAnimatedStats] = useState<string[]>(["0min", "0%", "0/7", "0.0k"]);

  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/focus", replace: true });
  }, [user, loading, navigate]);

  // Classic timer interval countdown
  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setDemoSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  // Throttled scroll listener
  useEffect(() => {
    let ticking = false;
    function handleScroll() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const threshold = window.innerHeight * 0.45;
          const examSec = document.getElementById("exam-hub");
          const compSec = document.getElementById("companions");
          const featSec = document.getElementById("features");
          const timerSec = document.getElementById("demo-timer");

          let next = "timer";
          if (examSec && examSec.getBoundingClientRect().top <= threshold) {
            next = "exam-hub";
          } else if (compSec && compSec.getBoundingClientRect().top <= threshold) {
            next = "companions";
          } else if (featSec && featSec.getBoundingClientRect().top <= threshold) {
            next = "features";
          } else if (timerSec && timerSec.getBoundingClientRect().top <= threshold) {
            next = "timer";
          }
          setActiveNav((prev) => (prev !== next ? next : prev));
          ticking = false;
        });
        ticking = true;
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function scrollToSection(id: string) {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Stats easeOutCubic count-up
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setAnimatedStats(
        STAT_CARDS.map((stat) =>
          stat.decimals > 0
            ? `${stat.target.toFixed(stat.decimals)}${stat.suffix}`
            : `${Math.round(stat.target)}${stat.suffix}`
        )
      );
      return;
    }

    function formatVal(v: number, dec: number, suf: string) {
      return dec > 0 ? `${v.toFixed(dec)}${suf}` : `${Math.round(v)}${suf}`;
    }

    STAT_CARDS.forEach((stat, index) => {
      const duration = 1400 + index * 90;
      const delay = 450 + index * 80;

      setTimeout(() => {
        let start: number | null = null;
        function step(timestamp: number) {
          start ||= timestamp;
          const elapsed = timestamp - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const cur = eased * stat.target;

          setAnimatedStats((prev) => {
            const next = [...prev];
            next[index] = formatVal(cur, stat.decimals, stat.suffix);
            return next;
          });

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setAnimatedStats((prev) => {
              const next = [...prev];
              next[index] = formatVal(stat.target, stat.decimals, stat.suffix);
              return next;
            });
          }
        }
        requestAnimationFrame(step);
      }, delay);
    });
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    function handleResize() {
      if (window.innerWidth > 768) setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const mm = String(Math.floor(demoSeconds / 60)).padStart(2, "0");
  const ss = String(demoSeconds % 60).padStart(2, "0");

  return (
    <div className="landing-root bg-cream text-ink dark:bg-background dark:text-foreground min-h-screen relative font-sans selection:bg-brand/20 selection:text-brand overflow-x-hidden transition-colors duration-300">
      {/* ── SYMMETRICALLY CENTERED STILL BACKGROUND FOCUS CHRONOMETER ── */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[100vh] h-[100dvh] flex items-center justify-center overflow-hidden z-0"
        aria-hidden="true"
      >
        {/* Soft Ambient Theme Caustics */}
        <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[720px] h-[480px] bg-gradient-to-b from-brand/12 via-accent/10 to-transparent blur-[120px] rounded-full pointer-events-none dark:from-brand/15 dark:via-accent/10 dark:to-transparent" />
        <div className="absolute top-[45%] -left-32 w-[380px] h-[380px] bg-purple-500/8 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-[50%] -right-32 w-[380px] h-[380px] bg-mint/10 blur-[120px] rounded-full pointer-events-none" />

        {/* Static Ambient Embers */}
        <div className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-60">
          <div className="absolute top-[18%] left-[22%] size-1.5 rounded-full bg-brand/70 blur-[0.5px]" />
          <div className="absolute top-[28%] right-[24%] size-2 rounded-full bg-accent/70 blur-[0.5px]" />
          <div className="absolute top-[65%] left-[16%] size-1.5 rounded-full bg-amber-400/60" />
          <div className="absolute top-[72%] right-[18%] size-2 rounded-full bg-mint/60 blur-[0.5px]" />
          <div className="absolute top-[38%] left-[9%] size-1 rounded-full bg-brand/50" />
          <div className="absolute top-[52%] right-[11%] size-1.5 rounded-full bg-purple-400/60" />
        </div>

        {/* Exactly Centered Symmetrical Focus Chronometer */}
        <div className="relative mx-auto flex items-center justify-center size-[clamp(340px,50vw,560px)]">
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-brand/15 via-accent/10 to-mint/10 blur-3xl opacity-60 dark:opacity-50" />

          <svg viewBox="0 0 400 400" className="relative size-full">
            <defs>
              <linearGradient id="themeChronoTrack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.85" />
                <stop offset="50%" stopColor="var(--accent)" stopOpacity="0.75" />
                <stop offset="100%" stopColor="var(--mint)" stopOpacity="0.7" />
              </linearGradient>
            </defs>

            <circle cx="200" cy="200" r="192" fill="none" stroke="currentColor" strokeOpacity="0.10" strokeWidth="1" className="dark:stroke-white/10" />
            
            {Array.from({ length: 60 }).map((_, i) => {
              const angle = (i * 6 * Math.PI) / 180;
              const isMajor = i % 5 === 0;
              const r1 = isMajor ? 178 : 184;
              const r2 = 190;
              const x1 = 200 + r1 * Math.sin(angle);
              const y1 = 200 - r1 * Math.cos(angle);
              const x2 = 200 + r2 * Math.sin(angle);
              const y2 = 200 - r2 * Math.cos(angle);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isMajor ? "var(--brand)" : "currentColor"}
                  strokeOpacity={isMajor ? 0.65 : 0.15}
                  strokeWidth={isMajor ? 1.8 : 1}
                  className={isMajor ? "" : "dark:stroke-white/15"}
                />
              );
            })}

            <circle
              cx="200"
              cy="200"
              r="170"
              fill="none"
              stroke="url(#themeChronoTrack)"
              strokeWidth="2.5"
              strokeDasharray="180 360"
              strokeLinecap="round"
              style={{ transformOrigin: "200px 200px" }}
            />

            <circle
              cx="200"
              cy="200"
              r="158"
              className="fill-foreground/[0.03] dark:fill-card/60 stroke-foreground/10 dark:stroke-white/10"
              strokeWidth="1"
            />

            <circle cx="200" cy="200" r="125" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="3 6" className="dark:stroke-white/10" />
            <circle cx="200" cy="200" r="92" fill="none" stroke="var(--brand)" strokeOpacity="0.22" strokeWidth="1.2" />

            <circle cx="200" cy="42" r="3.5" fill="var(--brand)" />
            <circle cx="358" cy="200" r="3.5" fill="var(--accent)" />
            <circle cx="200" cy="358" r="3.5" fill="var(--mint)" />
            <circle cx="42" cy="200" r="3.5" fill="#a855f7" />

            <text
              x="200"
              y="208"
              textAnchor="middle"
              className="fill-foreground/[0.06] dark:fill-white/[0.06]"
              fontSize="34"
              fontWeight="900"
              letterSpacing="2"
              fontFamily='"BubbledotICG-FinePos", "Geist Pixel Circle", monospace'
            >
              25:00
            </text>

            <text
              x="200"
              y="228"
              textAnchor="middle"
              className="fill-brand/20 dark:fill-brand/20"
              fontSize="9"
              fontWeight="800"
              letterSpacing="3"
            >
              FLOW CORE
            </text>
          </svg>
        </div>

        <div className="absolute inset-0 bg-radial-[circle_at_50%_45%] from-transparent via-background/30 to-background/85 pointer-events-none" />
      </div>

      {/* ── Viewport 1: Iconic Screen (Header + Hero + Stats) ── */}
      <div className="relative z-10 flex flex-col items-center justify-between min-h-[100vh] min-h-[100dvh] px-4 sm:px-8 py-5">
        {/* 1) Sticky Floating Header */}
        <header
          className="flex items-center justify-between max-w-6xl w-full gap-4 shrink-0 z-20"
          style={{ animation: "slideDown 0.7s cubic-bezier(0.22, 1, 0.36, 1) both" }}
        >
          <div className="shrink-0">
            <Brand />
          </div>

          <nav
            className="hidden md:flex items-center justify-between bg-card/85 dark:bg-card/70 border border-border/70 dark:border-white/10 h-12 max-w-[480px] flex-1 px-3.5 rounded-full shadow-sm backdrop-blur-xl"
            aria-label="Main Navigation"
          >
            <button
              type="button"
              onClick={() => scrollToSection("demo-timer")}
              className={`relative px-3 py-1.5 font-bold text-xs tracking-wide transition-opacity ${
                activeNav === "timer" ? "text-foreground opacity-100" : "text-muted-foreground opacity-70 hover:opacity-100"
              }`}
            >
              Live Timer
              {activeNav === "timer" && (
                <span
                  className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-brand shadow-[-5px_0_0_var(--brand),5px_0_0_var(--brand)]"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className={`relative px-3 py-1.5 font-bold text-xs tracking-wide transition-opacity ${
                activeNav === "features" ? "text-foreground opacity-100" : "text-muted-foreground opacity-70 hover:opacity-100"
              }`}
            >
              Features
              {activeNav === "features" && (
                <span
                  className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-brand shadow-[-5px_0_0_var(--brand),5px_0_0_var(--brand)]"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection("companions")}
              className={`relative px-3 py-1.5 font-bold text-xs tracking-wide transition-opacity ${
                activeNav === "companions" ? "text-foreground opacity-100" : "text-muted-foreground opacity-70 hover:opacity-100"
              }`}
            >
              Companions
              {activeNav === "companions" && (
                <span
                  className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-brand shadow-[-5px_0_0_var(--brand),5px_0_0_var(--brand)]"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection("exam-hub")}
              className={`relative px-3 py-1.5 font-bold text-xs tracking-wide transition-opacity ${
                activeNav === "exam-hub" ? "text-foreground opacity-100" : "text-muted-foreground opacity-70 hover:opacity-100"
              }`}
            >
              Exam Hub
              {activeNav === "exam-hub" && (
                <span
                  className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-brand shadow-[-5px_0_0_var(--brand),5px_0_0_var(--brand)]"
                  aria-hidden="true"
                />
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button
              asChild
              size="sm"
              className="hidden sm:inline-flex items-center justify-center bg-brand text-brand-foreground hover:brightness-110 h-10 px-5 rounded-full font-extrabold text-xs shadow-sm transition active:scale-95"
            >
              <Link to={user ? "/focus" : "/auth"}>
                {user ? "Enter Sanctuary" : "Sign In"}
              </Link>
            </Button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="grid size-10 place-items-center rounded-full bg-card border border-border/80 text-foreground transition active:scale-90 shadow-sm hover:border-brand/50 hover:bg-muted"
            >
              {isDark ? (
                <Sun className="size-4.5 text-amber-400 fill-amber-400 transition-transform hover:rotate-45" />
              ) : (
                <Moon className="size-4.5 text-foreground fill-foreground transition-transform hover:-rotate-12" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden size-10 rounded-full bg-card border border-border shadow-sm flex flex-col items-center justify-center gap-1.5 transition active:scale-90"
              aria-label="Toggle navigation menu"
            >
              <span className={`w-4 h-0.5 rounded-sm bg-foreground transition-all duration-200 ${mobileMenuOpen ? "translate-y-[6px] rotate-45" : ""}`} />
              <span className={`w-4 h-0.5 rounded-sm bg-foreground transition-all duration-200 ${mobileMenuOpen ? "opacity-0" : ""}`} />
              <span className={`w-4 h-0.5 rounded-sm bg-foreground transition-all duration-200 ${mobileMenuOpen ? "-translate-y-[6px] -rotate-45" : ""}`} />
            </button>
          </div>
        </header>

        {/* 2) Hero (Center) */}
        <main className="flex-1 flex flex-col items-center justify-center text-center max-w-[920px] w-full my-auto z-10 py-6">
          <div
            className="inline-flex items-center mb-[clamp(16px,2.5vh,26px)] select-none"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.05s",
            }}
          >
            <div className="inline-flex items-center">
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-brand/40 p-[4px] grid place-items-center shrink-0 z-10 transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Study Streak Active"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand to-amber-500 grid place-items-center">
                  <Flame className="size-4 text-white fill-white" />
                </div>
              </div>

              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-violet-500/40 p-[4px] grid place-items-center shrink-0 z-20 -ml-[clamp(14px,1.8vw,16px)] transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Exam Prep Aspirant"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-violet-600 to-indigo-500 grid place-items-center">
                  <Zap className="size-4 text-white fill-white" />
                </div>
              </div>

              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-emerald-500/40 p-[4px] grid place-items-center shrink-0 z-30 -ml-[clamp(14px,1.8vw,16px)] transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Deep Work Companion"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 grid place-items-center">
                  <Brain className="size-4 text-white" />
                </div>
              </div>
            </div>

            <div className="h-[clamp(36px,4.5vw,42px)] max-[420px]:h-[34px] bg-card/90 border border-border/80 backdrop-blur-xl rounded-full -ml-[clamp(14px,1.8vw,16px)] pl-[clamp(20px,2.5vw,24px)] pr-[clamp(16px,2vw,20px)] inline-flex items-center text-foreground/80 text-[clamp(12px,1.4vw,13.5px)] max-[420px]:text-[12px] font-semibold whitespace-nowrap shadow-sm">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Trusted by Students</span>
              </span>
            </div>
          </div>

          <h1
            className="text-foreground text-[clamp(26px,6.5vw,84px)] tracking-[-0.04em] max-[720px]:tracking-[-0.06em] max-[420px]:tracking-[-0.07em] leading-[1.08] max-[720px]:leading-[1.04] whitespace-normal sm:whitespace-nowrap overflow-hidden m-0 select-none"
            style={{ fontFamily: '"BubbledotICG-FinePos", "Geist Pixel Circle", monospace' }}
          >
            <span
              className="block opacity-0"
              style={{
                animation: "headlineFade 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                animationDelay: "0.12s",
              }}
            >
              MAKE FOCUS FEEL
            </span>
            <span
              className="block opacity-0 bg-gradient-to-r from-brand via-amber-500 to-accent bg-clip-text text-transparent"
              style={{
                animation: "headlineFade 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                animationDelay: "0.28s",
              }}
            >
              REWARDING
            </span>
          </h1>

          <p
            className="max-w-[min(540px,94%)] text-muted-foreground text-[clamp(14px,1.6vw,17px)] leading-[1.58] font-medium my-[clamp(14px,2vh,22px)] mx-auto"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.26s",
            }}
          >
            Plan your session. Start the timer. Study alongside virtual ghost peers, 24/7 AI assistance,
            and 48 mythical companions that evolve with every minute you focus.
          </p>

          <div
            className="flex flex-wrap items-center justify-center gap-3 mt-1"
            style={{
              animation: "revealPulse 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.38s",
            }}
          >
            <Button
              asChild
              size="lg"
              className="landing-cta h-13 rounded-full bg-brand text-brand-foreground hover:brightness-110 px-8 text-sm sm:text-base font-extrabold shadow-lg hover:shadow-brand/25 hover:-translate-y-0.5 transition-all active:scale-95"
            >
              <Link to="/auth" className="flex items-center gap-2">
                <span>Start Studying Free</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            <button
              type="button"
              onClick={() => scrollToSection("demo-timer")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-card text-foreground hover:bg-muted border border-border/80 backdrop-blur-xl transition hover:-translate-y-0.5 active:scale-95 shadow-sm"
            >
              <TimerReset className="size-4 text-brand" />
              <span>Test Drive Timer ↓</span>
            </button>
          </div>
        </main>

        {/* 3) Stats Footer */}
        <footer className="w-full max-w-5xl shrink-0 z-10 mx-auto pt-4">
          <div className="grid grid-cols-4 max-[720px]:grid-cols-2 gap-[clamp(12px,2vw,24px)] w-full">
            {STAT_CARDS.map((stat, i) => (
              <div
                key={stat.label}
                className="flex flex-col items-center text-center gap-1 select-none"
                style={{
                  animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                  animationDelay: stat.delay,
                }}
              >
                <div
                  className="text-brand text-[clamp(22px,3vw,33px)] leading-none"
                  style={{ fontFamily: '"BubbledotICG-FinePos", "Geist Pixel Circle", monospace' }}
                  aria-hidden="true"
                >
                  {stat.glyph}
                </div>
                <div className="text-foreground text-[clamp(18px,2.2vw,26px)] font-black tracking-[-0.025em] tabular-nums leading-tight font-sans">
                  {animatedStats[i]}
                </div>
                <div className="text-muted-foreground text-[clamp(11px,1.2vw,12.5px)] font-bold">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </footer>
      </div>

      {/* ── Mobile Navigation Sheet ── */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex flex-col items-center"
          style={{ animation: "overlayIn 0.28s ease forwards" }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[min(440px,calc(100vw-32px))] mt-[clamp(70px,12vh,90px)] bg-card rounded-[28px] p-[22px_18px_20px] border border-border shadow-2xl"
            style={{ animation: "menuIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-1.5 text-center font-sans">
              <button
                type="button"
                onClick={() => scrollToSection("demo-timer")}
                className="py-3 px-4 font-bold text-[15px] text-foreground rounded-xl hover:bg-muted text-left flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <TimerReset className="size-4 text-brand" />
                  <span>Live Timer Demo</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="py-3 px-4 font-bold text-[15px] text-foreground rounded-xl hover:bg-muted text-left flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4 text-amber-500" />
                  <span>Six Flagship Pillars</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("companions")}
                className="py-3 px-4 font-bold text-[15px] text-foreground rounded-xl hover:bg-muted text-left flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Award className="size-4 text-emerald-500" />
                  <span>48 Evolution Companions</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("exam-hub")}
                className="py-3 px-4 font-bold text-[15px] text-foreground rounded-xl hover:bg-muted text-left flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Target className="size-4 text-violet-500" />
                  <span>Exam Hub (21.3k PYQs)</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="py-3 px-4 font-bold text-[15px] text-foreground rounded-xl hover:bg-muted text-left flex items-center justify-between border-t border-border/60 mt-1 pt-3"
              >
                <span className="flex items-center gap-2">
                  {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-brand" />}
                  <span>Theme: {isDark ? "Light Mode" : "Dark Mode"}</span>
                </span>
                <span className="text-xs font-bold text-muted-foreground px-2.5 py-1 rounded-full bg-muted">
                  Tap to switch
                </span>
              </button>

              <div className="pt-2">
                <Button
                  asChild
                  className="w-full h-12 rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold text-[15px] shadow-sm"
                >
                  <Link to={user ? "/focus" : "/auth"}>
                    {user ? "Enter Study Sanctuary" : "Sign In / Start Free"}
                  </Link>
                </Button>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* ── Viewport 2: CLASSIC STUDY SPARK LIVE FOCUS TIMER DEMO ── */}
      <section
        id="demo-timer"
        className="relative z-10 px-5 py-20 sm:px-8 sm:py-28 border-t border-border/80 bg-background/80 backdrop-blur-3xl overflow-hidden"
      >
        <div className="mx-auto max-w-5xl space-y-10 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/15 text-brand border border-brand/30 shadow-sm">
              <span className="size-2 rounded-full bg-brand animate-ping" />
              <span>Interactive Flow State Simulator</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              Test Drive Your First Focus Sprint.
            </h2>
            <p className="text-sm sm:text-base font-normal text-muted-foreground leading-relaxed">
              No sign-up required to test. Tap the dial to experience the flow rhythm.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -right-8 -top-8 size-32 rounded-full bg-accent/35 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-6 -left-6 size-24 rotate-12 rounded-2xl bg-mint/70 blur-2xl pointer-events-none" />

            <div className="glass-panel relative overflow-hidden rounded-[36px] border-2 border-ink bg-ink p-6 text-cream shadow-[10px_10px_0_var(--accent)] sm:p-8">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-cream/70">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Focus Sprint
                </span>
                <span className="inline-flex items-center gap-1 text-accent">
                  <Flame className="size-4 fill-accent animate-bounce" /> Keep The Streak
                </span>
              </div>

              <Button
                type="button"
                onClick={() => setRunning((value) => !value)}
                aria-label={running ? "Pause sample timer" : "Start sample timer"}
                variant="ghost"
                className="relative mx-auto mt-7 grid h-52 w-52 place-items-center rounded-full p-0 hover:bg-transparent"
              >
                {running && <span className="pulse-ring absolute inset-0 rounded-full bg-brand/35 animate-ping" />}
                <span className="relative grid size-44 place-items-center rounded-full bg-brand text-brand-foreground shadow-[0_8px_0_color-mix(in_oklab,var(--brand),var(--ink)_35%)] transition-transform duration-200 hover:scale-[1.03] active:scale-95">
                  <span>
                    <span className="block font-display text-5xl font-black tabular-nums tracking-tight">
                      {mm}:{ss}
                    </span>
                    <span className="mt-2 block text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                      {running ? "Tap to pause" : "Tap to test focus"}
                    </span>
                  </span>
                </span>
              </Button>
            </div>

            <div className="mt-8 text-center">
              <Button asChild size="lg" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-black px-8 shadow-md">
                <Link to="/auth">Start Full Focus Sprint →</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Viewport 3: THE SIX FLAGSHIP PILLARS ── */}
      <section
        id="features"
        className="relative z-10 bg-background border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/25">
                The Study Spark Arsenal
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
                Six Pillars. Zero Compromises.
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground max-w-md leading-relaxed">
              Every tool inside Study Spark is engineered to eliminate distraction, enforce personal accountability,
              and make intense study sessions fly by effortlessly.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {flagshipPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-3xl border border-border/80 bg-card p-7 space-y-4 hover:border-brand/40 transition-colors shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className={`size-13 rounded-2xl grid place-items-center font-bold border ${pillar.color}`}>
                      <Icon className="size-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
                      {pillar.badge}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black tracking-widest uppercase text-brand block">
                      {pillar.tag}
                    </span>
                    <h3 className="font-display text-xl font-black text-foreground">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm font-medium leading-relaxed text-muted-foreground">
                    {pillar.copy}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Viewport 4: 48 MYTHICAL EVOLUTION COMPANIONS PREVIEW ── */}
      <section
        id="companions"
        className="relative z-10 bg-card border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-emerald-500 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25">
              48 Avatars & Mythical Guardians
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              Evolve Your Companion With Every Minute.
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">
              Hatch Trainees, evolve them through Adept and Master tiers, and ascend into God-Tier warriors.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {[
              { name: "Solar Phoenix Emperor", tier: "God Tier", color: "from-amber-500/20 to-orange-500/20 text-amber-500 border-amber-500/30" },
              { name: "Cybernetic Ronin", tier: "God Tier", color: "from-cyan-500/20 to-blue-500/20 text-cyan-500 border-cyan-500/30" },
              { name: "Obsidian Reaper", tier: "God Tier", color: "from-purple-500/20 to-pink-500/20 text-purple-500 border-purple-500/30" },
              { name: "Astral Celestial", tier: "God Tier", color: "from-emerald-500/20 to-teal-500/20 text-emerald-500 border-emerald-500/30" },
            ].map((companion) => (
              <div
                key={companion.name}
                className="rounded-2xl border border-border/70 bg-background p-5 text-center space-y-2 hover:border-brand/40 transition-colors shadow-sm"
              >
                <div className={`size-16 rounded-2xl mx-auto grid place-items-center font-black text-lg border ${companion.color}`}>
                  ⚡
                </div>
                <h4 className="font-bold text-sm text-foreground">{companion.name}</h4>
                <span className="text-[10px] font-black uppercase tracking-wider text-brand px-2 py-0.5 rounded-full bg-brand/10 inline-block">
                  {companion.tier}
                </span>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Button asChild size="lg" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold px-8 shadow-sm">
              <Link to="/auth">Hatch Your First Companion Free →</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Viewport 5: EXAM HUB & 21.3K PYQS ── */}
      <section
        id="exam-hub"
        className="relative z-10 bg-background border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-violet-500 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25">
              JEE · NEET · Competitive Ranker Engine
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              21,300+ Precision Topic PYQs.
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">
              Target micro-topics, master high-yield questions with instant step-by-step LaTeX derivations,
              and simulate full 3-hour authentic CBT test sessions.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 text-center">
            <div className="rounded-2xl border border-border bg-card p-6 space-y-2 shadow-sm">
              <BookOpenCheck className="size-8 text-brand mx-auto" />
              <h4 className="font-black text-base text-foreground">Topic-Wise PYQ Clusters</h4>
              <p className="text-xs text-muted-foreground">Drill down into specific chapters and sub-topics with zero clutter.</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 space-y-2 shadow-sm">
              <Target className="size-8 text-violet-500 mx-auto" />
              <h4 className="font-black text-base text-foreground">Authentic CBT Mocks</h4>
              <p className="text-xs text-muted-foreground">Real examination interface with timed sections and detailed analytics.</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 space-y-2 shadow-sm">
              <Brain className="size-8 text-emerald-500 mx-auto" />
              <h4 className="font-black text-base text-foreground">LaTeX Solutions & AI Hint</h4>
              <p className="text-xs text-muted-foreground">Instant derivations whenever you need a breakthrough insight.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bottom Closing Banner & Footer ── */}
      <footer className="relative z-10 bg-card border-t border-border/80 py-12 px-5 text-center text-xs text-muted-foreground space-y-2">
        <Brand />
        <p className="font-medium pt-2">Engineered for focused students and serious aspirants.</p>
        <p className="text-[11px] opacity-70">Study Partner · Smart Timer · AI Assistance · Ghost Peer · 48 Evolution Companions · 21.3k PYQs</p>
      </footer>
    </div>
  );
}
