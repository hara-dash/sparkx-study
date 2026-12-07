import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useLandingVersion } from "@/lib/app-config";
import { ClassicLanding } from "@/components/landing/ClassicLanding";
import { BetaLanding } from "@/components/landing/BetaLanding";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    links: [
      { rel: "canonical", href: "https://sparkx-study.pages.dev/" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
      },
    ],
    meta: [
      { name: "application-name", content: "Study SparkX" },
      { property: "og:site_name", content: "Study SparkX" },
      { name: "apple-mobile-web-app-title", content: "Study SparkX" },
      { title: "Study SparkX — Your Ultimate Study Partner & Deep Work Sanctuary" },
      {
        name: "description",
        content:
          "Level up your study routine with Study SparkX: smart focus timers, 24/7 AI assistance, ghost study peers, 48+ cool avatars, and authentic exam prep.",
      },
      { property: "og:title", content: "Study SparkX — Your Ultimate Study Partner & Deep Work Sanctuary" },
      {
        property: "og:description",
        content: "Smart focus timer, ghost study peer, AI study assistant, 48+ cool avatars, and 100% ad-free focus halls on Study SparkX.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingRoot,
});

function LandingRoot() {
  const navigate = useNavigate();
  const serverVersion = useLandingVersion();
  const [activeVersion, setActiveVersion] = useState<"classic" | "beta">(() => {
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("v");
      if (param === "classic" || param === "beta") return param;
      const local = localStorage.getItem("studyspark_landing_version");
      if (local === "classic" || local === "beta") return local;
    }
    // Default to Beta Modern Landing directly (prevents flash of classic)
    return serverVersion === "classic" ? "classic" : "beta";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("v");
      if (param === "classic" || param === "beta") {
        setActiveVersion(param);
        return;
      }
      const local = localStorage.getItem("studyspark_landing_version");
      if (local === "classic" || local === "beta") {
        setActiveVersion(local);
        return;
      }
    }
    setActiveVersion(serverVersion === "classic" ? "classic" : "beta");
  }, [serverVersion]);

  // Auth Redirect: If user is signed in or returning from OAuth with tokens, send directly to /focus!
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Check for OAuth hash/code in URL
    const hash = window.location.hash;
    const search = window.location.search;
    if (hash.includes("access_token") || search.includes("code=")) {
      void navigate({ to: "/focus", replace: true });
      return;
    }

    // 2. Check for active session
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void navigate({ to: "/focus", replace: true });
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        void navigate({ to: "/focus", replace: true });
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  // Beta Modern Landing (Primary Default — no glitch or jump)
  if (activeVersion !== "classic") {
    return <BetaLanding />;
  }

  // Classic OG Landing (Only rendered when explicitly chosen)
  return <ClassicLanding />;
}
