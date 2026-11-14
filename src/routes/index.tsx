import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  TimerReset,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useUser } from "@/lib/auth";
import { captureReferralFromUrl } from "@/lib/referrals";
import { Brand } from "@/components/Brand";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://db.onlinewebfonts.com/c/8cb707a9b8a73f8a7403336b861c3074?family=BubbledotICG-FinePos",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
      },
    ],
    meta: [
      { title: "Study Spark — Your Ultimate Study Partner & Deep Work Sanctuary" },
      {
        name: "description",
        content:
          "Level up your study routine with smart focus timers, 24/7 AI assistance, ghost study peers, 48 mythical evolving companions, and authentic exam prep.",
      },
      { property: "og:title", content: "Study Spark — Your Ultimate Study Partner & Deep Work Sanctuary" },
      {
        property: "og:description",
        content: "Smart focus timer, ghost study peer, AI study assistant, 48 evolving companions, and 100% ad-free focus halls.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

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

/* ── 4 Companion Stages Showcase ── */
const companionStages = [
  {
    stage: "Stage 01 · Egg",
    name: "Obsidian & Phoenix Eggs",
    tier: "Genesis Hatchling",
    xp: "0 - 5 Focus Hrs",
    desc: "Mysterious dormant relics pulsing with cosmic embers. Cracks form as you log your first 5 focus hours.",
    gradient: "from-amber-500/15 via-brand/5 to-transparent",
    border: "border-amber-500/30",
    badge: "Level 1",
  },
  {
    stage: "Stage 02 · Trainee",
    name: "Focus Blade & Lumen Scholar",
    tier: "Apprentice",
    xp: "5 - 25 Focus Hrs",
    desc: "Equipped with trainee blades and sacred parchment. Dedicated to building foundational study consistency.",
    gradient: "from-emerald-500/15 via-teal-500/5 to-transparent",
    border: "border-emerald-500/30",
    badge: "Level 10",
  },
  {
    stage: "Stage 03 · Warrior",
    name: "Arcane Mage & Excalibur Knight",
    tier: "Mastery",
    xp: "25 - 100 Focus Hrs",
    desc: "Harnessing spellfire and tempered steel shields. For students mastering multi-hour deep work sprints.",
    gradient: "from-violet-500/15 via-indigo-500/5 to-transparent",
    border: "border-violet-500/30",
    badge: "Level 25",
  },
  {
    stage: "Stage 04 · God-Tier",
    name: "Cyber Ronin & Solar Phoenix",
    tier: "Celestial Ranker",
    xp: "100+ Focus Hrs",
    desc: "Wreathed in divine cybernetic flames. Reserved exclusively for legendary focus marathons.",
    gradient: "from-rose-500/15 via-amber-500/5 to-transparent",
    border: "border-rose-500/30",
    badge: "Level 50 (Apex)",
  },
];

/* ── 4-Step Repeatable Study Loop ── */
const studyLoopSteps = [
  {
    step: "01",
    title: "Start Your Timer",
    copy: "Choose your focus interval, select a chapter or subject, and enter the deep work sanctuary.",
    icon: TimerReset,
  },
  {
    step: "02",
    title: "Study with AI & Ghost Peer",
    copy: "Let your virtual desk rival keep you on track while Spark AI stands ready for instant conceptual doubts.",
    icon: Ghost,
  },
  {
    step: "03",
    title: "Practice Precision PYQs",
    copy: "Solve high-yield topic clusters with instant step-by-step derivations and full CBT mocks.",
    icon: Target,
  },
  {
    step: "04",
    title: "Evolve & Level Up",
    copy: "Watch your study companion evolve as your logged hours turn into badges, ranks, and streak multiplier rewards.",
    icon: Trophy,
  },
];

/* ── 4 Stat Cards for Hero Footer ── */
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

/* ── Ambient Sound Synthesizer via Web Audio API (Strictly On-Demand & Instantly Disposed) ── */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioNode | null = null;
  private gainNode: GainNode | null = null;

  start(type: "rain" | "lofi" | "whitenoise") {
    this.stop();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.setValueAtTime(0.01, this.ctx.currentTime);
      this.gainNode.gain.exponentialRampToValueAtTime(0.18, this.ctx.currentTime + 1.2);
      this.gainNode.connect(this.ctx.destination);

      if (type === "whitenoise" || type === "rain") {
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99 * b0 + white * 0.05;
          b1 = 0.95 * b1 + white * 0.1;
          b2 = 0.85 * b2 + white * 0.15;
          output[i] = (b0 + b1 + b2) * (type === "rain" ? 0.35 : 0.25);
        }
        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        if (type === "rain") {
          const filter = this.ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(650, this.ctx.currentTime);
          whiteNoise.connect(filter);
          filter.connect(this.gainNode);
        } else {
          whiteNoise.connect(this.gainNode);
        }
        whiteNoise.start(0);
        this.noiseNode = whiteNoise;
      } else if (type === "lofi") {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(196, this.ctx.currentTime);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(206, this.ctx.currentTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(450, this.ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(this.gainNode);

        osc1.start();
        osc2.start();
        this.noiseNode = osc1;
      }
    } catch {
      // Graceful fallback
    }
  }

  stop() {
    try {
      if (this.gainNode && this.ctx) {
        this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, this.ctx.currentTime);
        this.gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.3);
      }
      if (this.ctx && this.ctx.state !== "closed") {
        void this.ctx.close();
      }
    } catch {}
    this.ctx = null;
    this.noiseNode = null;
    this.gainNode = null;
  }
}

