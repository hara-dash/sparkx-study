import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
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

/* ── Six Flagship Feature Pillars ── */
const flagshipPillars = [
  {
    icon: TimerReset,
    title: "Smart Focus Timer",
    tag: "DEEP WORK RHYTHM",
    copy: "Configurable pomodoro intervals, ambient focus audio, and streak syncing. Lock your mind into pure flow state with zero friction.",
    badge: "Flow Engine",
    color: "bg-brand/10 text-brand border-brand/20",
  },
  {
    icon: Ghost,
    title: "Ghost Peer & Study Partner",
    tag: "NEVER STUDY ALONE",
    copy: "Study accountability reimagined. Replay real focus rhythms of top students alongside you as a virtual desk rival to shatter procrastination.",
    badge: "Accountability",
    color: "bg-violet-500/10 text-violet-500 border-violet-500/20",
  },
  {
    icon: Brain,
    title: "24/7 Spark AI Assistant",
    tag: "INSTANT STUDY CLARITY",
    copy: "Stuck on a tricky problem, formula derivation, or concept? Spark AI provides step-by-step breakdowns, explanations, and custom drill questions.",
    badge: "AI Powered",
    color: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  },
  {
    icon: Award,
    title: "48 Evolution Companions",
    tag: "GAMIFIED STUDY GRIND",
    copy: "Turn every focused study session into companion XP. Hatch mythical eggs and evolve them from trainees into God-Tier warriors like Cyber Ronin and Solar Phoenix.",
    badge: "48 Avatars",
    color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  },
  {
    icon: Zap,
    title: "Exam Hub & CBT Simulators",
    tag: "PRECISION EXAM PREP",
    copy: "Engineered for JEE, NEET & competitive rankers. Access 21,300+ topic PYQs, rate chapter mastery, and simulate real 3-hour timed NTA exams.",
    badge: "21.3k PYQs",
    color: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  },
  {
    icon: ShieldCheck,
    title: "100% Ad-Free Sanctuary",
    tag: "ZERO DISTRACTIONS",
    copy: "Zero banner ads, zero video interruptions, zero sponsored spam. Enter an uninterrupted deep-work chamber designed for maximum retention.",
    badge: "Pure Focus",
    color: "bg-rose-500/10 text-rose-500 border-rose-500/20",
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

function Landing() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const { dark: isDark, toggle: toggleTheme } = useTheme();

  /* ── Interactive Timer State (Ultra-lightweight React State) ── */
  const [selectedDuration, setSelectedDuration] = useState<number>(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [sparksEarned, setSparksEarned] = useState<number>(10);

  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/focus", replace: true });
  }, [user, loading, navigate]);

  // Ultra-lightweight countdown timer (zero canvas, zero audio context in idle)
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          setSparksEarned((s) => s + 5);
          return selectedDuration;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, selectedDuration]);

  function setTimerPreset(mins: number) {
    setSelectedDuration(mins * 60);
    setSecondsLeft(mins * 60);
    setIsTimerRunning(false);
  }

  function toggleTimer() {
    setIsTimerRunning((prev) => !prev);
  }

  function resetTimer() {
    setIsTimerRunning(false);
    setSecondsLeft(selectedDuration);
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="landing-root min-h-screen bg-cream text-ink dark:bg-background dark:text-foreground transition-colors duration-200 selection:bg-brand/20 selection:text-brand font-sans">
      {/* ── HEADER NAVBAR ── */}
      <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-cream/90 dark:bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          {/* Logo / Brand */}
          <div className="flex items-center gap-6">
            <Brand />
            <nav className="hidden md:flex items-center gap-1 text-xs font-bold text-muted-foreground">
              <a href="#features" className="px-3 py-1.5 rounded-full hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition">
                Features
              </a>
              <a href="#companions" className="px-3 py-1.5 rounded-full hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition">
                Companions
              </a>
              <a href="#arsenal" className="px-3 py-1.5 rounded-full hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition">
                Ranker Arsenal
              </a>
              <a href="#habit-loop" className="px-3 py-1.5 rounded-full hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition">
                Study Loop
              </a>
            </nav>
          </div>

          {/* Right Controls: Prominent Theme Toggle & Sign In */}
          <div className="flex items-center gap-2.5">
            {/* Prominent, Clearly Labeled Light / Dark Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/80 bg-card hover:bg-muted text-foreground text-xs font-extrabold transition shadow-sm active:scale-95"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? (
                <>
                  <Sun className="size-4 text-amber-400" />
                  <span className="text-[11px]">Light</span>
                </>
              ) : (
                <>
                  <Moon className="size-4 text-brand" />
                  <span className="text-[11px]">Dark</span>
                </>
              )}
            </button>

            <Button
              asChild
              size="sm"
              className="bg-brand text-brand-foreground hover:brightness-110 h-9 px-4 rounded-full font-extrabold text-xs shadow-sm transition active:scale-95"
            >
              <Link to={user ? "/focus" : "/auth"}>
                {user ? "Enter Sanctuary" : "Sign In"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ── HERO SECTION ── */}
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:py-24">
        {/* Subtle CSS-only Ambient Glow (Zero CPU/GPU cost) */}
        <div className="pointer-events-none absolute top-12 left-1/4 -z-10 size-72 rounded-full bg-brand/10 dark:bg-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-8 right-10 -z-10 size-64 rounded-full bg-accent/15 dark:bg-accent/10 blur-3xl" />

        {/* Hero Left Content */}
        <div className="space-y-6 text-center lg:text-left">
          {/* Truthful Trust Badge (No Fake Numbers) */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3.5 py-1.5 text-xs font-bold shadow-sm">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-foreground/80">Trusted by Students & Aspirants</span>
          </div>

          {/* Headline */}
          <h1 className="font-display text-4xl sm:text-6xl font-black leading-[1.06] tracking-tight">
            Make focus feel{" "}
            <span className="bg-gradient-to-r from-brand via-orange-500 to-amber-500 bg-clip-text text-transparent">
              rewarding.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto max-w-xl text-base sm:text-lg font-medium leading-relaxed text-muted-foreground lg:mx-0">
            Plan your session. Start the timer. Study alongside virtual ghost peers, 24/7 AI assistance, and 48 mythical companions that evolve with every minute you focus.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 sm:justify-center lg:justify-start pt-2">
            <Button
              asChild
              size="lg"
              className="h-13 rounded-2xl bg-brand text-brand-foreground hover:brightness-110 px-7 font-black text-base shadow-lg transition active:scale-95"
            >
              <Link to="/auth">
                Start Focusing Free <ArrowRight className="size-5 ml-2" />
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-13 rounded-2xl border-2 border-border/80 bg-card hover:bg-muted text-foreground px-6 font-black text-base transition active:scale-95"
            >
              <a href="#features">
                Explore Features
              </a>
            </Button>
          </div>

          {/* Authentic Checkmarks */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-bold text-muted-foreground lg:justify-start pt-2">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> Free to Start
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> Virtual Study Partner
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> 24/7 AI Doubts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> 48 Evolution Companions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> 100% Ad-Free
            </span>
          </div>
        </div>

        {/* Hero Right: Interactive Focus Timer Card (Zero lag, instant response) */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="relative overflow-hidden rounded-[32px] border-2 border-border/80 bg-card p-6 sm:p-8 text-card-foreground shadow-xl transition-all">
            {/* Header / Mode Indicator */}
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${isTimerRunning ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/50"}`} />
                {isTimerRunning ? "Focus Sprint Active" : "Interactive Timer Demo"}
              </span>
              <span className="inline-flex items-center gap-1 text-brand font-black">
                <Flame className="size-4 text-brand fill-brand" /> Flow State
              </span>
            </div>

            {/* Interval Preset Chips */}
            <div className="mt-5 flex items-center justify-center gap-2">
              {[
                { label: "25m Sprint", mins: 25 },
                { label: "50m Marathon", mins: 50 },
                { label: "5m Break", mins: 5 },
              ].map((preset) => (
                <button
                  key={preset.mins}
                  type="button"
                  onClick={() => setTimerPreset(preset.mins)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition active:scale-95 ${
                    selectedDuration === preset.mins * 60
                      ? "bg-brand text-brand-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Central Dial Display */}
            <div className="relative mx-auto my-6 flex size-48 items-center justify-center rounded-full border-4 border-brand/20 bg-muted/40 p-3 shadow-inner">
              <div className="flex flex-col items-center justify-center text-center">
                <span className="font-display text-5xl font-black tracking-tight tabular-nums text-foreground">
                  {mm}:{ss}
                </span>
                <span className="mt-1 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  {isTimerRunning ? "Flow In Progress" : "Ready to Focus"}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              <Button
                type="button"
                onClick={toggleTimer}
                className={`h-11 px-6 rounded-2xl font-black text-sm shadow-md transition active:scale-95 ${
                  isTimerRunning
                    ? "bg-amber-500 hover:bg-amber-600 text-white"
                    : "bg-brand hover:brightness-110 text-brand-foreground"
                }`}
              >
                {isTimerRunning ? (
                  <>
                    <Pause className="size-4 mr-1.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="size-4 mr-1.5 fill-current" /> Start Session
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={resetTimer}
                className="size-11 rounded-2xl border-border/80 hover:bg-muted text-muted-foreground hover:text-foreground active:scale-95"
                title="Reset Timer"
              >
                <RotateCcw className="size-4" />
              </Button>
            </div>

            {/* Micro Gamification Stats */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border/80 pt-4 text-center">
              <div>
                <strong className="block text-base font-black text-brand">+{sparksEarned}</strong>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Sparks</span>
              </div>
              <div>
                <strong className="block text-base font-black text-emerald-500">
                  {Math.round(selectedDuration / 60)}m
                </strong>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Interval</span>
              </div>
              <div>
                <strong className="block text-base font-black text-amber-500">1 🔥</strong>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Day Streak</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <section className="border-y border-border/80 bg-card/60 backdrop-blur-sm px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-foreground">21,300+</span>
            <p className="text-xs font-bold text-muted-foreground">Precision Topic PYQs</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-brand">48 Avatars</span>
            <p className="text-xs font-bold text-muted-foreground">Mythical Evolving Companions</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-emerald-500">100% Ad-Free</span>
            <p className="text-xs font-bold text-muted-foreground">Zero Interruption Sanctuary</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-violet-500">Ghost Peers</span>
            <p className="text-xs font-bold text-muted-foreground">Real Student Desks</p>
          </div>
        </div>
      </section>

      {/* ── SIX FLAGSHIP PILLARS ── */}
      <section id="features" className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/20">
                Crafted For Serious Focus
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-foreground">
                Six Pillars. Zero Compromises.
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground max-w-md">
              Every feature in Study Spark is designed to eliminate friction, hold you accountable, and make hours of deep work fly by effortlessly.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {flagshipPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 shadow-sm hover:shadow-lg hover:border-brand/40 transition-all duration-200 space-y-4 group"
                >
                  <div className="flex items-center justify-between">
                    <div className={`size-12 rounded-2xl grid place-items-center font-bold border ${pillar.color}`}>
                      <Icon className="size-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/40">
                      {pillar.badge}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-black tracking-widest uppercase text-brand block">
                      {pillar.tag}
                    </span>
                    <h3 className="font-display text-xl font-black text-foreground group-hover:text-brand transition-colors">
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

      {/* ── 48 COMPANIONS SHOWCASE (4 STAGES) ── */}
      <section id="companions" className="border-t border-border/80 bg-card/40 px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Award className="size-3.5" />
              <span>48 Evolution Companions</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-foreground">
              Study Hours That Actually Evolve.
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              Every Pomodoro you finish grants Companion XP. Hatch eggs, awaken trainees, and ascend into God-Tier mythical warriors.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                stage: "Stage 01 · Egg",
                name: "Obsidian & Phoenix Eggs",
                tier: "Genesis Hatchling",
                desc: "Mysterious dormant relics pulsing with cosmic embers. Cracks form as you log your first 5 focus hours.",
                xp: "0 - 5 Focus Hrs",
              },
              {
                stage: "Stage 02 · Trainee",
                name: "Focus Blade & Lumen Scholar",
                tier: "Apprentice",
                desc: "Equipped with trainee blades and sacred parchment. Dedicated to building foundational study consistency.",
                xp: "5 - 25 Focus Hrs",
              },
              {
                stage: "Stage 03 · Warrior",
                name: "Arcane Mage & Excalibur Knight",
                tier: "Mastery",
                desc: "Harnessing spellfire and tempered steel shields. For students mastering multi-hour deep work sprints.",
                xp: "25 - 100 Focus Hrs",
              },
              {
                stage: "Stage 04 · God-Tier",
                name: "Cyber Ronin & Solar Phoenix",
                tier: "Celestial Ranker",
                desc: "Wreathed in divine cybernetic flames. Reserved exclusively for legendary focus marathons.",
                xp: "100+ Focus Hrs",
              },
            ].map((st) => (
              <div
                key={st.stage}
                className="rounded-3xl border border-border/80 bg-card p-6 space-y-3 hover:border-brand/40 hover:shadow-md transition"
              >
                <span className="text-[10px] font-black uppercase tracking-wider text-brand px-2.5 py-1 rounded-full bg-brand/10">
                  {st.stage}
                </span>
                <h4 className="font-display text-lg font-black text-foreground pt-1">{st.name}</h4>
                <div className="text-[11px] font-bold text-muted-foreground">{st.tier} · {st.xp}</div>
                <p className="text-xs text-muted-foreground leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── THE SUSPENSE / RANKER ARSENAL SECTION (NO PRICING) ── */}
      <section id="arsenal" className="border-t border-border/80 bg-ink text-cream dark:bg-card dark:text-foreground px-5 py-16 sm:px-8 sm:py-24 relative overflow-hidden">
        <div className="mx-auto max-w-6xl space-y-10 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/20 text-brand-foreground border border-brand/40">
              <Star className="size-3.5 fill-current text-amber-400" />
              <span>The Classified Ranker Arsenal</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
              The Secret Weapon You Didn't Know You Needed.
            </h2>
            <p className="text-xs sm:text-sm font-semibold opacity-75 leading-relaxed">
              Step inside Study Spark and discover what happens when you combine AI study assistance, ghost desk rivals, and 21,300+ topic-precision PYQs into one distraction-free sanctuary.
            </p>
          </div>

          <div className="rounded-[32px] border-2 border-brand/40 bg-white/5 dark:bg-muted/20 p-6 sm:p-10 backdrop-blur-md shadow-2xl grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="font-display text-2xl sm:text-3xl font-black">
                What's Waiting Inside The App:
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm font-semibold opacity-85">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>The 21,300+ Precision PYQ Engine:</strong> Topic-filtered question clusters with instant step-by-step derivations.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>The Ghost Study Peer:</strong> A virtual desk rival that matches top student focus rhythms to keep you accountable.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>48 Evolving Avatars:</strong> Hatch companion eggs and level them up through stages into God-Tier guardians.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>24/7 Spark AI Doubt Solver:</strong> Instant conceptual clarity, formula derivations, and personalized drills.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Authentic NTA CBT Simulators:</strong> Timed 3-hour mocks with authentic section navigation and scorecards.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>100% Ad-Free Chamber:</strong> Zero interruptions, zero clutter, pure focused energy.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 dark:border-border/80 bg-white/5 dark:bg-card p-6 sm:p-8 text-center space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-400 bg-amber-400/10 border border-amber-400/20 px-3 py-1 rounded-full">
                <Sparkles className="size-3.5 text-amber-400" />
                <span>Experience The Difference</span>
              </div>
              <div className="space-y-2">
                <h4 className="font-display text-2xl font-black">
                  Ready to See What Top Students Use?
                </h4>
                <p className="text-xs opacity-75 leading-relaxed">
                  Join dedicated students across the country who have transformed their daily study habits.
                </p>
              </div>
              <Button asChild size="lg" className="w-full h-13 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-brand text-white font-black text-base shadow-xl hover:brightness-110 active:scale-95 transition">
                <Link to="/auth">
                  Enter Study Spark Free →
                </Link>
              </Button>
              <p className="text-[11px] opacity-60 font-medium">Free to get started · Instant access in your browser</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── THE 4-STEP STUDY HABIT LOOP ── */}
      <section id="habit-loop" className="border-t border-border/80 px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-brand">The Daily Rhythm</span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-foreground">
              One Proven Session at a Time.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {studyLoopSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="rounded-3xl border border-border/80 bg-card p-6 space-y-3 relative group hover:border-brand/40 hover:shadow-md transition duration-200">
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-2xl bg-brand/10 text-brand grid place-items-center font-bold">
                      <Icon className="size-5" />
                    </div>
                    <span className="font-display text-2xl font-black text-muted-foreground/40">{step.step}</span>
                  </div>
                  <h3 className="font-display text-lg font-black text-foreground pt-2">{step.title}</h3>
                  <p className="text-xs font-semibold leading-relaxed text-muted-foreground">{step.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CLOSING CTA BANNER ── */}
      <section className="bg-gradient-to-r from-brand via-orange-600 to-amber-600 px-5 py-16 text-white sm:px-8 sm:py-20 shadow-inner">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-black uppercase">
              <Sparkles className="size-3.5" />
              <span>Ready When You Are</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Your Next Focused Hour Starts Right Here.
            </h2>
            <p className="text-sm sm:text-base font-semibold text-white/85 max-w-xl">
              Turn your study time into unstoppable momentum. Join your circle, start your timer, and let your spark grow.
            </p>
          </div>
          <div>
            <Button asChild size="lg" className="h-13 rounded-2xl bg-slate-950 px-8 text-base font-black text-white hover:bg-slate-900 shadow-xl active:scale-95 transition">
              <Link to="/auth">
                Enter Study Spark Free <ArrowRight className="size-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-border/80 px-5 py-8 text-center text-xs font-bold text-muted-foreground space-y-1">
        <p>Made for focused students. Keep your spark alive.</p>
        <p className="text-[11px] opacity-75">Study Partner · Smart Timer · AI Assistance · Ghost Peer · 48 Evolution Companions · Exam Hub</p>
      </footer>
    </div>
  );
}
