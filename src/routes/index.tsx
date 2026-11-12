import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  CheckCircle2,
  Flame,
  MessageCircle,
  Sparkles,
  Star,
  Target,
  TimerReset,
  Trophy,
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
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Study Spark — focus, plan and grow together" },
      {
        name: "description",
        content:
          "Focus with a smart study timer, track weak chapters and grow with study circles.",
      },
      { property: "og:title", content: "Study Spark — focus, plan and grow together" },
      {
        property: "og:description",
        content: "A motivating study space with focus sessions, Exam Hub and study circles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const featureCards = [
  {
    icon: TimerReset,
    title: "Focus sessions",
    copy: "Choose your rhythm, start the timer and keep every minute counted.",
    tone: "brand" as const,
  },
  {
    icon: Target,
    title: "Visible progress",
    copy: "Turn focused study time into sparks, streaks and milestones you can share.",
    tone: "accent" as const,
  },
  {
    icon: BookOpenCheck,
    title: "Exam Hub",
    copy: "Rate chapters, spot weak topics and shape a syllabus that fits you.",
    tone: "mint" as const,
  },
  {
    icon: MessageCircle,
    title: "Study circles",
    copy: "See who is focusing, share wins and climb the leaderboard together.",
    tone: "ink" as const,
  },
];

