import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Study Spark" },
      { name: "description", content: "Terms of service and user agreement for Study Spark." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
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
          <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3.5 py-1 text-xs font-bold text-brand">
            <ShieldCheck className="size-3.5" /> Community & Legal Standards
          </div>
          <h1 className="font-display text-4xl font-black">Terms of Service</h1>
          <p className="text-sm font-semibold text-ink/55">Last updated: November 2026</p>
        </div>

        <section className="rounded-3xl bg-card p-6 sm:p-8 space-y-6 ring-1 ring-border/60 text-sm leading-relaxed">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">1. Acceptance of Terms</h2>
            <p className="mt-2 text-ink/75">
              By accessing or using Study Spark, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not access our services or platform.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">2. Purpose of the Platform</h2>
            <p className="mt-2 text-ink/75">
              Study Spark is an educational workspace and productivity tracker designed to help students organize study sessions, measure progress, and collaborate in peer study circles.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">3. User Conduct & Community Standards</h2>
            <p className="mt-2 text-ink/75">
              Users must engage constructively. Prohibited behavior includes:
            </p>
            <ul className="mt-2 list-disc pl-5 space-y-1 text-ink/75">
              <li>Harassment, profanity, abusive language, or hate speech.</li>
              <li>Sharing inappropriate, NSFW, copyrighted, or non-educational media.</li>
              <li>Spamming community boards or study circle chats.</li>
              <li>Attempting to bypass access controls or security mechanisms.</li>
            </ul>
            <p className="mt-2 text-ink/75">
              Violations are subject to automated warning popups, cooling periods, and immediate account suspension or permanent bans.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">4. Accounts and Security</h2>
            <p className="mt-2 text-ink/75">
              You are responsible for safeguarding your credentials and any activity occurring under your account. Study Spark utilizes industry-standard OAuth and encrypted session handling.
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink">5. Modifications</h2>
            <p className="mt-2 text-ink/75">
              We reserve the right to revise or replace these Terms at any time. Continued use of Study Spark following changes constitutes acceptance of the new terms.
            </p>
          </div>
        </section>

        <p className="text-center text-xs text-ink/40">
          Questions regarding these terms? Contact our team via the Support Desk.
        </p>
      </main>
    </div>
  );
}
