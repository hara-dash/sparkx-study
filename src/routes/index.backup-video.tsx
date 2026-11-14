import { useEffect, useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";

export const Route = createFileRoute("/index/backup-video")({
  staticData: { sitemap: true },
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://db.onlinewebfonts.com/c/8cb707a9b8a73f8a7403336b861c3074?family=BubbledotICG-FinePos",
      },
      {
        rel: "stylesheet",
        href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
        integrity: "sha512-SnH5WK+bZxgPHs44uWIX+LLJAJ9/2PkPKZ5QiAj6Ta86w+fsb2TkcmfRyVX3pBnMFcV7oQPJkl9QevSCWr3W6A==",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
    meta: [
      { title: "Study Spark — Intelligence Designed To Study" },
      {
        name: "description",
        content:
          "Build applications that reason, adapt and collaborate using a modular AI platform and pomodoro study companion designed for unstoppable focus.",
      },
      { property: "og:title", content: "Study Spark — Intelligence Designed To Study" },
      {
        property: "og:description",
        content: "Smart focus timer, ghost study peer, 24/7 AI assistance, 48 evolving companions, and 100% ad-free study sanctuary.",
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
    color: "from-violet-500/20 to-cyan-500/20 text-violet-400 border-violet-500/30",
  },
  {
    icon: Brain,
    title: "24/7 Spark AI Assistant",
    tag: "INSTANT STUDY CLARITY",
    copy: "Stuck on a tricky problem, formula derivation, or concept? Spark AI provides step-by-step breakdowns, explanations, and custom drill questions.",
    badge: "AI Powered",
    color: "from-purple-500/20 to-pink-500/20 text-purple-400 border-purple-500/30",
  },
  {
    icon: Award,
    title: "48 Evolution Companions",
    tag: "GAMIFIED STUDY GRIND",
    copy: "Turn every focused study session into companion XP. Hatch mythical eggs and evolve them from trainees into God-Tier warriors like Cyber Ronin and Solar Phoenix.",
    badge: "48 Avatars",
    color: "from-emerald-500/20 to-teal-500/20 text-emerald-400 border-emerald-500/30",
  },
  {
    icon: Zap,
    title: "Exam Hub & CBT Simulators",
    tag: "PRECISION EXAM PREP",
    copy: "Engineered for JEE, NEET & competitive rankers. Access 21,300+ topic PYQs, rate chapter mastery, and simulate real 3-hour timed NTA exams.",
    badge: "21.3k PYQs",
    color: "from-amber-500/20 to-orange-500/20 text-amber-400 border-amber-500/30",
  },
  {
    icon: ShieldCheck,
    title: "100% Ad-Free Sanctuary",
    tag: "ZERO DISTRACTIONS",
    copy: "Zero banner ads, zero video interruptions, zero sponsored spam. Enter an uninterrupted deep-work chamber designed for maximum retention.",
    badge: "Pure Focus",
    color: "from-rose-500/20 to-red-500/20 text-rose-400 border-rose-500/30",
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

/* ── 4 Stat Cards for Footer ── */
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
    label: "Autonomous AI Tutor",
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

function Landing() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [animatedStats, setAnimatedStats] = useState<string[]>(["0min", "0%", "0/7", "0.0k"]);

  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/focus", replace: true });
  }, [user, loading, navigate]);

  // Video autoplay assurance
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const p = video.play();
    if (p !== undefined) {
      p.catch(() => {
        const resume = () => {
          video.play().catch(() => {});
          window.removeEventListener("click", resume);
          window.removeEventListener("touchstart", resume);
        };
        window.addEventListener("click", resume);
        window.addEventListener("touchstart", resume);
      });
    }
  }, []);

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
      const duration = 1500 + index * 80;
      const delay = 480 + index * 90;

      setTimeout(() => {
        let start: number | null = null;
        function step(timestamp: number) {
          start ||= timestamp;
          const elapsed = timestamp - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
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

  // Close mobile menu on escape or resize
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    function handleResize() {
      if (window.innerWidth > 720) setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="landing-root bg-black text-white min-h-screen relative font-sans selection:bg-white/20 selection:text-white">
      {/* ── Exact CloudFront Background Video ── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-black" aria-hidden="true">
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0 opacity-60"
          autoPlay
          muted
          loop
          playsInline
        >
          <source
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260809_012548_ef22562c-c0ae-4816-ad9d-f8922af4e6a7.mp4"
            type="video/mp4"
          />
        </video>
        {/* Soft cinematic vignette overlay */}
        <div className="absolute inset-0 bg-radial-[circle_at_50%_15%] from-black/25 via-black/75 to-black pointer-events-none" />
      </div>

      {/* ── Viewport 1: The Iconic Single-Viewport Screen (Header + Hero + Stats) ── */}
      <div className="relative z-10 flex flex-col items-center justify-between min-h-[100vh] min-h-[100dvh] px-[clamp(14px,3vw,32px)] py-[clamp(16px,2.4vh,28px)] overflow-hidden">
        {/* 1) Header */}
        <header
          className="flex items-center justify-center max-w-[720px] w-full gap-[clamp(18px,2.8vw,28px)] shrink-0 z-20 max-[720px]:justify-between"
          style={{ animation: "slideDown 0.7s cubic-bezier(0.22, 1, 0.36, 1) both" }}
        >
          {/* Logo (circular button) */}
          <Link
            to="/"
            className="group relative size-[clamp(40px,4.4vw,46px)] max-[720px]:size-[48px] rounded-full bg-white shadow-[0_4px_14px_rgba(0,0,0,0.16)] grid place-items-center shrink-0 transition-transform duration-250 hover:scale-[1.04]"
            aria-label="Study Spark Home"
          >
            <img
              src="/assets/logo.webp"
              alt=""
              width={52}
              height={52}
              className="w-[72%] h-[72%] object-contain block transition-transform group-hover:scale-105"
            />
          </Link>

          {/* Desktop Nav Pill (white) */}
          <nav
            className="hidden min-[721px]:flex items-center justify-around bg-white h-[clamp(44px,5.2vw,48px)] max-w-[430px] flex-1 px-2.5 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.16)]"
            aria-label="Main Navigation"
          >
            <a
              href="#"
              className="relative px-3 py-1.5 font-medium text-[clamp(13px,1.4vw,15px)] text-[#2e2e2e] opacity-100 tracking-[-0.01em] transition-opacity"
            >
              Focus
              {/* Three 3x3px black dots active indicator */}
              <span
                className="absolute bottom-[5px] left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-black shadow-[-5px_0_0_#000,5px_0_0_#000]"
                aria-hidden="true"
              />
            </a>
            <a
              href="#features"
              className="px-3 py-1.5 font-medium text-[clamp(13px,1.4vw,15px)] text-[#2e2e2e] opacity-50 hover:opacity-75 tracking-[-0.01em] transition-opacity"
            >
              Partner
            </a>
            <a
              href="#features"
              className="px-3 py-1.5 font-medium text-[clamp(13px,1.4vw,15px)] text-[#2e2e2e] opacity-50 hover:opacity-75 tracking-[-0.01em] transition-opacity"
            >
              Exam Hub
            </a>
            <a
              href="#features"
              className="px-3 py-1.5 font-medium text-[clamp(13px,1.4vw,15px)] text-[#2e2e2e] opacity-50 hover:opacity-75 tracking-[-0.01em] transition-opacity"
            >
              Companions
            </a>
          </nav>

          {/* Desktop Sign in (dark pill) */}
          <Button
            asChild
            className="hidden min-[721px]:inline-flex items-center justify-center bg-[#28282a] text-[#c8c8c8] hover:bg-[#323234] hover:text-white h-[clamp(44px,5.2vw,48px)] px-[clamp(18px,2.2vw,24px)] rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.16)] font-medium text-[clamp(13px,1.4vw,15px)] tracking-[-0.01em] border-0 transition duration-200 hover:-translate-y-0.5"
          >
            <Link to="/auth">Sign in</Link>
          </Button>

          {/* Mobile Menu Button (<=720px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`min-[721px]:hidden size-12 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.16)] border-0 flex flex-col items-center justify-center gap-1.5 transition-colors ${
              mobileMenuOpen ? "bg-white" : "bg-[#28282a]"
            }`}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <span
              className={`w-[18px] h-[1.5px] rounded-sm transition-all duration-250 ${
                mobileMenuOpen ? "bg-black translate-y-[8px] rotate-45" : "bg-white"
              }`}
            />
            <span
              className={`w-[18px] h-[1.5px] rounded-sm transition-all duration-250 ${
                mobileMenuOpen ? "opacity-0" : "bg-white"
              }`}
            />
            <span
              className={`w-[18px] h-[1.5px] rounded-sm transition-all duration-250 ${
                mobileMenuOpen ? "bg-black -translate-y-[8px] -rotate-45" : "bg-white"
              }`}
            />
          </button>
        </header>

        {/* 2) Hero (center) */}
        <main className="flex-1 flex flex-col items-center justify-center text-center max-w-[900px] w-full my-auto z-10">
          {/* Trust row */}
          <div
            className="inline-flex items-center mb-[clamp(16px,2.5vh,26px)] select-none"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.05s",
            }}
          >
            <div className="inline-flex items-center">
              {/* Avatar 1 */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-[#28282a] border border-white/40 p-[5px] grid place-items-center shrink-0 z-10 transition-transform duration-350 hover:-translate-y-0.5"
                title="Microsoft"
              >
                <div className="w-full h-full rounded-full bg-white grid place-items-center">
                  <i className="fa-brands fa-microsoft text-[#111] text-[clamp(12px,1.5vw,14px)]" />
                </div>
              </div>

              {/* Avatar 2 */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-[#28282a] border border-white/40 p-[5px] grid place-items-center shrink-0 z-20 -ml-[clamp(15px,1.9vw,18px)] transition-transform duration-350 hover:-translate-y-1"
                title="Amazon"
              >
                <div className="w-full h-full rounded-full bg-white grid place-items-center">
                  <i className="fa-brands fa-amazon text-[#111] text-[clamp(12px,1.5vw,14px)]" />
                </div>
              </div>

              {/* Avatar 3 */}
              <div
                className="size-[clamp(36px,4.5vw,42px)] max-[420px]:size-[34px] rounded-full bg-[#28282a] border border-white/40 p-[5px] grid place-items-center shrink-0 z-30 -ml-[clamp(15px,1.9vw,18px)] transition-transform duration-350 hover:-translate-y-0.5"
                title="Google"
              >
                <div className="w-full h-full rounded-full bg-white grid place-items-center">
                  <i className="fa-brands fa-google text-[#111] text-[clamp(12px,1.5vw,14px)]" />
                </div>
              </div>
            </div>

            {/* Trust Pill */}
            <div className="h-[clamp(36px,4.5vw,42px)] max-[420px]:h-[34px] bg-[#28282a] border border-white/40 rounded-full -ml-[clamp(15px,1.9vw,18px)] pl-[clamp(21px,2.6vw,25px)] pr-[clamp(16px,2vw,20px)] inline-flex items-center text-[#c4c2c3] text-[clamp(12px,1.4vw,13.5px)] max-[420px]:text-[12px] font-medium whitespace-nowrap">
              <span>Trusted by 10,000+ Focused Students</span>
            </div>
          </div>

          {/* Headline (exact 2 lines in retro dot-matrix Bubbledot font) */}
          <h1
            className="text-white text-[clamp(28px,6.2vw,80px)] tracking-[-0.04em] max-[720px]:tracking-[-0.08em] max-[420px]:tracking-[-0.09em] leading-[1.12] max-[720px]:leading-[1.05] max-[420px]:leading-[1.04] whitespace-nowrap overflow-hidden m-0 select-none"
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
              className="block opacity-0"
              style={{
                animation: "headlineFade 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                animationDelay: "0.3s",
              }}
            >
              REWARDING
            </span>
          </h1>

          {/* Subhead */}
          <p
            className="max-w-[min(500px,92%)] text-[#d0d0d0] opacity-80 text-[clamp(calc(13.5px+2pt),calc(1.55vw+2pt),calc(16.5px+2pt))] leading-[1.55] font-normal my-[clamp(14px,2vh,22px)] mx-auto"
            style={{
              animation: "reveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.28s",
            }}
          >
            Build unstoppable study streaks, conquer your toughest subjects with 24/7 AI assistance,
            and level up with 48 mythical study companions.
          </p>

          {/* Glowing CTA Button */}
          <div
            className="inline-block mt-1"
            style={{
              animation: "revealPulse 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              animationDelay: "0.4s",
            }}
          >
            <MagneticButton strength={0.4} maxDistance={50} className="inline-block w-auto">
              <Button
                asChild
                className="h-auto bg-white text-black hover:bg-white hover:text-black font-semibold text-[clamp(13.5px,1.5vw,14.5px)] py-[clamp(11px,1.6vh,13px)] px-[clamp(22px,3vw,28px)] rounded-full border-0 cursor-pointer shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_0_22px_rgba(255,255,255,0.32),0_0_44px_rgba(255,255,255,0.12)] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.25),0_0_28px_rgba(255,255,255,0.45),0_0_54px_rgba(255,255,255,0.2)] hover:-translate-y-0.5 hover:scale-[1.02] transition-all duration-250 active:scale-95"
              >
                <Link to="/auth" className="flex items-center gap-2">
                  <span>Start Studying Free</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </MagneticButton>
          </div>
        </main>

        {/* 3) Stats Footer (exact 4 metrics) */}
        <footer className="w-full max-w-[920px] shrink-0 z-10 mx-auto">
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
                  className="text-white text-[clamp(22px,3vw,33px)] leading-none"
                  style={{ fontFamily: '"BubbledotICG-FinePos", "Geist Pixel Circle", monospace' }}
                  aria-hidden="true"
                >
                  {stat.glyph}
                </div>
                <div className="text-white text-[clamp(18px,2.2vw,26px)] font-semibold tracking-[-0.025em] tabular-nums leading-tight font-sans">
                  {animatedStats[i]}
                </div>
                <div className="text-[#8e8e8e] text-[clamp(11px,1.2vw,12.5px)] font-normal">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </footer>
      </div>

      {/* ── Mobile Navigation Overlay & Sheet (<=720px) ── */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex flex-col items-center"
          style={{ animation: "overlayIn 0.28s ease forwards" }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[min(420px,calc(100vw-32px))] mt-[clamp(70px,12vh,90px)] bg-white rounded-[28px] p-[22px_18px_20px] shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
            style={{ animation: "menuIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-1 text-center font-sans">
              <a
                href="#"
                onClick={() => setMobileMenuOpen(false)}
                className="relative py-3 px-4 font-semibold text-[15px] text-black rounded-xl hover:bg-black/5"
              >
                Focus
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-black shadow-[-5px_0_0_#000,5px_0_0_#000]" />
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 px-4 font-medium text-[15px] text-[#2e2e2e] rounded-xl hover:bg-black/5"
              >
                Partner & Features
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 px-4 font-medium text-[15px] text-[#2e2e2e] rounded-xl hover:bg-black/5"
              >
                Exam Hub (21.3k PYQs)
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 px-4 font-medium text-[15px] text-[#2e2e2e] rounded-xl hover:bg-black/5"
              >
                48 Evolution Companions
              </a>
              <Button
                asChild
                className="mt-3 w-full h-12 rounded-full bg-[#28282a] hover:bg-[#323234] text-white font-semibold text-[15px] border-0"
              >
                <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>
                  Sign in
                </Link>
              </Button>
            </nav>
          </div>
        </div>
      )}

      {/* ── Viewport 2: Explore The 6 Pillars (Interactive 3D Cards) ── */}
      <section id="features" className="relative z-10 bg-black/90 border-t border-white/10 px-5 py-20 sm:px-8 sm:py-28 backdrop-blur-2xl">
        <div className="mx-auto max-w-6xl space-y-14">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-amber-400 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/25">
                Engineered For Extreme Focus
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                Six Pillars. Zero Compromises.
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#8e8e8e] max-w-md leading-relaxed">
              Every tool in Study Spark is crafted to eliminate friction, hold you accountable,
              and turn hours of hard work into pure flow.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {flagshipPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <CardContainer key={pillar.title} containerClassName="py-0" className="w-full">
                  <CardBody className="h-full w-full rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-7 shadow-2xl hover:border-white/30 transition-all duration-300 space-y-4 group relative overflow-hidden backdrop-blur-xl">
                    <div className="flex items-center justify-between">
                      <CardItem
                        translateZ={35}
                        className={`size-12 rounded-2xl grid place-items-center font-bold border ${pillar.color} transition-transform group-hover:scale-110 shadow-sm`}
                      >
                        <Icon className="size-6" />
                      </CardItem>
                      <CardItem translateZ={25}>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/5 text-white/70 border border-white/10">
                          {pillar.badge}
                        </span>
                      </CardItem>
                    </div>

                    <CardItem translateZ={30} className="space-y-1">
                      <span className="text-[10px] font-black tracking-widest uppercase text-amber-400/90 block">
                        {pillar.tag}
                      </span>
                      <h3 className="text-xl font-black text-white group-hover:text-amber-300 transition-colors">
                        {pillar.title}
                      </h3>
                    </CardItem>

                    <CardItem as="p" translateZ={20} className="text-xs sm:text-sm font-normal leading-relaxed text-[#8e8e8e]">
                      {pillar.copy}
                    </CardItem>
                  </CardBody>
                </CardContainer>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Viewport 3: The Secret Weapon Vault (Mystery & Suspense) ── */}
      <section className="relative z-10 bg-black px-5 py-20 sm:px-8 sm:py-28 border-t border-white/10 overflow-hidden">
        <div className="absolute top-1/4 right-1/4 size-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-6xl space-y-12 relative z-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-white/10 text-white border border-white/20">
              <Star className="size-3.5 fill-current text-amber-400" />
              <span>The Classified Ranker Arsenal</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              The Secret Weapon You Didn't Know You Needed.
            </h2>
            <p className="text-xs sm:text-sm font-normal text-[#8e8e8e] leading-relaxed">
              Step inside Study Spark and discover what happens when you combine AI study assistance,
              ghost desk rivals, and 21,300+ topic-precision PYQs into one distraction-free sanctuary.
            </p>
          </div>

          <div className="rounded-[32px] border border-white/15 bg-white/[0.03] p-6 sm:p-10 backdrop-blur-2xl shadow-2xl grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="text-2xl sm:text-3xl font-black text-white">
                What's Waiting Inside The App:
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm font-medium text-white/80">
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

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 sm:p-8 text-center space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/25 px-3 py-1 rounded-full">
                <Sparkles className="size-3.5 text-amber-400" />
                <span>Experience The Difference</span>
              </div>
              <div className="space-y-2">
                <h4 className="text-2xl sm:text-3xl font-black text-white">
                  Ready to See What Top Students Use?
                </h4>
                <p className="text-xs text-[#8e8e8e] leading-relaxed">
                  Join dedicated students across the country who have transformed their daily study habits.
                </p>
              </div>
              <MagneticButton strength={0.4} maxDistance={40}>
                <Button
                  asChild
                  size="lg"
                  className="w-full h-14 rounded-full bg-white text-black hover:bg-white hover:text-black font-semibold text-base shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_0_22px_rgba(255,255,255,0.32),0_0_44px_rgba(255,255,255,0.12)] hover:scale-[1.02] transition-transform active:scale-95"
                >
                  <Link to="/auth">
                    Enter Study Spark Free →
                  </Link>
                </Button>
              </MagneticButton>
              <p className="text-[11px] text-[#8e8e8e] font-normal">Free to get started · Instant access in your browser</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Viewport 4: The 4-Step Repeatable Study Loop ── */}
      <section className="relative z-10 bg-black/95 px-5 py-20 sm:px-8 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-amber-400">The Daily Rhythm</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              One Proven Session at a Time.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {studyLoopSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 space-y-3 relative group hover:border-white/30 hover:bg-white/[0.06] transition duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-2xl bg-white/10 text-white grid place-items-center font-bold">
                      <Icon className="size-5" />
                    </div>
                    <span className="text-2xl font-black text-white/20">{step.step}</span>
                  </div>
                  <h3 className="text-lg font-black text-white pt-2">{step.title}</h3>
                  <p className="text-xs font-normal leading-relaxed text-[#8e8e8e]">{step.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing Banner ── */}
      <section className="relative z-10 bg-white/[0.04] border-t border-white/10 px-5 py-16 text-white sm:px-8 sm:py-20 backdrop-blur-2xl">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-black uppercase border border-white/20">
              <Sparkles className="size-3.5 text-amber-400" />
              <span>Ready When You Are</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Your Next Focused Hour Starts Right Here.
            </h2>
            <p className="text-sm sm:text-base font-normal text-[#8e8e8e] max-w-xl">
              Turn your study time into unstoppable momentum. Join your circle, start your timer, and let your spark grow.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <MagneticButton strength={0.4} maxDistance={40}>
              <Button
                asChild
                size="lg"
                className="h-14 rounded-full bg-white text-black hover:bg-white hover:text-black px-8 text-base font-semibold shadow-[0_0_22px_rgba(255,255,255,0.3)] hover:scale-[1.02] active:scale-95 transition"
              >
                <Link to="/auth">
                  Enter Study Spark Free <ArrowRight className="size-5 ml-2" />
                </Link>
              </Button>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 bg-black border-t border-white/10 px-5 py-8 text-center text-xs text-[#8e8e8e] space-y-1">
        <p>Made for focused students. Keep your spark alive.</p>
        <p className="text-[11px] text-[#8e8e8e]/60">
          Study Partner · Smart Timer · AI Assistance · Ghost Peer · 48 Evolution Companions · 21.3k PYQs
        </p>
      </footer>
    </div>
  );
}