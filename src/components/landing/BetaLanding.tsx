import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  Ghost,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TimerReset,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import { useUser } from "@/lib/auth";
import { captureReferralFromUrl } from "@/lib/referrals";
import { Brand } from "@/components/Brand";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { MathView } from "@/components/MathView";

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
    title: "48+ Cool Avatars",
    tag: "GAMIFIED STUDY GRIND",
    copy: "Choose from 48+ cool handcrafted avatars, customize your study flair, and showcase legendary characters like Cyber Ronin and Solar Phoenix.",
    badge: "48+ Avatars",
    color: "from-emerald-500/20 to-teal-500/20 text-emerald-500 border-emerald-500/30",
  },
  {
    icon: Zap,
    title: "Exam Hub & CBT Simulators",
    tag: "PRECISION EXAM PREP",
    copy: "Engineered for competitive rankers. Access 1,000+ curated high-yield topic PYQs with step-by-step LaTeX derivations and CBT test mocks.",
    badge: "1,000+ PYQs",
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
    icon: TimerReset,
    iconColor: "text-brand",
    target: 25,
    decimals: 0,
    suffix: "m",
    label: "Flow Sprint Block",
    delay: "0.45s",
  },
  {
    icon: ShieldCheck,
    iconColor: "text-emerald-500",
    target: 100,
    decimals: 0,
    suffix: "%",
    label: "Ad-Free Sanctuary",
    delay: "0.55s",
  },
  {
    icon: Brain,
    iconColor: "text-purple-500",
    target: 24,
    decimals: 0,
    suffix: "/7",
    label: "Spark AI Partner",
    delay: "0.65s",
  },
  {
    icon: Target,
    iconColor: "text-violet-500",
    target: 1000,
    decimals: 0,
    suffix: "+",
    label: "High-Yield PYQs & Mocks",
    delay: "0.75s",
  },
];

/* ── Handcrafted Real Avatar Roster ── */
const SHOWCASE_AVATARS = [
  {
    id: "flame_phoenix",
    name: "Solar Phoenix Emperor",
    category: "mythical",
    tier: "God Tier",
    tag: "Aura Flame",
    sprite: "/companions/flame_phoenix/fire1.webp",
    fallbackIcon: "🔥",
    desc: "Blazing solar guardian that radiantly burns brighter the longer your deep work streak lasts.",
  },
  {
    id: "cyber_bot",
    name: "Cybernetic Ronin",
    category: "cyber",
    tier: "God Tier",
    tag: "Neon Mecha",
    sprite: "/companions/cyber_bot/normal1.webp",
    fallbackIcon: "🤖",
    desc: "High-frequency cyber warrior armed with neon energy blades for relentless study focus.",
  },
  {
    id: "obsidian_reaper",
    name: "Obsidian Reaper",
    category: "mythical",
    tier: "God Tier",
    tag: "Dark Void",
    sprite: "/companions/obsidian_reaper/fire1.webp",
    fallbackIcon: "⚔️",
    desc: "Mystic astral phantom that shields your study sanctum from every digital interruption.",
  },
  {
    id: "mochi_cat",
    name: "Mochi Cat Scholar",
    category: "cute",
    tier: "Companion",
    tag: "Cozy Study",
    sprite: "/companions/mochi_cat/fire1.webp",
    fallbackIcon: "🐱",
    desc: "A warm, supportive kitten that curls up on your virtual desk and cheers every completed sprint.",
  },
  {
    id: "sun_wukong",
    name: "Sun Wukong Champion",
    category: "mythical",
    tier: "Legend",
    tag: "Warrior Sage",
    sprite: "/companions/sun_wukong/normal1.webp",
    fallbackIcon: "🐵",
    desc: "Unstoppable Monkey King embodying supreme mental discipline and unbreakable resolve.",
  },
  {
    id: "zen_panda",
    name: "Zen Master Panda",
    category: "cute",
    tier: "Adept",
    tag: "Mindfulness",
    sprite: "/companions/zen_panda/normal1.webp",
    fallbackIcon: "🐼",
    desc: "Calm and composed bamboo ascetic keeping your heart rate steady through intense mock tests.",
  },
  {
    id: "little_prince",
    name: "Astro Little Prince",
    category: "cute",
    tier: "Starfarer",
    tag: "Celestial",
    sprite: "/companions/little_prince/normal1.webp",
    fallbackIcon: "👑",
    desc: "Wanders across cosmic study realms to discover deep concepts and ignite curiosity.",
  },
  {
    id: "moon_cat",
    name: "Lunar Neon Cat",
    category: "cyber",
    tier: "Elite",
    tag: "Night Owl",
    sprite: "/companions/moon_cat/normal1.webp",
    fallbackIcon: "🌙",
    desc: "Glows with soothing violet bioluminescence for quiet late-night problem-solving grinds.",
  },
];

