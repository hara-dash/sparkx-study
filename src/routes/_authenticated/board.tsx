import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { CommunityFeed } from "@/components/CommunityFeed";
export const Route = createFileRoute("/_authenticated/board")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Community — Study SparkX study wins" },
      {
        name: "description",
        content:
          "Celebrate study progress, spark milestones and streaks with your Study Spark community.",
      },
      { property: "og:title", content: "Community — Study SparkX study wins" },
      {
        property: "og:description",
        content: "Share focus wins, study streaks and achievements with fellow students.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <CommunityFeed />
    </AppShell>
  ),
});
