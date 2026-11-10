import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { ExamHub } from "@/components/ExamHub";

export const Route = createFileRoute("/_authenticated/hub")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Exam Hub & Progress — Study Spark" },
      { name: "description", content: "Rate JEE/NEET chapters, find weak spots, and shape your syllabus." },
      { property: "og:title", content: "Exam Hub & Progress — Study Spark" },
      { property: "og:description", content: "A flexible syllabus tracker for chapters and weak topics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HubPage,
});

function HubPage() {
  return (
    <AppShell>
      <ExamHub />
    </AppShell>
  );
}