export function BetaLanding() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const { dark: isDark, toggle: toggleTheme } = useTheme();

  /* ── Interactive Timer State ── */
  const [selectedSprintMinutes, setSelectedSprintMinutes] = useState<number>(25);
  const [demoSeconds, setDemoSeconds] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);

  /* ── Ambient Audio Synth State (Web Audio API) ── */
  const [ambientAudioOn, setAmbientAudioOn] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioNode | null>(null);

  /* ── Avatar Showcase Category Filter ── */
  const [avatarCategory, setAvatarCategory] = useState<string>("all");
  const [activeAvatar, setActiveAvatar] = useState(SHOWCASE_AVATARS[0]);

  /* ── Interactive Exam Hub Sample Teaser State ── */
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState<boolean>(false);

  /* ── Nav & UI State ── */
  const [activeNav, setActiveNav] = useState<string>("timer");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [animatedStats, setAnimatedStats] = useState<string[]>(["0m", "0%", "0/7", "0+"]);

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
          return selectedSprintMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, selectedSprintMinutes]);

  function handleSelectPreset(mins: number) {
    setSelectedSprintMinutes(mins);
    setDemoSeconds(mins * 60);
    setRunning(false);
  }

  // Lightweight Web Audio Ambient Focus Synth (Soft Pink/Brown Noise)
  function toggleAmbientAudio() {
    if (ambientAudioOn) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setAmbientAudioOn(false);
    } else {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        // Generate 4 seconds of smooth pink noise buffer
        const bufferSize = ctx.sampleRate * 4;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          data[i] = (b0 + b1 + b2 + white * 0.05) * 0.11;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        // Low-pass filter for cozy gentle rain/hum texture
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(450, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 1.2);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        noise.start();
        audioSourceRef.current = noise;
        setAmbientAudioOn(true);
      } catch {
        setAmbientAudioOn(false);
      }
    }
  }

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Throttled scroll listener with scroll offset awareness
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
      const duration = 1200 + index * 90;
      const delay = 350 + index * 80;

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

  const filteredAvatars =
    avatarCategory === "all"
      ? SHOWCASE_AVATARS
      : SHOWCASE_AVATARS.filter((a) => a.category === avatarCategory);

  return (
    <div className="landing-root bg-cream text-ink dark:bg-background dark:text-foreground min-h-screen relative font-sans selection:bg-brand/20 selection:text-brand overflow-x-hidden transition-colors duration-300">
      {/* ── LOW-OVERHEAD AMBIENT LIGHTING (60fps Optimized, Zero Blur Stacking) ── */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[100vh] h-[100dvh] flex items-center justify-center overflow-hidden z-0"
        aria-hidden="true"
      >
        <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[680px] h-[440px] bg-gradient-to-b from-brand/12 via-accent/8 to-transparent rounded-full blur-2xl pointer-events-none dark:from-brand/15 dark:via-accent/10 dark:to-transparent" />
        <div className="absolute top-[35%] -left-20 w-[300px] h-[300px] bg-purple-500/8 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-[40%] -right-20 w-[300px] h-[300px] bg-mint/10 rounded-full blur-2xl pointer-events-none" />

        {/* Ambient Subtle Focus Chronometer */}
        <div className="relative mx-auto flex items-center justify-center size-[clamp(320px,46vw,500px)] opacity-20 dark:opacity-15 pointer-events-none select-none">
          <svg viewBox="0 0 400 400" className="relative size-full">
            <defs>
              <linearGradient id="themeChronoTrack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.85" />
                <stop offset="50%" stopColor="var(--accent)" stopOpacity="0.75" />
                <stop offset="100%" stopColor="var(--mint)" stopOpacity="0.7" />
              </linearGradient>
            </defs>

            <circle cx="200" cy="200" r="192" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" className="dark:stroke-white/10" />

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
                  strokeOpacity={isMajor ? 0.6 : 0.12}
                  strokeWidth={isMajor ? 1.6 : 1}
                  className={isMajor ? "" : "dark:stroke-white/10"}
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
              className="fill-foreground/[0.02] dark:fill-card/50 stroke-foreground/10 dark:stroke-white/10"
              strokeWidth="1"
            />
            <circle cx="200" cy="200" r="125" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="3 6" className="dark:stroke-white/10" />
            <circle cx="200" cy="200" r="92" fill="none" stroke="var(--brand)" strokeOpacity="0.2" strokeWidth="1.2" />

            <circle cx="200" cy="42" r="3.5" fill="var(--brand)" />
            <circle cx="358" cy="200" r="3.5" fill="var(--accent)" />
            <circle cx="200" cy="358" r="3.5" fill="var(--mint)" />
            <circle cx="42" cy="200" r="3.5" fill="#a855f7" />
          </svg>
        </div>

        <div className="absolute inset-0 bg-radial-[circle_at_50%_45%] from-transparent via-background/25 to-background/90 pointer-events-none" />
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
            className="hidden md:flex items-center justify-between bg-card/80 dark:bg-card/60 border border-border/70 dark:border-white/10 h-12 max-w-[480px] flex-1 px-3.5 rounded-full shadow-sm backdrop-blur-xl"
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
              48+ Avatars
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
              className="hidden sm:inline-flex items-center justify-center bg-brand text-brand-foreground hover:brightness-110 h-10 px-5 rounded-full font-black text-xs shadow-sm transition active:scale-95"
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
              className="grid size-10 place-items-center rounded-full bg-card/80 border border-border/80 text-foreground transition active:scale-90 shadow-sm hover:border-brand/50 hover:bg-muted"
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
          {/* Truth-First Live Micro-Accent Badge */}
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card/85 dark:bg-card/60 border border-border/80 dark:border-white/10 backdrop-blur-md shadow-sm mb-[clamp(14px,2.2vh,24px)] select-none hover:border-brand/40 transition-colors"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.05s",
            }}
          >
            <span className="relative flex size-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
              <Flame className="size-3.5 fill-amber-500 text-amber-500" />
              <span>100% Ad-Free Deep Work Sanctuary</span>
            </span>
            <span className="hidden sm:inline-block text-[10px] uppercase font-black text-brand bg-brand/10 px-2 py-0.5 rounded-full border border-brand/20">
              Built for Rankers
            </span>
          </div>

          {/* Native High-Impact Headline (Zero External Font Lag) */}
          <h1 className="text-foreground text-[clamp(32px,7.2vw,86px)] font-display font-black tracking-[-0.04em] leading-[1.04] max-[720px]:leading-[1.02] m-0 select-none">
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
                animationDelay: "0.26s",
              }}
            >
              REWARDING
            </span>
          </h1>

          <p
            className="max-w-[min(560px,94%)] text-muted-foreground text-[clamp(14px,1.6vw,17px)] leading-[1.58] font-medium my-[clamp(14px,2vh,22px)] mx-auto"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.26s",
            }}
          >
            Plan your session. Start the timer. Study alongside virtual ghost peers, 24/7 AI assistance,
            and 48+ cool avatars to personalize your study space.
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
              className="landing-cta h-13 rounded-full bg-brand text-brand-foreground hover:brightness-110 px-8 text-sm sm:text-base font-black shadow-lg hover:shadow-brand/25 hover:-translate-y-0.5 transition-all active:scale-95"
            >
              <Link to={user ? "/focus" : "/auth"} className="flex items-center gap-2">
                <span>{user ? "Enter Study Sanctuary" : "Start Studying Free"}</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            <button
              type="button"
              onClick={() => scrollToSection("demo-timer")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-card/80 text-foreground hover:bg-muted border border-border/80 backdrop-blur-xl transition hover:-translate-y-0.5 active:scale-95 shadow-sm"
            >
              <TimerReset className="size-4 text-brand" />
              <span>Test Drive Timer ↓</span>
            </button>
          </div>
        </main>

        {/* 3) Grounded Stats Footer with Crisp Lucide Glyphs */}
        <footer className="w-full max-w-5xl shrink-0 z-10 mx-auto pt-4">
          <div className="grid grid-cols-4 max-[720px]:grid-cols-2 gap-[clamp(12px,2vw,24px)] w-full">
            {STAT_CARDS.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex flex-col items-center text-center gap-1 select-none p-3 rounded-2xl bg-card/40 dark:bg-card/25 border border-border/50 backdrop-blur-sm"
                  style={{
                    animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                    animationDelay: stat.delay,
                  }}
                >
                  <div className={`size-8 rounded-xl grid place-items-center bg-card border border-border/60 ${stat.iconColor} shadow-xs mb-0.5`}>
                    <Icon className="size-4.5" />
                  </div>
                  <div className="text-foreground text-[clamp(18px,2.2vw,26px)] font-display font-black tracking-[-0.025em] tabular-nums leading-tight">
                    {animatedStats[i]}
                  </div>
                  <div className="text-muted-foreground text-[clamp(11px,1.2vw,12.5px)] font-bold">
                    {stat.label}
                  </div>
                </div>
              );
            })}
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
                  <span>48+ Cool Avatars</span>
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
                  <span>Exam Hub (1,000+ PYQs)</span>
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

      {/* ── Viewport 2: INTERACTIVE LIVE FOCUS SPRINT DIAL & PRESETS ── */}
      <section
        id="demo-timer"
        className="scroll-mt-20 relative z-10 px-5 py-20 sm:px-8 sm:py-28 border-t border-border/80 bg-background/80 backdrop-blur-2xl overflow-hidden"
        style={{ contentVisibility: "auto", containIntrinsicSize: "1px 750px" }}
      >
        <div className="mx-auto max-w-5xl space-y-10 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/15 text-brand border border-brand/30 shadow-sm">
              <span className="size-2 rounded-full bg-brand animate-ping" />
              <span>Interactive Flow State Simulator</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-display font-black text-foreground tracking-tight">
              Test Drive Your First Focus Sprint.
            </h2>
            <p className="text-sm sm:text-base font-normal text-muted-foreground leading-relaxed">
              No sign-up required. Choose your sprint interval, preview ambient focus sound, and tap the dial to test the flow state.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            {/* Sprint Preset Selector Pills */}
            <div className="flex items-center justify-center gap-2 mb-5">
              {[
                { mins: 25, label: "25m Pomodoro" },
                { mins: 50, label: "50m Deep Work" },
                { mins: 5, label: "5m Rest" },
              ].map((preset) => (
                <button
                  key={preset.mins}
                  type="button"
                  onClick={() => handleSelectPreset(preset.mins)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all active:scale-95 ${
                    selectedSprintMinutes === preset.mins
                      ? "bg-brand text-brand-foreground shadow-sm"
                      : "bg-card border border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              {/* Ambient Audio Synth Button */}
              <button
                type="button"
                onClick={toggleAmbientAudio}
                title={ambientAudioOn ? "Mute Ambient Noise" : "Play Gentle Focus Audio"}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 border ${
                  ambientAudioOn
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                    : "bg-card border-border/80 text-muted-foreground hover:text-foreground"
                }`}
              >
                {ambientAudioOn ? (
                  <>
                    <Volume2 className="size-3.5 animate-pulse text-emerald-500" />
                    <span className="hidden sm:inline">Audio On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="size-3.5" />
                    <span className="hidden sm:inline">Audio</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -right-8 -top-8 size-32 rounded-full bg-accent/30 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 size-24 rotate-12 rounded-2xl bg-mint/50 blur-2xl pointer-events-none" />

              <div className="glass-panel relative overflow-hidden rounded-[36px] border-2 border-ink bg-ink p-6 text-cream shadow-[10px_10px_0_var(--accent)] sm:p-8">
                <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-cream/70">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                    {selectedSprintMinutes}m Focus Sprint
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
                  <Link to={user ? "/focus" : "/auth"}>
                    {user ? "Resume Full Focus Sprint →" : "Start Full Focus Sprint →"}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Viewport 3: THE SIX FLAGSHIP PILLARS ── */}
      <section
        id="features"
        className="scroll-mt-20 relative z-10 bg-background border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
        style={{ contentVisibility: "auto", containIntrinsicSize: "1px 750px" }}
      >
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/25">
                The Study Spark Arsenal
              </span>
              <h2 className="text-3xl sm:text-5xl font-display font-black text-foreground tracking-tight">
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
                  className="rounded-3xl border border-border/80 bg-card/75 dark:bg-card/50 backdrop-blur-xl p-7 space-y-4 hover:border-brand/40 dark:hover:border-white/20 transition-all duration-300 hover:shadow-[0_0_30px_-10px_var(--brand)]"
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

      {/* ── Viewport 4: AUTHENTIC 48+ COOL AVATARS SHOWCASE (REAL SPRITES) ── */}
      <section
        id="companions"
        className="scroll-mt-20 relative z-10 bg-card/50 border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
        style={{ contentVisibility: "auto", containIntrinsicSize: "1px 750px" }}
      >
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-emerald-500 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25">
              48+ Handcrafted Study Avatars
            </span>
            <h2 className="text-3xl sm:text-5xl font-display font-black text-foreground tracking-tight">
              Express Your Style With 48+ Cool Avatars.
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">
              Equip authentic handcrafted anime champions, cyberpunk guardians, and cozy aesthetic mascots to accompany your study streak.
            </p>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {[
                { id: "all", label: "All Avatars" },
                { id: "mythical", label: "Mythical & Legends" },
                { id: "cyber", label: "Cyber & Anime" },
                { id: "cute", label: "Cozy & Aesthetic" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAvatarCategory(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all active:scale-95 ${
                    avatarCategory === tab.id
                      ? "bg-foreground text-background font-black shadow-xs"
                      : "bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid of Real Avatars with Real Sprites */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {filteredAvatars.map((companion) => {
              const isSelected = activeAvatar.id === companion.id;
              return (
                <button
                  type="button"
                  key={companion.id}
                  onClick={() => setActiveAvatar(companion)}
                  className={`rounded-2xl border p-5 text-center space-y-3 transition-all duration-200 group text-left sm:text-center ${
                    isSelected
                      ? "border-brand bg-brand/5 shadow-md scale-[1.02] ring-2 ring-brand/30"
                      : "border-border/70 bg-card/80 hover:border-brand/40 hover:bg-card shadow-xs"
                  }`}
                >
                  <div className="size-20 rounded-2xl mx-auto grid place-items-center bg-muted/40 border border-border/60 overflow-hidden relative group-hover:scale-105 transition-transform">
                    <img
                      src={companion.sprite}
                      alt={companion.name}
                      className="size-16 object-contain drop-shadow-md"
                      loading="lazy"
                      onError={(e) => {
                        // Fallback gracefully to emoji glyph if image fails
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                    <span className="text-2xl hidden" aria-hidden="true">{companion.fallbackIcon}</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-brand px-2 py-0.5 rounded-full bg-brand/10">
                        {companion.tier}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-foreground truncate">{companion.name}</h4>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                      {companion.tag}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Avatar Feature Callout */}
          <div className="rounded-2xl border border-brand/30 bg-card p-5 max-w-xl mx-auto flex items-center gap-4 shadow-sm">
            <div className="size-16 rounded-xl bg-brand/10 border border-brand/30 grid place-items-center shrink-0">
              <img
                src={activeAvatar.sprite}
                alt={activeAvatar.name}
                className="size-14 object-contain"
              />
            </div>
            <div className="space-y-0.5 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-foreground truncate">{activeAvatar.name}</h4>
                <span className="text-[10px] font-black uppercase text-brand bg-brand/10 px-2 py-0.5 rounded-full">
                  {activeAvatar.tier}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-snug">
                {activeAvatar.desc}
              </p>
            </div>
          </div>

          <div className="text-center pt-2">
            <Button asChild size="lg" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold px-8 shadow-sm">
              <Link to={user ? "/you" : "/auth"}>
                {user ? "Equip In Your Sanctuary →" : "Choose Your Avatar Free →"}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Viewport 5: EXAM HUB & 1,000+ CURATED HIGH-YIELD PYQS (INTERACTIVE TEASER) ── */}
      <section
        id="exam-hub"
        className="scroll-mt-20 relative z-10 bg-background border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
        style={{ contentVisibility: "auto", containIntrinsicSize: "1px 750px" }}
      >
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-violet-500 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25">
              Built for Rankers · Precision Exam Engine
            </span>
            <h2 className="text-3xl sm:text-5xl font-display font-black text-foreground tracking-tight">
              1,000+ Curated High-Yield PYQs.
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">
              Target high-weightage chapters, master instant step-by-step LaTeX derivations,
              and test drive real CBT examination mocks.
            </p>
          </div>

          {/* Interactive Live Question Teaser Card */}
          <div className="max-w-2xl mx-auto rounded-3xl border border-violet-500/30 bg-card/90 backdrop-blur-xl p-6 sm:p-8 space-y-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                  JEE Main · Physics
                </span>
                <span className="text-xs font-bold text-muted-foreground">Geometrical Optics</span>
              </div>
              <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                <span className="size-2 rounded-full bg-emerald-500" />
                Live Demo
              </span>
            </div>

            {/* Question Text with KaTeX */}
            <div className="space-y-2 text-foreground text-sm sm:text-base font-semibold leading-relaxed">
              <p>
                A convex lens has power <span className="font-mono text-brand font-bold">+5 D</span>. A real object is placed at distance <span className="font-mono text-brand font-bold">u = 30 cm</span> from the lens. What is the image distance <span className="font-mono text-brand font-bold">v</span> and its nature?
              </p>
            </div>

            {/* 4 Clickable Options */}
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { id: "A", text: "v = 60 cm, Real & Inverted", isCorrect: true },
                { id: "B", text: "v = 30 cm, Virtual & Erect", isCorrect: false },
                { id: "C", text: "v = 15 cm, Real & Diminished", isCorrect: false },
                { id: "D", text: "v = 45 cm, Virtual", isCorrect: false },
              ].map((opt) => {
                const isPicked = selectedOption === opt.id;
                const isRight = opt.isCorrect;

                let optClass = "border-border/70 bg-card/60 hover:bg-muted text-foreground";
                if (selectedOption) {
                  if (isRight) {
                    optClass = "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold";
                  } else if (isPicked) {
                    optClass = "border-red-500 bg-red-500/10 text-red-500 font-bold";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedOption(opt.id);
                      setShowSolution(true);
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-all duration-200 active:scale-98 ${optClass}`}
                  >
                    <span className="size-6 rounded-lg grid place-items-center font-black text-xs bg-muted shrink-0">
                      {opt.id}
                    </span>
                    <span className="flex-1">{opt.text}</span>
                    {selectedOption && isRight && <Check className="size-4 text-emerald-500 shrink-0" />}
                    {selectedOption && isPicked && !isRight && <XCircle className="size-4 text-red-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Step-by-Step LaTeX Derivation Box (Revealed upon click) */}
            {showSolution && (
              <div className="rounded-2xl bg-muted/40 border border-emerald-500/30 p-5 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center justify-between text-xs font-black uppercase text-emerald-600 dark:text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4" />
                    Correct Answer: Option (A)
                  </span>
                  <span>Instant Step-by-Step Derivation</span>
                </div>

                <div className="text-xs sm:text-sm text-foreground/90 space-y-2 leading-relaxed">
                  <p>1. Focal length from lens power:</p>
                  <MathView text="f = \frac{1}{\mathrm{P}} = \frac{1}{5}\,\mathrm{m} = 20\,\mathrm{cm}" />

                  <p className="pt-1">2. Lens formula using Cartesian sign convention ($u = -30\,\mathrm{cm}$, $f = +20\,\mathrm{cm}$):</p>
                  <MathView text="\frac{1}{f} = \frac{1}{v} - \frac{1}{u} \implies \frac{1}{20} = \frac{1}{v} - \frac{1}{-30}" />

                  <p className="pt-1">3. Solve for $v$:</p>
                  <MathView text="\frac{1}{v} = \frac{1}{20} - \frac{1}{30} = \frac{3 - 2}{60} = \frac{1}{60} \implies v = +60\,\mathrm{cm}" />

                  <p className="pt-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                    Since $v &gt; 0$, the image is formed on the other side of the lens and is real and inverted.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-6 text-center">
            <div className="rounded-2xl border border-border bg-card p-6 space-y-2 shadow-sm">
              <BookOpenCheck className="size-8 text-brand mx-auto" />
              <h4 className="font-black text-base text-foreground">Topic-Wise PYQ Clusters</h4>
              <p className="text-xs text-muted-foreground">Drill down into specific chapters and high-yield questions with zero clutter.</p>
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
        <p className="text-[11px] opacity-70">Study Partner · Smart Timer · AI Assistance · Ghost Peer · 48+ Cool Avatars · 1,000+ PYQs</p>
      </footer>
    </div>
  );
}
