import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dmca")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/dmca" }],
    meta: [
      { title: "DMCA & Copyright Notice — Study SparkX" },
      { name: "description", content: "Copyright information and DMCA takedown procedures for Study SparkX." },
      { property: "og:title", content: "DMCA & Copyright Notice — Study SparkX" },
      { property: "og:description", content: "Copyright information and DMCA takedown procedures for Study SparkX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DmcaPage,
});

function DmcaPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b border-ink/5 bg-cream/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus"><ArrowLeft className="size-4 mr-1.5" /> Back to App</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3.5 py-1 text-xs font-bold text-ink">
            <FileText className="size-3.5" /> Intellectual Property & Copyright
          </div>
          <h1 className="font-display text-4xl font-black">DMCA & Copyright Policy</h1>
          <p className="text-sm font-semibold text-ink/55">Last updated: November 2026</p>
        </div>

        <section className="rounded-3xl bg-card p-6 sm:p-8 space-y-6 ring-1 ring-border/60 text-sm leading-relaxed">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">1. Educational Fair Use & Third-Party Content</h2>
            <p className="mt-2 text-ink/75">
              Study Spark hosts organizational tools, user-shared notes, and educational links intended strictly for student preparation, revision, and academic advancement.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">2. Copyright Infringement Notifications (DMCA)</h2>
            <p className="mt-2 text-ink/75">
              If you believe that any material or link hosted on or accessible through Study Spark infringes upon your copyright, please submit a written notification with:
            </p>
            <ul className="mt-2 list-disc pl-5 space-y-1 text-ink/75">
              <li>Identification of the copyrighted work claimed to have been infringed.</li>
              <li>Identification of the material that is claimed to be infringing and its location on the platform.</li>
              <li>Your contact information (name, address, telephone number, and email address).</li>
              <li>A statement of good faith belief that the use is not authorized by the copyright owner.</li>
              <li>A statement made under penalty of perjury that the information in the notification is accurate.</li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">3. Takedown Procedures</h2>
            <p className="mt-2 text-ink/75">
              Upon receipt of a valid notice, Study Spark will expeditiously disable or remove access to the infringing material and notify the contributing user.
            </p>
          </div>
        </section>

        <p className="text-center text-xs text-ink/40">
          Notices should be sent to: <strong>studysparkx@yahoo.com</strong> or submitted via our Support Desk.
        </p>
      </main>
    </div>
  );
}