const steps = [
  { icon: TimerReset, title: "Start a session", copy: "Pick a subject and press start." },
  { icon: Sparkles, title: "Earn your sparks", copy: "Focused time turns into progress." },
  { icon: Trophy, title: "Build momentum", copy: "Keep your streak and move up." },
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
      <header className="sticky top-0 z-40 border-b border-border/60 bg-cream/90 backdrop-blur-lg">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Brand />
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost" className="rounded-full px-4 font-extrabold">
              <Link to="/auth">Sign in</Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-20">
        <div className="relative z-10 text-center lg:text-left">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/10 px-3 py-1.5 text-xs font-extrabold text-brand">
            <Sparkles className="size-3.5" />
            <EncryptedText
              text="Built for your next study streak"
              revealDelayMs={30}
              encryptedClassName="text-brand/40"
              revealedClassName="text-brand"
            />
          </div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.04] sm:text-6xl lg:text-7xl">
            Make focus feel <span className="text-brand">rewarding.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base font-semibold leading-relaxed text-ink/65 sm:text-lg lg:mx-0">
            Plan the chapter. Start the timer. Build your streak. Study Spark turns every focused
            session into momentum you can see.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <MagneticButton strength={0.4} maxDistance={50} className="inline-block w-auto">
              <Button asChild size="lg" className="landing-cta h-14 rounded-2xl px-7 text-base font-extrabold">
                <Link to="/auth">Start your spark <ArrowRight className="size-5" /></Link>
              </Button>
            </MagneticButton>
            <Button asChild size="lg" variant="outline" className="h-14 rounded-2xl bg-card px-7 text-base font-extrabold">
              <Link to="/auth">Sign in for support</Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-bold text-ink/55 lg:justify-start">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-brand" /> Free to start</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-brand" /> Built for JEE &amp; NEET</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -right-8 -top-8 size-28 rounded-full bg-accent/35 blur-2xl" />
          <div className="absolute -bottom-6 -left-6 size-20 rotate-12 rounded-2xl bg-mint/70 blur-xl" />
          <div className="relative overflow-hidden rounded-[32px] border-2 border-ink bg-ink p-5 text-cream shadow-[8px_8px_0_var(--accent)] sm:p-7">
            <div className="flex items-center justify-between text-xs font-extrabold uppercase text-cream/70">
              <span>Focus sprint</span>
              <span className="inline-flex items-center gap-1"><Flame className="size-4 text-accent" /> Keep it going</span>
            </div>
            <Button
              type="button"
              onClick={() => setRunning((value) => !value)}
              aria-label={running ? "Pause sample timer" : "Start sample timer"}
              variant="ghost"
              className="relative mx-auto mt-7 grid h-52 w-52 place-items-center rounded-full p-0 hover:bg-transparent"
            >
              {running && <span className="pulse-ring absolute inset-0 rounded-full bg-brand/30" />}
              <span className="relative grid size-44 place-items-center rounded-full bg-brand text-brand-foreground shadow-[0_7px_0_color-mix(in_oklab,var(--brand),var(--ink)_35%)] transition-transform duration-200 hover:scale-[1.02]">
                <span>
                  <span className="block font-display text-5xl font-extrabold tabular-nums">{mm}:{ss}</span>
                  <span className="mt-2 block text-[10px] font-extrabold uppercase tracking-[0.18em] opacity-80">
                    {running ? "Tap to pause" : "Tap to try"}
                  </span>
                </span>
              </span>
            </Button>
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-cream/15 pt-5 text-center">
              <div><strong className="block text-lg text-accent">+10</strong><span className="text-[10px] font-bold text-cream/50">sparks/hour</span></div>
              <div><strong className="block text-lg text-mint">25m</strong><span className="text-[10px] font-bold text-cream/50">focus sprint</span></div>
              <div><strong className="block text-lg text-brand">1🔥</strong><span className="text-[10px] font-bold text-cream/50">daily streak</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-t-[40px] bg-card px-5 py-14 shadow-[0_-12px_40px_color-mix(in_oklab,var(--ink)_6%,transparent)] sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase text-brand">Everything in one rhythm</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">Study tools that work together.</h2>
            </div>
            <div className="grid size-12 rotate-6 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-[0_12px_30px_rgba(234,120,75,0.35)]">
              <Star className="size-6 fill-current" />
            </div>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-2">
            {featureCards.map((feature) => {
              const Icon = feature.icon;
              const tones = {
                brand: "bg-brand text-brand-foreground",
                accent: "bg-accent text-accent-foreground",
                mint: "bg-mint text-ink",
                ink: "bg-ink text-cream",
              };
              return (
                <CardContainer key={feature.title} containerClassName="py-0" className="w-full">
                  <CardBody className="landing-feature group h-auto w-full rounded-[28px] border border-ink/10 bg-white/60 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-xl sm:p-7">
                    <CardItem translateZ={30} className={`grid size-14 place-items-center rounded-2xl ${tones[feature.tone]}`}>
                      <Icon className="size-7" />
                    </CardItem>
                    <CardItem translateZ={40} className="mt-5 text-xl font-extrabold sm:text-2xl">{feature.title}</CardItem>
                    <CardItem as="p" translateZ={25} className="mt-2 max-w-md text-sm font-semibold leading-relaxed text-ink/60">{feature.copy}</CardItem>
                  </CardBody>
                </CardContainer>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-ink px-5 py-16 text-cream sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl">
            <p className="text-xs font-extrabold uppercase text-accent">A loop you will want to repeat</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">One session at a time.</h2>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative rounded-3xl border border-white/10 bg-white/5 p-5 pt-6 backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <Icon className="size-7 text-accent" />
                    <span className="font-display text-3xl font-extrabold text-cream/15">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-sm font-semibold text-cream/55">{step.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-accent px-5 py-14 text-accent-foreground sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="flex items-center gap-3">
              <BellRing className="size-7" />
              <span className="text-xs font-extrabold uppercase">Ready when you are</span>
            </div>
            <h2 className="mt-4 max-w-2xl font-display text-3xl font-extrabold sm:text-5xl">
              Your next focused hour starts here.
            </h2>
            <p className="mt-3 max-w-xl text-sm font-semibold text-ink/65 sm:text-base">
              Sign in to study, join your circle, and access student support from inside the app.
            </p>
          </div>
          <Button asChild size="lg" className="h-14 rounded-2xl bg-ink px-7 text-base font-extrabold text-cream hover:bg-ink/90">
            <Link to="/auth">Enter Study Spark <ArrowRight className="size-5" /></Link>
          </Button>
        </div>
      </section>

      <footer className="bg-cream px-5 py-7 text-center text-xs font-bold text-ink/45">
        Made for focused students. Keep your spark alive.
      </footer>
    </main>
  );
}
