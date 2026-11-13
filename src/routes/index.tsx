import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Crown,
  Flame,
  Ghost,
  Layers,
  MessageCircle,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TimerReset,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useUser } from "@/lib/auth";
import { captureReferralFromUrl } from "@/lib/referrals";
import { ThemeToggle } from "@/components/AppShell";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";
import { EncryptedText } from "@/components/ui/encrypted-text";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Study Spark — The Ultimate Study Operating System for JEE & NEET Rankers" },
      {
        name: "description",
        content:
          "All-in-one prep suite: Authentic NTA CBT Simulators, 21,300+ Spark Engine PYQs with step-by-step LaTeX derivations, 24/7 AI Tutor, Ghost Peer Study Rival, 48 Evolution Companions, and 100% Ad-Free study halls.",
      },
      { property: "og:title", content: "Study Spark — The Ultimate Study Operating System for JEE & NEET Rankers" },
      {
        property: "og:description",
        content: "Authentic NTA CBT Simulators, 21.3k PYQs with LaTeX solutions, AI Tutor, Ghost Peer, and 48 Evolution Companions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const flagshipPillars = [
  {
    icon: Zap,
    title: "SparkPrep CBT Simulators",
    tag: "NTA AUTHENTIC",
    copy: "Full-length 3-hour computer-based test simulator matching exact NTA hall rules, sectional navigation, question palettes, negative marking, and instant percentile scorecards.",
    color: "from-amber-500/20 to-orange-500/20 text-amber-500 border-amber-500/30",
    badge: "Official Mocks",
  },
  {
    icon: Target,
    title: "Spark Engine (21,300+ PYQs)",
    tag: "160 TOPIC CLUSTERS",
    copy: "Reverse-engineered FAISS topic precision engine. Filter by Tier 1 (120 marks NIT), Tier 2 (240 marks), or Tier 3 (280 marks) with instant step-by-step LaTeX derivations.",
    color: "from-blue-500/20 to-indigo-500/20 text-blue-500 border-blue-500/30",
    badge: "2000–2026 PYQs",
  },
  {
    icon: Brain,
    title: "24/7 Spark AI Tutor",
    tag: "INSTANT CLARITY",
    copy: "Stuck on a tricky physics derivation or organic mechanism? Spark AI breaks down complex concepts step-by-step, explains formulas, and creates targeted drill questions.",
    color: "from-purple-500/20 to-pink-500/20 text-purple-500 border-purple-500/30",
    badge: "AI Powered",
  },
  {
    icon: Ghost,
    title: "Ghost Peer & Study Partner",
    tag: "NEVER STUDY ALONE",
    copy: "Study accountability reimagined: a virtual desk rival replays yesterday's top-ranker focus rhythm to silently challenge you and destroy procrastination.",
    color: "from-violet-500/20 to-cyan-500/20 text-violet-400 border-violet-500/30",
    badge: "Accountability",
  },
  {
    icon: Award,
    title: "48 Evolution Companions",
    tag: "GAMIFIED STUDY GRIND",
    copy: "Turn focused study hours into companion XP. Hatch study eggs and evolve them from trainees into Cybernetic Ronin, Lumen Scholar, and Solar Phoenix Emperor.",
    color: "from-emerald-500/20 to-green-500/20 text-emerald-500 border-emerald-500/30",
    badge: "48 Avatars",
  },
  {
    icon: ShieldCheck,
    title: "100% Ad-Free Sanctuary",
    tag: "ZERO DISTRACTIONS",
    copy: "Zero banner ads, zero video interruptions, zero sponsored spam. Enter an uninterrupted deep-work flow state with ambient focus audio and multiplayer study halls.",
    color: "from-rose-500/20 to-amber-500/20 text-rose-500 border-rose-500/30",
    badge: "Pure Focus",
  },
];

