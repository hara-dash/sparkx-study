import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Flame,
  Ghost,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TimerReset,
  Trophy,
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

export const Route = createFileRoute("/index/backup")({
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
    copy: "Solve high-yield topic clusters with instant LaTeX step-by-step derivations and full CBT mocks.",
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
              to="/auth"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-brand/10 text-brand border border-brand/25 hover:bg-brand/20 transition"
            >
              <Sparkles className="size-3.5 text-amber-500 animate-pulse" />
              <span>Enter Study App</span>
            </Link>
            <Button asChild size="sm" variant="ghost" className="rounded-full px-4 font-extrabold text-sm">
              <Link to="/auth">Sign in</Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── HERO SECTION (FOCUSED ON STUDY PARTNER & TIMER) ── */}
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
        {/* Background glow decoration */}
        <div className="absolute top-10 left-1/3 -z-10 size-96 rounded-full bg-brand/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 text-center lg:text-left space-y-6">
          {/* Cyber Pill Release Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-gradient-to-r from-brand/10 via-amber-500/10 to-brand/10 px-4 py-1.5 text-xs font-black text-brand shadow-sm">
            <Sparkles className="size-3.5 text-amber-500 animate-pulse" />
            <EncryptedText
              text="⚡ Built for deep focus, study streaks & rankers"
              revealDelayMs={30}
              encryptedClassName="text-brand/40"
              revealedClassName="text-brand"
            />
          </div>

          {/* Main Hero Headline */}
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black leading-[1.04] tracking-tight">
            Make focus feel{" "}
            <span className="bg-gradient-to-r from-brand via-amber-500 to-accent bg-clip-text text-transparent">
              rewarding.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto max-w-xl text-base sm:text-lg font-semibold leading-relaxed text-ink/70 lg:mx-0">
            Plan your session. Start the timer. Study alongside virtual ghost peers, 24/7 AI assistance, and 48 mythical companions that evolve with every minute you focus.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 sm:justify-center lg:justify-start pt-2">
            <MagneticButton strength={0.4} maxDistance={50} className="inline-block w-auto">
              <Button asChild size="lg" className="landing-cta h-14 rounded-2xl px-7 text-base font-black shadow-lg hover:brightness-110 active:scale-95 transition">
                <Link to="/auth">
                  Start Your First Session <ArrowRight className="size-5 ml-2" />
                </Link>
              </Button>
            </MagneticButton>

            <Button asChild size="lg" variant="outline" className="h-14 rounded-2xl border-2 border-brand/30 bg-card px-6 text-base font-black text-foreground hover:bg-brand/5 shadow-sm active:scale-95 transition">
              <a href="#features" className="flex items-center gap-2">
                <Target className="size-4 text-brand" />
                <span>Explore Features</span>
              </a>
            </Button>
          </div>

          {/* Trust Checkmarks */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-bold text-ink/65 lg:justify-start pt-2">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> Free to Start</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> Virtual Study Partner</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> 24/7 AI Tutor</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> 48 Evolution Companions</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" /> Built for JEE & NEET Rankers</span>
          </div>
        </div>

        {/* Hero Interactive Timer & Stats Card (Animated 3D feel) */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -right-8 -top-8 size-32 rounded-full bg-accent/35 blur-3xl" />
          <div className="absolute -bottom-6 -left-6 size-24 rotate-12 rounded-2xl bg-mint/70 blur-2xl" />
          <div className="relative overflow-hidden rounded-[36px] border-2 border-ink bg-ink p-6 text-cream shadow-[10px_10px_0_var(--accent)] sm:p-8">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-cream/70">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                Live Focus Sprint
              </span>
              <span className="inline-flex items-center gap-1 text-accent">
                <Flame className="size-4 fill-accent animate-bounce" /> Keep The Streak
              </span>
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
                <strong className="block text-lg font-black text-accent">+10</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Sparks/Hour</span>
              </div>
              <div>
                <strong className="block text-lg font-black text-mint">25m</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Sprint Block</span>
              </div>
              <div>
                <strong className="block text-lg font-black text-brand">1🔥</strong>
                <span className="text-[10px] font-bold text-cream/50 uppercase">Daily Streak</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP (MYSTERY & SUSPENSE, NO PRICING) ── */}
      <section className="border-y border-border/70 bg-card/60 backdrop-blur-md px-5 py-6 sm:px-8">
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
            <span className="font-display text-2xl sm:text-3xl font-black text-purple-500">Multiplayer</span>
            <p className="text-xs font-bold text-muted-foreground">Ghost Peer & Study Desks</p>
          </div>
        </div>
      </section>

      {/* ── THE 6 FLAGSHIP PILLARS (WITH 3D INTERACTIVE TILT ANIMATION) ── */}
      <section id="features" className="bg-card px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-brand px-3 py-1 rounded-full bg-brand/10 border border-brand/20">
                Crafted For Serious Focus
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-black text-foreground tracking-tight">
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
                <CardContainer key={pillar.title} containerClassName="py-0" className="w-full">
                  <CardBody className="h-full w-full rounded-3xl border border-border/80 bg-background/90 p-6 sm:p-7 shadow-sm hover:shadow-2xl hover:border-brand/40 transition-all duration-300 space-y-4 group relative overflow-hidden backdrop-blur-xl">
                    <div className="flex items-center justify-between">
                      <CardItem
                        translateZ={35}
                        className={`size-13 rounded-2xl grid place-items-center font-bold border ${pillar.color} transition-transform group-hover:scale-110 shadow-sm`}
                      >
                        <Icon className="size-6" />
                      </CardItem>
                      <CardItem translateZ={25}>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/40">
                          {pillar.badge}
                        </span>
                      </CardItem>
                    </div>

                    <CardItem translateZ={30} className="space-y-1">
                      <span className="text-[10px] font-black tracking-widest uppercase text-brand block">
                        {pillar.tag}
                      </span>
                      <h3 className="font-display text-xl font-black text-foreground group-hover:text-brand transition-colors">
                        {pillar.title}
                      </h3>
                    </CardItem>

                    <CardItem as="p" translateZ={20} className="text-xs sm:text-sm font-medium leading-relaxed text-muted-foreground">
                      {pillar.copy}
                    </CardItem>
                  </CardBody>
                </CardContainer>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── THE SUSPENSE / VAULT ARSENAL SECTION (NO PRICING - PURE CURIOSITY) ── */}
      <section className="bg-ink px-5 py-16 text-cream sm:px-8 sm:py-24 relative overflow-hidden">
        {/* Ambient background particles */}
        <div className="absolute top-0 right-1/4 size-96 rounded-full bg-brand/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 size-72 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-6xl space-y-10 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/20 text-brand-foreground border border-brand/40">
              <Star className="size-3.5 fill-current text-amber-400" />
              <span>The Classified Ranker Arsenal</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
              The Secret Weapon You Didn't Know You Needed.
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-cream/70 leading-relaxed">
              Step inside Study Spark and discover what happens when you combine AI study assistance, ghost desk rivals, and 21,300+ topic-precision PYQs into one distraction-free sanctuary.
            </p>
          </div>

          {/* Interactive Vault Teaser Card */}
          <div className="rounded-[32px] border-2 border-brand/40 bg-white/5 p-6 sm:p-10 backdrop-blur-2xl shadow-2xl grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="font-display text-2xl sm:text-3xl font-black text-cream">
                What's Waiting Inside The App:
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm font-semibold text-cream/80">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>The 21,300+ Precision PYQ Engine:</strong> Topic-filtered question clusters with instant step-by-step LaTeX derivations.</span>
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

            {/* Suspense Curiosity Box */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8 text-center space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/20 px-3 py-1 rounded-full">
                <Sparkles className="size-3.5 text-amber-400" />
                <span>Experience The Difference</span>
              </div>
              <div className="space-y-2">
                <h4 className="font-display text-2xl sm:text-3xl font-black text-white">
                  Ready to See What Top Students Use?
                </h4>
                <p className="text-xs text-cream/65 leading-relaxed">
                  Join dedicated students across the country who have transformed their daily study habits.
                </p>
              </div>
              <MagneticButton strength={0.4} maxDistance={40}>
                <Button asChild size="lg" className="w-full h-14 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-brand text-white font-black text-base shadow-xl hover:brightness-110 active:scale-95 transition">
                  <Link to="/auth">
                    Enter Study Spark Free →
                  </Link>
                </Button>
              </MagneticButton>
              <p className="text-[11px] text-cream/40 font-medium">Free to get started · Instant access in your browser</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── THE 4-STEP REPEATABLE STUDY LOOP ── */}
      <section className="bg-card px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-brand">The Daily Rhythm</span>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-foreground tracking-tight">
              One Proven Session at a Time.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {studyLoopSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="rounded-3xl border border-border/80 bg-background p-6 space-y-3 relative group hover:border-brand/40 hover:shadow-lg transition duration-200">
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
              <span>Ready When You Are</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Your Next Focused Hour Starts Right Here.
            </h2>
            <p className="text-sm sm:text-base font-semibold text-white/85 max-w-xl">
              Turn your study time into unstoppable momentum. Join your circle, start your timer, and let your spark grow.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <MagneticButton strength={0.4} maxDistance={40}>
              <Button asChild size="lg" className="h-14 rounded-2xl bg-slate-950 px-8 text-base font-black text-white hover:bg-slate-900 shadow-xl active:scale-95 transition">
                <Link to="/auth">
                  Enter Study Spark Free <ArrowRight className="size-5 ml-2" />
                </Link>
              </Button>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-cream border-t border-border/60 px-5 py-8 text-center text-xs font-bold text-ink/50 space-y-1">
        <p>Made for focused students. Keep your spark alive.</p>
        <p className="text-[11px] text-ink/40">Study Partner · Smart Timer · AI Assistance · Ghost Peer · 48 Evolution Companions</p>
      </footer>
    </main>
  );
}