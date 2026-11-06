import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Study Spark" },
      { name: "description", content: "Privacy policy and data protection principles of Study Spark." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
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
          <div className="inline-flex items-center gap-2 rounded-full bg-mint/20 px-3.5 py-1 text-xs font-bold text-mint">
            <Lock className="size-3.5" /> Your Data is Yours
          </div>
          <h1 className="font-display text-4xl font-black">Privacy Policy</h1>
          <p className="text-sm font-semibold text-ink/55">Last updated: November 2026</p>
        </div>

        <div className="rounded-3xl bg-mint/10 p-5 border border-mint/20 text-xs font-semibold leading-relaxed text-ink">
          Study Spark is an educational workspace and study tracker. Google OAuth is used solely for secure sign-in and profile synchronization in adherence to the Google API Services User Data Policy Limited Use requirements. We never sell user data.
        </div>

        <section className="rounded-3xl bg-card p-6 sm:p-8 space-y-6 ring-1 ring-border/60 text-sm leading-relaxed">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">1. Information We Collect</h2>
            <p className="mt-2 text-ink/75">
              We collect minimal information necessary to deliver and improve our study tools:
            </p>
            <ul className="mt-2 list-disc pl-5 space-y-1 text-ink/75">
              <li>Account profile details (Display name, email address, avatar).</li>
              <li>Study session telemetry (Focus time, duration, subject selections, streak counts).</li>
              <li>Community and circle interactions (Group memberships and chat messages).</li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">2. How We Use Information</h2>
            <p className="mt-2 text-ink/75">
              Information collected is used solely to maintain focus timers, rank leaderboards within your circles, personalize your syllabus checklist, and enforce safety and community guidelines.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">3. Data Retention & Deletion</h2>
            <p className="mt-2 text-ink/75">
              You maintain ownership of your study history. If you wish to delete your account or wipe study records, you can submit a request directly to our Support Desk.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">4. Third-Party Services</h2>
            <p className="mt-2 text-ink/75">
              We utilize Supabase for encrypted cloud database hosting and Google Authentication for identity verification. We do not sell, rent, or share personal data with external advertisers or data brokers.
            </p>
          </div>
        </section>

        <p className="text-center text-xs text-ink/40">
          For privacy inquiries or data rights requests, visit our Support Desk.
        </p>
      </main>
    </div>
  );
}
