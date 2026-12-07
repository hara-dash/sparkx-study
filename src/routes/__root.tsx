import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { setupServiceWorker } from "@/lib/pwa";
import { flushQueue } from "@/lib/offline-queue";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { themeInitScript } from "@/lib/theme";
import { ThemeApplier } from "@/lib/branding";
import { ConfirmProvider } from "@/lib/confirm-action";
import { migrateSettings } from "@/lib/settings-migration";
import { StudioProvider } from "@/lib/studio";
import { initAntiTamperProtection } from "@/lib/anti-tamper";
import { AntiTamperGuard } from "@/components/AntiTamperGuard";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-ink">404</h1>
        <h2 className="mt-4 font-display text-xl text-ink">Page not found</h2>
        <p className="mt-2 text-sm font-semibold text-ink/50">That page took a study break.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-brand-foreground"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-xl text-ink">This page didn't load</h1>
        <p className="mt-2 text-sm font-semibold text-ink/50">
          Something went wrong. Try again or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-2xl bg-brand px-4 py-2 text-sm font-extrabold text-brand-foreground"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-2xl bg-card px-4 py-2 text-sm font-extrabold text-ink"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

const jsonLdData = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://sparkx-study.pages.dev/#website",
      name: "Study SparkX",
      alternateName: [
        "SparkX",
        "StudySparkX",
        "SparkX Study"
      ],
      url: "https://sparkx-study.pages.dev/",
      description:
        "Study SparkX is an online study platform, smart pomodoro study timer, virtual study hall, and student productivity community.",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        "@id": "https://sparkx-study.pages.dev/#organization",
      },
    },
    {
      "@type": "WebApplication",
      "@id": "https://sparkx-study.pages.dev/#app",
      name: "Study SparkX",
      alternateName: ["SparkX", "StudySparkX", "SparkX Study"],
      url: "https://sparkx-study.pages.dev/",
      description:
        "Study SparkX is an immersive pomodoro study timer and productivity community developed by the Study SparkX Team, featuring virtual study halls, 48+ avatars, ghost study peers, and exam preparation.",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Windows, iOS, Android (PWA)",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      creator: {
        "@type": "Organization",
        "@id": "https://sparkx-study.pages.dev/#organization",
        name: "Study SparkX Team",
        alternateName: ["SparkX Team", "Study SparkX Labs"],
        url: "https://sparkx-study.pages.dev/",
      },
      author: {
        "@type": "Organization",
        name: "Study SparkX Team",
        url: "https://sparkx-study.pages.dev/",
      },
      publisher: {
        "@type": "Organization",
        name: "Study SparkX",
        url: "https://sparkx-study.pages.dev/",
      },
    },
    {
      "@type": "Organization",
      "@id": "https://sparkx-study.pages.dev/#organization",
      name: "Study SparkX Team",
      alternateName: ["SparkX Team", "Study SparkX Labs"],
      url: "https://sparkx-study.pages.dev/",
      description: "Creators and developers of Study SparkX educational productivity platform.",
    },
    {
      "@type": "FAQPage",
      "@id": "https://sparkx-study.pages.dev/#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "What is Study SparkX?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Study SparkX is a free, ad-free Pomodoro study timer, virtual study hall, and exam preparation platform for JEE, NEET, GATE, UPSC, and Boards featuring Mimo AI and 21,300+ PYQs.",
          },
        },
        {
          "@type": "Question",
          name: "Does Study SparkX have JEE and NEET mock tests and PYQs?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes! Study SparkX includes NTA-style CBT mock tests, 21,300+ chapter-wise PYQs in Spark Engine, NCERT-ordered syllabus tracking, and formula sheets.",
          },
        },
        {
          "@type": "Question",
          name: "What is Mimo AI on Study SparkX?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Mimo AI is Study SparkX's built-in study-buddy cat assistant that explains concepts, solves doubts, builds study schedules, and manages tasks in real time.",
          },
        },
      ],
    },
  ],
});

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "application-name", content: "Study SparkX" },
      { title: "Study SparkX — Smart Study Timer, Study Circles & Exam Prep" },
      {
        name: "description",
        content:
          "Study SparkX is an immersive pomodoro study timer and productivity community with virtual study halls, live study circles, 48+ avatars, and exam preparation.",
      },
      {
        name: "keywords",
        content:
          "study sparkx, studysparkx, sparkx study, pomodoro timer, study circles, focus timer, online study room, JEE PYQ, NEET mock test, GATE prep, UPSC study tracker, YPT alternative, Mimo AI study buddy",
      },
      { name: "author", content: "Study SparkX Team" },
      { name: "creator", content: "Study SparkX Team" },
      { name: "publisher", content: "Study SparkX" },
      { name: "robots", content: "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" },
      { property: "og:site_name", content: "Study SparkX" },
      { property: "og:title", content: "Study SparkX — Smart Study Timer, Study Circles & Exam Prep" },
      {
        property: "og:description",
        content: "Track focus sessions, join virtual study halls, chat with friends, and conquer exam prep on Study SparkX.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sparkx-study.pages.dev/" },
      { property: "og:image", content: "https://sparkx-study.pages.dev/study-spark-logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Study SparkX — Smart Study Timer, Study Circles & Exam Prep" },
      {
        name: "twitter:description",
        content: "Track focus sessions, join virtual study halls, and study with peers in real time on Study SparkX.",
      },
      { name: "twitter:image", content: "https://sparkx-study.pages.dev/study-spark-logo.png" },
      { name: "theme-color", content: "#070e26" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Study SparkX" },
      { name: "google-site-verification", content: "google7f207d846c5fa15f" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800&family=Outfit:wght@500;600;700;800&family=Space+Grotesk:wght@500;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css",
      },
      { rel: "icon", href: "/favicon.ico?v=20261123a" },
      { rel: "icon", href: "/favicon.png?v=20261123a", type: "image/png" },
      { rel: "icon", href: "/brand/study-spark-icon.png?v=20261123a", type: "image/png", sizes: "256x256" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=20261123a" },
      { rel: "manifest", href: "/manifest.json?v=20261123a" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdData }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(() => {
    initAntiTamperProtection();
    migrateSettings(localStorage);
    void setupServiceWorker();
    const sync = () =>
      void flushQueue().then((n) => {
        if (n > 0) {
          toast.success("Back online — your offline changes are synced");
          void queryClient.invalidateQueries();
        }
      });
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <ThemeApplier />
      <ConfirmProvider>
        <StudioProvider>
          <Outlet />
        </StudioProvider>
      </ConfirmProvider>
      <AntiTamperGuard />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
