import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useLandingVersion } from "@/lib/app-config";
import { ClassicLanding } from "@/components/landing/ClassicLanding";
import { BetaLanding } from "@/components/landing/BetaLanding";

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
  component: LandingRoot,
});

function LandingRoot() {
  const serverVersion = useLandingVersion();
  const [activeVersion, setActiveVersion] = useState<"classic" | "beta">(() => {
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("v");
      if (param === "classic" || param === "beta") return param;
      const stored = localStorage.getItem("studyspark_landing_version");
      if (stored === "classic" || stored === "beta") return stored;
    }
    return serverVersion || "classic";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("v");
      if (param === "classic" || param === "beta") {
        setActiveVersion(param);
        return;
      }
    }
    setActiveVersion(serverVersion || "classic");
  }, [serverVersion]);

  // Beta Modern Landing (Single-Viewport Experimental Layout)
  if (activeVersion === "beta") {
    return <BetaLanding />;
  }

  // Classic OG Landing (Primary Default)
  return <ClassicLanding />;
}