const studyLoopSteps = [
  {
    step: "01",
    title: "Shape Your Syllabus",
    copy: "Rate every chapter from 1 to 3 stars. Our Exam Hub automatically flags weak chapters and deleted NTA syllabus topics.",
    icon: BookOpenCheck,
  },
  {
    step: "02",
    title: "Solve Precision PYQs",
    copy: "Practice 130 to 430 topic PYQs in one click. Reveal instant LaTeX derivations, toggle answers with 'A', and bookmark with 'B'.",
    icon: Target,
  },
  {
    step: "03",
    title: "Test Under NTA Conditions",
    copy: "Launch full-length timed CBT mocks. Experience the exact exam hall interface, negative scoring, and percentile rank predictors.",
    icon: Zap,
  },
  {
    step: "04",
    title: "Evolve & Compete",
    copy: "Watch your study companion evolve as you log focus blocks. Climb study circle leaderboards alongside students across India.",
    icon: Trophy,
  },
];

function Landing() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const [demo, setDemo] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/focus", replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setDemo((seconds) => {
        if (seconds <= 1) {
          setRunning(false);
          return 25 * 60;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const mm = String(Math.floor(demo / 60)).padStart(2, "0");
  const ss = String(demo % 60).padStart(2, "0");

  return (
    <main className="landing-page min-h-screen overflow-hidden bg-cream text-ink">
      {/* ── STICKY TOP NAV ── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-cream/90 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Brand />
          <div className="flex items-center gap-3">
            <Link
              to="/premium"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black bg-gradient-to-r from-amber-500/15 to-brand/15 text-brand border border-brand/30 hover:bg-brand/20 transition"
            >
              <Crown className="size-3.5 text-amber-500 animate-bounce" />
              <span>SparkX PRO (₹49)</span>
            </Link>
            <Button asChild size="sm" variant="ghost" className="rounded-full px-4 font-extrabold">
              <Link to="/auth">Sign in</Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── HERO SECTION (TECH GIANT STANDARD) ── */}
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
        <div className="relative z-10 text-center lg:text-left space-y-6">
          {/* Release Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-gradient-to-r from-brand/10 via-amber-500/10 to-brand/10 px-4 py-1.5 text-xs font-black text-brand shadow-sm">
            <Sparkles className="size-3.5 text-amber-500 animate-pulse" />
            <EncryptedText
              text="⚡ Spark Engine 2.0: 21.3k PYQs & NTA Simulators Live"
              revealDelayMs={25}
              encryptedClassName="text-brand/40"
              revealedClassName="text-brand"
            />
          </div>

          {/* Main Hero Headline */}
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black leading-[1.05] tracking-tight">
            The Ultimate Study OS for{" "}
            <span className="bg-gradient-to-r from-brand via-amber-500 to-rose-500 bg-clip-text text-transparent">
              JEE & NEET Rankers.
            </span>
          </h1>

          {/* Value Subtitle */}
          <p className="mx-auto max-w-xl text-base sm:text-lg font-semibold leading-relaxed text-ink/70 lg:mx-0">
            Authentic NTA CBT Mock Tests, 21,300+ Topic Precision PYQs with LaTeX solutions, 24/7 AI Tutor, Ghost Study Rival, 48 Evolution Companions, and zero-distraction focus halls.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 sm:justify-center lg:justify-start pt-2">
            <MagneticButton strength={0.4} maxDistance={50} className="inline-block w-auto">
              <Button asChild size="lg" className="landing-cta h-14 rounded-2xl px-7 text-base font-black shadow-lg hover:brightness-110 active:scale-95 transition">
                <Link to="/auth">
                  Start Studying Free <ArrowRight className="size-5 ml-2" />
                </Link>
              </Button>
            </MagneticButton>

            <Button asChild size="lg" variant="outline" className="h-14 rounded-2xl border-2 border-brand/30 bg-card px-6 text-base font-black text-foreground hover:bg-brand/5 shadow-sm active:scale-95 transition">
              <Link to="/premium" className="flex items-center gap-2">
                <Crown className="size-4 text-amber-500" />
                <span>Explore SparkX PRO</span>
                <span className="text-[10px] bg-amber-500 text-white font-black px-2 py-0.5 rounded-full">₹49 Launch</span>
              </Link>
            </Button>
          </div>

          {/* Trust Checkmarks */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-bold text-ink/65 lg:justify-start pt-2">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> 21,300+ Official PYQs</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> Authentic NTA CBT Format</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> 100% Ad-Free</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> 48 Evolution Companions</span>
          </div>
        </div>

        {/* Hero Interactive Timer & Stats Card */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -right-8 -top-8 size-32 rounded-full bg-accent/35 blur-3xl" />
          <div className="absolute -bottom-6 -left-6 size-24 rotate-12 rounded-2xl bg-mint/70 blur-2xl" />
          <div className="relative overflow-hidden rounded-[36px] border-2 border-ink bg-ink p-6 text-cream shadow-[10px_10px_0_var(--accent)] sm:p-8">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-cream/70">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                Live Focus Sprint
              </span>
              <span className="inline-flex items-center gap-1 text-accent"><Flame className="size-4 fill-accent" /> Streak Sync</span>
            </div>

            {/* Interactive Timer Knob */}
            <Button
              type="button"
              onClick={() => setRunning((value) => !value)}
              aria-label={running ? "Pause sample timer" : "Start sample timer"}
              variant="ghost"
              className="relative mx-auto mt-6 grid h-52 w-52 place-items-center rounded-full p-0 hover:bg-transparent"
            >
              {running && <span className="pulse-ring absolute inset-0 rounded-full bg-brand/35 animate-ping" />}
              <span className="relative grid size-44 place-items-center rounded-full bg-brand text-brand-foreground shadow-[0_8px_0_color-mix(in_oklab,var(--brand),var(--ink)_35%)] transition-transform duration-200 hover:scale-[1.03] active:scale-95">
                <span>
                  <span className="block font-display text-5xl font-black tabular-nums tracking-tight">{mm}:{ss}</span>
                  <span className="mt-2 block text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                    {running ? "Tap to pause" : "Tap to test focus"}
                  </span>
                </span>
              </span>
            </Button>

            {/* Micro Stats */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-cream/15 pt-5 text-center">
              <div>
                <strong className="block text-lg font-black text-accent">21.3k+</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Precision PYQs</span>
              </div>
              <div>
                <strong className="block text-lg font-black text-mint">160</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Topic Clusters</span>
              </div>
              <div>
                <strong className="block text-lg font-black text-brand">48</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Companions</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ── */}
      <section className="border-y border-border/70 bg-card/60 backdrop-blur-md px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-foreground">21,305</span>
            <p className="text-xs font-bold text-muted-foreground">Past Year Questions Cataloged</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-brand">160 Clusters</span>
            <p className="text-xs font-bold text-muted-foreground">FAISS High-ROI Strategy Topics</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-emerald-500">100% Ad-Free</span>
            <p className="text-xs font-bold text-muted-foreground">Zero Interruption Sanctuary</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-display text-2xl sm:text-3xl font-black text-amber-500">₹49 Only</span>
            <p className="text-xs font-bold text-muted-foreground">Unbeatable Early Bird Access</p>
          </div>
        </div>
      </section>

      {/* ── THE 6 FLAGSHIP PILLARS (TECH GIANT GRID) ── */}
      <section className="bg-card px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/20">
                Engineered for Peak Scores
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-black text-foreground tracking-tight">
                Six Pillars. Zero Compromises.
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-muted-foreground max-w-md">
              Every tool in Study Spark is crafted to maximize your score per hour studied, whether practicing high-yield PYQs or entering timed NTA CBT simulations.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {flagshipPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-3xl border border-border/80 bg-background/80 p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-brand/40 transition-all duration-300 space-y-4 group relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <div className={`size-12 rounded-2xl grid place-items-center font-bold border ${pillar.color} transition-transform group-hover:scale-105`}>
                      <Icon className="size-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {pillar.badge}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black tracking-widest uppercase text-muted-foreground block mb-1">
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

      {/* ── UNBEATABLE PRO VALUE PROPOSITION ── */}
      <section className="bg-ink px-5 py-16 text-cream sm:px-8 sm:py-24 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 size-96 rounded-full bg-brand/10 blur-3xl pointer-events-none" />
        <div className="mx-auto max-w-6xl space-y-10 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Crown className="size-3.5 text-amber-400" />
              <span>No One Can Beat This Price With This Many Features</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
              Built to Be the GOAT of Student Prep.
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-cream/70 leading-relaxed">
              Why pay ₹10,000+ for coaching test portals and extra for timer apps when you get every single tool in one unified, ad-free platform starting at ₹49?
            </p>
          </div>

          {/* Pricing Value Card */}
          <div className="rounded-[32px] border-2 border-brand/40 bg-white/5 p-6 sm:p-10 backdrop-blur-xl shadow-2xl grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="font-display text-2xl sm:text-3xl font-black text-cream">
                What's Unlocked in SparkX PRO:
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-cream/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>21,300+ Spark Engine PYQs</strong> with instant LaTeX derivations</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>Authentic NTA CBT Mock Test Simulators</strong> with real timers</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>24/7 Unlimited Spark AI Tutor</strong> for doubt solving</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>Ghost Study Peer & Study Partner</strong> accountability desk</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>48 Evolution Companions & 2x Spark Orbs</strong> boost rate</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  <span><strong>100% Ad-Free, Zero-Distraction</strong> hyper-focus sanctuary</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8 text-center space-y-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-400/15 border border-amber-400/30 px-3 py-1 rounded-full">
                🔥 Early Bird Launch Offer
              </span>
              <div>
                <span className="font-display text-5xl font-black text-white">₹49</span>
                <span className="text-xs text-cream/50 ml-2 line-through font-bold">₹999</span>
                <p className="text-[11px] text-cream/60 mt-1 font-semibold">One-time launch price for the first 49 students</p>
              </div>
              <Button asChild size="lg" className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-500 to-brand text-white font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition">
                <Link to="/premium">
                  Claim Your VIP Pass Now →
                </Link>
              </Button>
              <p className="text-[10px] text-cream/40 font-medium">Instant Razorpay activation · No recurring subscription traps</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── THE 4-STEP REPEATABLE STUDY LOOP ── */}
      <section className="bg-card px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-brand">The Winning Framework</span>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              One Proven Session at a Time.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {studyLoopSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="rounded-3xl border border-border/80 bg-background p-6 space-y-3 relative group hover:border-brand/40 transition">
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-2xl bg-brand/10 text-brand grid place-items-center font-bold">
                      <Icon className="size-5" />
                    </div>
                    <span className="font-display text-2xl font-black text-muted-foreground/30">{step.step}</span>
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
              <span>Ready to Level Up Your Rank?</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Your Next Focused Hour Starts Right Here.
            </h2>
            <p className="text-sm sm:text-base font-semibold text-white/85 max-w-xl">
              Join thousands of serious JEE & NEET aspirants. Start tracking chapters, solving precision PYQs, and building unstoppable momentum.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="h-14 rounded-2xl bg-slate-950 px-8 text-base font-black text-white hover:bg-slate-900 shadow-xl active:scale-95 transition">
              <Link to="/auth">
                Enter Study Spark Free <ArrowRight className="size-5 ml-2" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="h-14 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-black text-base border border-white/30 active:scale-95 transition">
              <Link to="/premium">
                <Crown className="size-4 mr-2 text-amber-300" />
                Get SparkX PRO
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-cream border-t border-border/60 px-5 py-8 text-center text-xs font-bold text-ink/50 space-y-1">
        <p>Made with passion for focused students. Keep your spark alive.</p>
        <p className="text-[11px] text-ink/40">SparkPrep · Spark Engine · Spark AI · 21,300+ PYQs · NTA Authentic CBT Format</p>
      </footer>
    </main>
  );
}