const ambientAudio = new AmbientAudioEngine();

function Landing() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const { dark: isDark, toggle: toggleTheme } = useTheme();

  /* ── Interactive Timer State ── */
  const [selectedDuration, setSelectedDuration] = useState<number>(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [activeSound, setActiveSound] = useState<"rain" | "lofi" | "whitenoise" | "off">("rain");
  const [sparksAccumulated, setSparksAccumulated] = useState<number>(10);
  const [companionXp, setCompanionXp] = useState<number>(42);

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

  // Throttled scroll listener: only triggers state updates when crossing section boundaries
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

  // Timer interval countdown
  useEffect(() => {
    if (!isTimerRunning) {
      ambientAudio.stop();
      return;
    }

    if (activeSound !== "off") {
      ambientAudio.start(activeSound);
    }

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          ambientAudio.stop();
          return selectedDuration;
        }
        return prev - 1;
      });

      setSparksAccumulated((prev) => (Math.random() > 0.6 ? prev + 1 : prev));
      setCompanionXp((prev) => (prev < 100 ? prev + 0.2 : 40));
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [isTimerRunning, selectedDuration, activeSound]);

  function setTimerMode(mins: number) {
    setSelectedDuration(mins * 60);
    setSecondsLeft(mins * 60);
    setIsTimerRunning(false);
    ambientAudio.stop();
  }

  function toggleTimer() {
    setIsTimerRunning((prev) => !prev);
  }

  function resetTimer() {
    setIsTimerRunning(false);
    setSecondsLeft(selectedDuration);
    ambientAudio.stop();
  }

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

    function formatVal(val: number, decimals: number, suffix: string) {
      return (decimals === 0 ? Math.round(val).toString() : val.toFixed(decimals)) + suffix;
    }

    if (prefersReduced) {
      setAnimatedStats(STAT_CARDS.map((s) => formatVal(s.target, s.decimals, s.suffix)));
      return;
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

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progressRatio = (selectedDuration - secondsLeft) / selectedDuration;
  const strokeDashoffset = 565.48 * (1 - progressRatio);

  return (
    <div className="landing-root bg-cream text-ink dark:bg-background dark:text-foreground min-h-screen relative font-sans selection:bg-brand/20 selection:text-brand overflow-x-hidden transition-colors duration-300">
      {/* ── SYMMETRICALLY CENTERED STILL BACKGROUND FOCUS CHRONOMETER (ZERO CPU / ZERO GPU FORCE) ── */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[100vh] h-[100dvh] flex items-center justify-center overflow-hidden z-0"
        aria-hidden="true"
      >
        {/* Soft Ambient Theme Caustics (Warm coral, sunny amber & mint jade) */}
        <div className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[760px] h-[520px] bg-gradient-to-tr from-brand/28 via-amber-400/25 to-mint/20 blur-[110px] rounded-full pointer-events-none dark:from-brand/15 dark:via-accent/12 dark:to-mint/10" />
        <div className="absolute top-[42%] -left-28 w-[400px] h-[400px] bg-purple-500/15 blur-[120px] rounded-full pointer-events-none dark:bg-purple-500/8" />
        <div className="absolute top-[48%] -right-28 w-[400px] h-[400px] bg-mint/25 blur-[120px] rounded-full pointer-events-none dark:bg-mint/10" />

        {/* Static Ambient Embers (Pure CSS hardware-cached dots, 0% CPU consumption) */}
        <div className="absolute inset-0 pointer-events-none opacity-55 dark:opacity-65">
          <div className="absolute top-[18%] left-[22%] size-1.5 rounded-full bg-brand/90 blur-[0.5px]" />
          <div className="absolute top-[28%] right-[24%] size-2 rounded-full bg-accent/90 blur-[0.5px]" />
          <div className="absolute top-[65%] left-[16%] size-1.5 rounded-full bg-amber-500/80" />
          <div className="absolute top-[72%] right-[18%] size-2 rounded-full bg-mint/80 blur-[0.5px]" />
          <div className="absolute top-[38%] left-[9%] size-1 rounded-full bg-brand/75" />
          <div className="absolute top-[52%] right-[11%] size-1.5 rounded-full bg-purple-500/70" />
        </div>

        {/* Exactly Centered Symmetrical Focus Chronometer (STILL: Cached once by GPU, 0% browser load) */}
        <div className="relative mx-auto flex items-center justify-center size-[clamp(340px,50vw,560px)]">
          {/* Subtle Ambient Dial Halo */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-brand/25 via-accent/20 to-mint/20 blur-3xl opacity-80 dark:opacity-55" />

          {/* Precision SVG Chronometer Dial (STILL - ZERO continuous redraws, crisp vector quality) */}
          <svg viewBox="0 0 400 400" className="relative size-full">
            <defs>
              <linearGradient id="themeChronoTrack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity="1" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
              </linearGradient>

              {/* Radiant Light Mode Sapphire Crystal Dial Gradient */}
              <radialGradient id="lightDialGlass" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="68%" stopColor="#ffffff" stopOpacity="0.82" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.22" />
              </radialGradient>

              {/* Deep Obsidian Dark Mode Crystal Dial Gradient */}
              <radialGradient id="darkDialGlass" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#252132" stopOpacity="0.85" />
                <stop offset="70%" stopColor="#191624" stopOpacity="0.90" />
                <stop offset="100%" stopColor="#100e18" stopOpacity="0.95" />
              </radialGradient>

              <filter id="chronoGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="var(--brand)" floodOpacity="0.5" />
              </filter>
            </defs>

            {/* Outermost Precision Bezel (Crisp double rim) */}
            <circle cx="200" cy="200" r="194" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" className="dark:stroke-white/15" />
            <circle cx="200" cy="200" r="191" fill="none" stroke="var(--brand)" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 6" />
            
            {/* 60 Symmetrical Radial Precision Notches (High contrast in Light Mode) */}
            {Array.from({ length: 60 }).map((_, i) => {
              const angle = (i * 6 * Math.PI) / 180;
              const isMajor = i % 5 === 0;
              const r1 = isMajor ? 176 : 183;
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
                  strokeOpacity={isMajor ? 0.95 : 0.38}
                  strokeWidth={isMajor ? 2.5 : 1.2}
                  className={isMajor ? "" : "dark:stroke-white/25"}
                />
              );
            })}

            {/* Glowing Luminous Focus Arc (STILL, crisp, vibrant gradient) */}
            <circle
              cx="200"
              cy="200"
              r="170"
              fill="none"
              stroke="url(#themeChronoTrack)"
              strokeWidth="3.5"
              strokeDasharray="210 360"
              strokeLinecap="round"
              filter="url(#chronoGlow)"
            />

            {/* Middle Translucent Frosted Glass Disc (Adapts to Light & Dark Theme) */}
            <circle
              cx="200"
              cy="200"
              r="156"
              fill="url(#lightDialGlass)"
              className="dark:fill-[url(#darkDialGlass)] stroke-brand/30 dark:stroke-white/15"
              strokeWidth="1.5"
            />

            {/* Concentric Radar Grid Rings */}
            <circle cx="200" cy="200" r="126" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="4 6" className="dark:stroke-white/15" />
            <circle cx="200" cy="200" r="94" fill="none" stroke="var(--brand)" strokeOpacity="0.45" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="64" fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 4" />

            {/* Cardinal Dots with Glowing Halos */}
            <circle cx="200" cy="26" r="4.5" fill="var(--brand)" />
            <circle cx="200" cy="26" r="8" fill="none" stroke="var(--brand)" strokeOpacity="0.5" strokeWidth="1" />
            <circle cx="374" cy="200" r="4.5" fill="var(--accent)" />
            <circle cx="200" cy="374" r="4.5" fill="var(--mint)" />
            <circle cx="26" cy="200" r="4.5" fill="#a855f7" />

            {/* Aperture Window for Digital Focus Core (Clean contrast backdrop so it never clashes with hero text) */}
            <rect
              x="132"
              y="178"
              width="136"
              height="50"
              rx="25"
              className="fill-card/85 dark:fill-card/90 stroke-brand/30 dark:stroke-white/10"
              strokeWidth="1"
            />

            {/* Central Symmetrical Digital Focus Core */}
            <text
              x="200"
              y="206"
              textAnchor="middle"
              className="fill-brand font-black"
              fontSize="28"
              fontWeight="900"
              letterSpacing="2"
              fontFamily='"BubbledotICG-FinePos", "Geist Pixel Circle", monospace'
            >
              25:00
            </text>

            <text
              x="200"
              y="221"
              textAnchor="middle"
              className="fill-muted-foreground font-extrabold"
              fontSize="8"
              letterSpacing="2.5"
            >
              FLOW CHRONO
            </text>
          </svg>
        </div>

        {/* Soft Radial Vignette for Content Contrast (Preserves dial clarity in light mode) */}
        <div className="absolute inset-0 bg-radial-[circle_at_50%_45%] from-transparent via-background/10 to-background/55 dark:via-background/35 dark:to-background/85 pointer-events-none" />
      </div>

      {/* ── Viewport 1: Iconic Single-Viewport Screen (Header + Hero + Stats) ── */}
      <div className="relative z-10 flex flex-col items-center justify-between min-h-[100vh] min-h-[100dvh] px-4 sm:px-8 py-5">
        {/* 1) Sticky Floating Header (With Brand, Pill Nav, Sign In & Tactile ThemeToggle) */}
        <header
          className="flex items-center justify-between max-w-6xl w-full gap-4 shrink-0 z-20"
          style={{ animation: "slideDown 0.7s cubic-bezier(0.22, 1, 0.36, 1) both" }}
        >
          {/* Left: Official Brand Component */}
          <div className="shrink-0">
            <Brand />
          </div>

          {/* Center: Desktop Nav Pill (Styled with theme tokens) */}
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

          {/* Right: Enter App / Sign In + Prominent Theme Toggle */}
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

            {/* Prominent & Tactile Theme Toggle (Light / Dark) */}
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

            {/* Mobile Burger */}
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
          {/* Trust Row — Truthful (No Fake Numbers) */}
          <div
            className="inline-flex items-center mb-[clamp(16px,2.5vh,26px)] select-none"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.05s",
            }}
          >
            <div className="inline-flex items-center">
              {/* Avatar 1: Daily Streak Icon */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-brand/40 p-[4px] grid place-items-center shrink-0 z-10 transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Study Streak Active"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand to-amber-500 grid place-items-center">
                  <Flame className="size-4 text-white fill-white" />
                </div>
              </div>

              {/* Avatar 2: Focus Ranker */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-violet-500/40 p-[4px] grid place-items-center shrink-0 z-20 -ml-[clamp(14px,1.8vw,16px)] transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Exam Prep Aspirant"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-violet-600 to-indigo-500 grid place-items-center">
                  <Zap className="size-4 text-white fill-white" />
                </div>
              </div>

              {/* Avatar 3: Evolving Companion Master */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-card border border-emerald-500/40 p-[4px] grid place-items-center shrink-0 z-30 -ml-[clamp(14px,1.8vw,16px)] transition-transform duration-350 hover:-translate-y-1 shadow-sm"
                title="Deep Work Companion"
              >
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 grid place-items-center">
                  <Brain className="size-4 text-white" />
                </div>
              </div>
            </div>

            {/* Trust Pill — 100% Genuine, No Fake Student Numbers */}
            <div className="h-[clamp(36px,4.5vw,42px)] max-[420px]:h-[34px] bg-card/90 border border-border/80 backdrop-blur-xl rounded-full -ml-[clamp(14px,1.8vw,16px)] pl-[clamp(20px,2.5vw,24px)] pr-[clamp(16px,2vw,20px)] inline-flex items-center text-foreground/80 text-[clamp(12px,1.4vw,13.5px)] max-[420px]:text-[12px] font-semibold whitespace-nowrap shadow-sm">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Trusted by Students</span>
              </span>
            </div>
          </div>

          {/* Retro Dot-Matrix Display Headline (Fully Responsive on Low-End / Mobile) */}
          <h1
            className="text-foreground text-[clamp(28px,6.5vw,84px)] tracking-[-0.04em] max-[720px]:tracking-[-0.06em] max-[420px]:tracking-[-0.07em] leading-[1.08] max-[720px]:leading-[1.04] whitespace-nowrap overflow-hidden m-0 select-none"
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

          {/* Subtitle */}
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

          {/* Action CTAs */}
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

        {/* 3) Stats Footer (4 Metrics with Ease-Out Count Up) */}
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

      {/* ── Mobile Navigation Sheet (<=768px) ── */}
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

              {/* Mobile Theme Toggle Row (Direct Light / Dark Switch) */}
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

      {/* ── Viewport 2: INTERACTIVE LIVE FOCUS SPRINT TIMER DEMO (FULL GLASS EFFECT CONSOLE) ── */}
      <section
        id="demo-timer"
        className="relative z-10 px-5 py-24 sm:px-8 sm:py-32 border-t border-border/80 bg-background/80 backdrop-blur-3xl overflow-hidden"
      >
        <div className="mx-auto max-w-5xl space-y-14 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/15 text-brand border border-brand/30 shadow-sm">
              <span className="size-2 rounded-full bg-brand animate-ping" />
              <span>Interactive Flow State Simulator</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              Test Drive Your First Focus Sprint.
            </h2>
            <p className="text-sm sm:text-base font-normal text-muted-foreground leading-relaxed">
              No sign-up required to test. Tap the dial, pick an ambient focus audio soundscape, and watch your focus multiplier ignite.
            </p>
          </div>

          {/* Interactive Timer Console Card (Total Glass Effect) */}
          <div className="relative mx-auto max-w-3xl">
            {/* Ambient Glowing Orbs behind the Glass Panel */}
            <div className="absolute -top-12 -right-12 size-56 rounded-full bg-accent/35 dark:bg-accent/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 size-56 rotate-12 rounded-3xl bg-mint/40 dark:bg-mint/20 blur-3xl pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-72 rounded-full bg-brand/20 dark:bg-brand/15 blur-3xl pointer-events-none" />

            <div className="glass-panel relative overflow-hidden rounded-[36px] border border-white/50 dark:border-white/15 bg-white/75 dark:bg-card/75 p-6 sm:p-10 shadow-[0_24px_70px_rgba(15,23,42,0.12)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-2xl space-y-8">
              {/* Glass Header Status */}
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-muted-foreground border-b border-border/60 pb-4">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-foreground/90 font-black">Live Focus Sprint</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-accent font-black px-3.5 py-1 rounded-full bg-accent/15 border border-accent/30 shadow-sm">
                  <Flame className="size-4 fill-accent animate-bounce" /> Keep The Streak
                </span>
              </div>

              {/* Mode Selector Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {[
                  { mins: 25, label: "25m Pomodoro Sprint" },
                  { mins: 50, label: "50m Deep Grind" },
                  { mins: 5, label: "5m Recharge Break" },
                ].map((mode) => (
                  <button
                    key={mode.mins}
                    type="button"
                    onClick={() => setTimerMode(mode.mins)}
                    className={`px-4 py-2 rounded-full text-xs font-black tracking-wide transition-all duration-200 active:scale-95 ${
                      selectedDuration === mode.mins * 60
                        ? "bg-brand text-brand-foreground shadow-lg shadow-brand/30 border border-brand/50 scale-105"
                        : "border border-border/80 dark:border-white/10 bg-white/60 dark:bg-white/5 text-foreground/80 hover:bg-white/90 dark:hover:bg-white/10 shadow-sm"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Central Animated Dial */}
              <div className="relative flex flex-col items-center justify-center py-4">
                <div className="relative size-64 sm:size-72 grid place-items-center">
                  {/* SVG Progress Ring */}
                  <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 200 200">
                    <circle
                      cx="100"
                      cy="100"
                      r="90"
                      className="stroke-border/60 dark:stroke-white/10"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="90"
                      className="transition-all duration-1000 ease-linear stroke-brand"
                      strokeWidth="8"
                      strokeDasharray="565.48"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>

                  {/* Tactile Timer Dial Knob Button (Total Glass Effect + 3D Press) */}
                  <button
                    type="button"
                    onClick={toggleTimer}
                    aria-label={isTimerRunning ? "Pause sample timer" : "Start sample timer"}
                    className={`relative size-52 sm:size-56 rounded-full bg-gradient-to-b from-white/95 via-white/85 to-white/75 dark:from-[#242033] dark:to-[#13111d] border-2 border-white/70 dark:border-white/15 backdrop-blur-xl flex flex-col items-center justify-center transition-all duration-200 active:scale-95 hover:scale-[1.03] shadow-[0_14px_36px_rgba(15,23,42,0.14),0_8px_0_color-mix(in_oklab,var(--brand),var(--ink)_25%)] hover:border-brand/50 ${
                      isTimerRunning
                        ? "shadow-[0_0_40px_rgba(243,95,44,0.35),0_8px_0_color-mix(in_oklab,var(--brand),var(--ink)_25%)] ring-4 ring-brand/35"
                        : ""
                    }`}
                  >
                    {isTimerRunning && (
                      <span className="pulse-ring absolute inset-0 rounded-full bg-brand/35 animate-ping pointer-events-none" />
                    )}
                    <span className="relative z-10 text-center">
                      <span className="block font-display text-5xl sm:text-6xl font-black tabular-nums tracking-tight text-foreground drop-shadow-sm">
                        {mm}:{ss}
                      </span>
                      <span className="mt-2 text-[11px] font-black uppercase tracking-[0.2em] text-brand flex items-center justify-center gap-1.5">
                        {isTimerRunning ? (
                          <>
                            <Pause className="size-3.5 fill-brand" />
                            <span>Tap to Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3.5 fill-brand ml-0.5" />
                            <span>Tap to Start</span>
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                </div>

                {/* Reset Control */}
                <button
                  type="button"
                  onClick={resetTimer}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition px-3 py-1.5 rounded-full hover:bg-muted"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset Interval</span>
                </button>
              </div>

              {/* Ambient Sound Selector */}
              <div className="border-t border-border/70 dark:border-white/10 pt-6 space-y-3 text-center">
                <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Ambient Focus Audio Stream:
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSound("rain")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-150 flex items-center gap-1.5 ${
                      activeSound === "rain"
                        ? "bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border-cyan-500/40 shadow-sm"
                        : "border-border/80 dark:border-white/10 bg-white/50 dark:bg-white/5 text-muted-foreground hover:bg-white/80 dark:hover:bg-white/10 hover:text-foreground"
                    }`}
                  >
                    <Volume2 className="size-3.5" />
                    <span>Deep Rain 🌧️</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSound("lofi")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-150 flex items-center gap-1.5 ${
                      activeSound === "lofi"
                        ? "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/40 shadow-sm"
                        : "border-border/80 dark:border-white/10 bg-white/50 dark:bg-white/5 text-muted-foreground hover:bg-white/80 dark:hover:bg-white/10 hover:text-foreground"
                    }`}
                  >
                    <Volume2 className="size-3.5" />
                    <span>Alpha Drone 🎧</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSound("whitenoise")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-150 flex items-center gap-1.5 ${
                      activeSound === "whitenoise"
                        ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-sm"
                        : "border-border/80 dark:border-white/10 bg-white/50 dark:bg-white/5 text-muted-foreground hover:bg-white/80 dark:hover:bg-white/10 hover:text-foreground"
                    }`}
                  >
                    <Volume2 className="size-3.5" />
                    <span>Brown Noise 📻</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSound("off")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-150 flex items-center gap-1.5 ${
                      activeSound === "off"
                        ? "bg-foreground/10 text-foreground border-border shadow-sm"
                        : "border-border/80 dark:border-white/10 bg-white/50 dark:bg-white/5 text-muted-foreground hover:bg-white/80 dark:hover:bg-white/10 hover:text-foreground"
                    }`}
                  >
                    <VolumeX className="size-3.5" />
                    <span>Mute</span>
                  </button>
                </div>
              </div>

              {/* Live Session Multipliers Ticker */}
              <div className="grid grid-cols-3 gap-3 border-t border-border/70 dark:border-white/10 pt-6 text-center">
                <div className="rounded-2xl border border-white/60 dark:border-white/10 bg-white/55 dark:bg-card/55 p-3.5 shadow-sm backdrop-blur-md">
                  <strong className="block text-xl font-black text-amber-600 dark:text-amber-400">+{sparksAccumulated}</strong>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Sparks / Hr</span>
                </div>
                <div className="rounded-2xl border border-white/60 dark:border-white/10 bg-white/55 dark:bg-card/55 p-3.5 shadow-sm backdrop-blur-md">
                  <strong className="block text-xl font-black text-brand">1 🔥</strong>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Streak Synced</span>
                </div>
                <div className="rounded-2xl border border-white/60 dark:border-white/10 bg-white/55 dark:bg-card/55 p-3.5 shadow-sm backdrop-blur-md">
                  <strong className="block text-xl font-black text-emerald-600 dark:text-emerald-400">{Math.round(companionXp)}%</strong>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Egg Hatch XP</span>
                </div>
              </div>

              {/* Direct App Launch Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-brand/15 via-amber-500/10 to-transparent p-4 border border-brand/25 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left space-y-0.5">
                  <p className="text-sm font-bold text-foreground">Save your hours & level up your companion.</p>
                  <p className="text-xs text-muted-foreground">Unlock ghost peers, 24/7 AI tutor, and 21,300+ PYQs in the full app.</p>
                </div>
                <Button asChild size="sm" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold px-5 shrink-0 shadow-sm">
                  <Link to="/auth">Open Full App →</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Viewport 3: THE SIX FLAGSHIP PILLARS (PURE HARDWARE-ACCELERATED CSS) ── */}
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
                  className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-brand/40 hover:-translate-y-1 transition-all duration-200 space-y-4 group relative overflow-hidden backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className={`size-12 rounded-2xl grid place-items-center font-bold border ${pillar.color} transition-transform group-hover:scale-110 shadow-sm`}>
                      <Icon className="size-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/60">
                      {pillar.badge}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-black tracking-widest uppercase text-brand block">
                      {pillar.tag}
                    </span>
                    <h3 className="text-xl font-black text-foreground group-hover:text-brand transition-colors">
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

      {/* ── Viewport 4: 48 EVOLUTION COMPANIONS SHOWCASE (HIGH CONTRAST & DEPTH) ── */}
      <section
        id="companions"
        className="relative z-10 bg-background border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32 overflow-hidden"
      >
        <div className="mx-auto max-w-6xl space-y-14 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <Award className="size-3.5 text-emerald-500" />
              <span>48 Evolution Avatars</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              Gamify Your Study Hours into Legend.
            </h2>
            <p className="text-sm sm:text-base font-normal text-muted-foreground leading-relaxed">
              Every focus minute turns into companion XP. Watch your mythical pet hatch from a dormant egg into awakened guardians like Cyber Ronin and Solar Phoenix.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {companionStages.map((stage) => (
              <div
                key={stage.stage}
                className={`rounded-3xl border ${stage.border} bg-card p-6 space-y-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">{stage.stage}</span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-muted text-foreground">{stage.badge}</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-foreground">{stage.name}</h3>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{stage.tier}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{stage.desc}</p>
                <div className="border-t border-border/60 pt-3 flex items-center justify-between text-[11px] font-bold text-foreground">
                  <span>Requirement:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{stage.xp}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Button asChild size="lg" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold px-8 shadow-md">
              <Link to="/auth">Hatch Your First Companion Egg →</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Viewport 5: EXAM HUB & 21,300+ PYQs SHOWCASE ── */}
      <section
        id="exam-hub"
        className="relative z-10 bg-card border-t border-border/80 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                <Target className="size-3.5 text-amber-500" />
                <span>Engineered for Competitive Exams</span>
              </span>

              <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-tight">
                21,300+ Authentic PYQs. <br />
                <span className="bg-gradient-to-r from-amber-500 via-brand to-rose-500 bg-clip-text text-transparent">
                  Zero Generic Filler.
                </span>
              </h2>

              <p className="text-sm sm:text-base font-normal text-muted-foreground leading-relaxed">
                Filter by chapter, topic, difficulty, and year across JEE Main, JEE Advanced, and NEET.
                Get instant step-by-step derivations and complete 3-hour NTA timed mock simulations.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-2xl border border-border/80 bg-background p-4 space-y-1 shadow-sm">
                  <span className="text-2xl font-black text-foreground">130 & 250</span>
                  <p className="text-xs text-muted-foreground">Rapid Practice Drills with Timer</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-background p-4 space-y-1 shadow-sm">
                  <span className="text-2xl font-black text-brand">100% Verified</span>
                  <p className="text-xs text-muted-foreground">Mathematical Step-by-Step Derivations</p>
                </div>
              </div>

              <div className="pt-2">
                <Button asChild size="lg" className="rounded-full bg-brand text-brand-foreground hover:brightness-110 font-bold px-7 shadow-md">
                  <Link to="/auth">Launch Exam Hub Simulator →</Link>
                </Button>
              </div>
            </div>

            {/* Exam Hub Mock UI Card */}
            <div className="rounded-3xl border border-border/80 bg-background p-6 sm:p-8 backdrop-blur-2xl shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-black uppercase tracking-wider text-foreground">NTA CBT Simulator Live</span>
                </div>
                <span className="text-xs font-mono font-bold text-brand">02:59:45 Remaining</span>
              </div>

              <div className="space-y-3">
                <div className="inline-block px-2.5 py-1 rounded-md text-[10px] font-black bg-muted text-foreground uppercase">
                  Physics · Rotational Dynamics · JEE Adv
                </div>
                <p className="text-sm font-semibold text-foreground/90 leading-relaxed">
                  A uniform solid cylinder of mass M and radius R rolls without slipping down an inclined plane of angle θ. Determine its linear acceleration.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                  Option A: (2/3) g sin θ (Correct)
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground">
                  Option B: (1/2) g sin θ
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground">
                  Option C: (3/4) g sin θ
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground">
                  Option D: (5/7) g sin θ
                </div>
              </div>

              <div className="rounded-xl bg-muted/50 p-3 text-[11px] font-medium text-muted-foreground">
                💡 <strong>Spark AI Instant Solution:</strong> Using a = (g sin θ) / [1 + I/(M R²)] with I = ½ M R², gives a = (2/3) g sin θ.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Viewport 6: THE 4-STEP REPEATABLE STUDY LOOP ── */}
      <section
        id="study-loop"
        className="relative z-10 bg-background px-5 py-24 sm:px-8 sm:py-32 border-t border-border/80"
      >
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-brand">The Daily Habit</span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              One Focused Session at a Time.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {studyLoopSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-border/80 bg-card p-6 space-y-3 relative group hover:border-brand/40 hover:shadow-lg hover:-translate-y-1 shadow-sm transition duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-2xl bg-brand/10 text-brand grid place-items-center font-bold">
                      <Icon className="size-5" />
                    </div>
                    <span className="text-2xl font-black text-muted-foreground/30">{step.step}</span>
                  </div>
                  <h3 className="text-lg font-black text-foreground pt-2">{step.title}</h3>
                  <p className="text-xs font-medium leading-relaxed text-muted-foreground">{step.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing Banner ── */}
      <section className="relative z-10 bg-muted/30 border-t border-border/80 px-5 py-20 sm:px-8 sm:py-24 backdrop-blur-2xl">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand/15 px-3.5 py-1 text-xs font-black uppercase border border-brand/30 text-brand">
              <Sparkles className="size-3.5 text-brand" />
              <span>Ready When You Are</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-foreground">
              Your Next Focused Hour Starts Right Here.
            </h2>
            <p className="text-sm sm:text-base font-normal text-muted-foreground max-w-xl">
              Turn your study time into unstoppable momentum. Start your timer, test your limits, and let your spark grow.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              asChild
              size="lg"
              className="h-14 rounded-full bg-brand text-brand-foreground hover:brightness-110 px-8 text-base font-bold shadow-lg shadow-brand/25 active:scale-95 transition"
            >
              <Link to="/auth">
                Enter Study Spark Free <ArrowRight className="size-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 bg-background border-t border-border/80 px-5 py-8 text-center text-xs text-muted-foreground space-y-1">
        <p>Made for focused students and rankers. Keep your spark alive.</p>
        <p className="text-[11px] opacity-70">
          Smart Focus Timer · Ghost Study Peer · Spark AI Tutor · 48 Evolution Companions · 21.3k PYQs · 100% Ad-Free
        </p>
      </footer>
    </div>
  );
}
