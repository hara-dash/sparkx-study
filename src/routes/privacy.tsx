import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, Lock, ShieldCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/privacy" }],
    meta: [
      { title: "Privacy Policy — Study SparkX" },
      { name: "description", content: "Official Privacy Policy and data protection standards for Study SparkX." },
      { property: "og:title", content: "Privacy Policy — Study SparkX" },
      { property: "og:description", content: "Official Privacy Policy and data protection standards for Study SparkX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/5 bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus"><ArrowLeft className="mr-1.5 size-4" /> Back to App</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12 space-y-10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-mint/20 px-3.5 py-1 text-xs font-black text-mint">
            <Lock className="size-3.5" /> Student Privacy Commitment
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight">Privacy Policy</h1>
          <p className="text-sm font-semibold text-ink/60">Effective Date: November 2026 • Version 2.4</p>
        </div>

        <div className="rounded-3xl border border-mint/30 bg-mint/10 p-5 text-xs sm:text-sm font-semibold text-ink/80 leading-relaxed space-y-2">
          <p className="font-black text-ink flex items-center gap-2">
            <ShieldCheck className="size-4 text-mint" /> Our Core Privacy Pledge
          </p>
          <p>
            Study Spark is built by students, for students. We strictly believe your study data belongs to you. We never sell your personal information, we do not utilize behavioral advertising trackers, and we minimize data collection strictly to what is required to deliver your focus timer, study circles, and exam tools.
          </p>
        </div>

        <div className="space-y-8 rounded-3xl bg-card p-6 sm:p-10 shadow-sm ring-1 ring-border/60 text-sm leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">1</span>
              Information We Collect
            </h2>
            <p className="text-ink/75">
              To operate our study features effectively, we collect only the following essential categories of information:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-ink/75">
              <li>
                <strong>Account Identity:</strong> Display name, email address, profile color, and avatar image provided during Google OAuth authentication or account creation.
              </li>
              <li>
                <strong>Study Telemetry & Sessions:</strong> Focus session duration, study start/end timestamps, subject categories (e.g. Physics, Chemistry, Math), streak counts, and completed task milestones.
              </li>
              <li>
                <strong>Circle & Community Interactions:</strong> Circle memberships, circle chat messages, and community forum posts created intentionally by you.
              </li>
              <li>
                <strong>Device & Session State:</strong> Local browser preferences such as dark/light theme choice, custom timer intervals, and active Picture-in-Picture window configurations.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">2</span>
              Google OAuth & Limited Use Disclosure
            </h2>
            <p className="text-ink/75">
              Study Spark uses Google Sign-In strictly for secure user authentication and identity verification.
            </p>
            <div className="rounded-2xl bg-ink/5 p-4 text-xs text-ink/75 space-y-1.5">
              <p className="font-bold text-ink">Google API Services User Data Policy Compliance:</p>
              <p>
                Study Spark's use and transfer of information received from Google APIs adheres strictly to the <strong>Google API Services User Data Policy</strong>, including the Limited Use requirements.
              </p>
              <p>
                We do not transfer or disclose Google user data to external advertising networks, data brokers, or third parties. We do not use Google account data to train general artificial intelligence models without explicit affirmative consent.
              </p>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">3</span>
              How We Utilize Collected Information
            </h2>
            <p className="text-ink/75">
              Your information is utilized solely for authentic educational functions:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li>Maintaining live study timers, pomodoro rounds, and session heartbeats.</li>
              <li>Rendering circle study boards, peer study rooms, and weekly achievement rankings.</li>
              <li>Managing your syllabus checklists and CBT mock exam question logs.</li>
              <li>Protecting the study community by enforcing anti-spam and anti-harassment safeguards.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">4</span>
              Data Storage, Encryption & Security
            </h2>
            <p className="text-ink/75">
              We employ robust enterprise-grade safeguards to keep your personal records secure:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li><strong>Encryption in Transit:</strong> All communications between your client browser and our servers are encrypted via Transport Layer Security (TLS 1.3 / HTTPS).</li>
              <li><strong>Encryption at Rest:</strong> Cloud database storage hosted on Supabase utilizes industry-standard AES-256 encryption.</li>
              <li><strong>Row-Level Security (RLS):</strong> Granular PostgreSQL security policies ensure that private messages and personal study logs are accessible only to authorized accounts.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">5</span>
              Cookies & Local Storage Disclosures
            </h2>
            <p className="text-ink/75">
              Study Spark does not utilize third-party advertising or cross-site tracking cookies. We utilize browser LocalStorage and essential session tokens solely for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li>Maintaining your authenticated login session.</li>
              <li>Preserving offline focus timers and syllabus progress.</li>
              <li>Remembering your interface preferences (theme, audio alerts, and timer lengths).</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">6</span>
              Your Privacy Rights & Right to Be Forgotten
            </h2>
            <p className="text-ink/75">
              Regardless of your geographic location, Study Spark affords all users universal privacy rights:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li><strong>Access & Export:</strong> You can view your full study history and profile details at any time in the profile section.</li>
              <li><strong>Rectification:</strong> You can modify your display name, goal hours, and study preferences at any time in Settings.</li>
              <li><strong>Erasure (Right to Be Forgotten):</strong> You may request complete deletion of your account, messages, and study logs by submitting a request to our support email.</li>
            </ul>
          </section>

          {/* Section 7 */}
          <section className="space-y-3 pt-2 border-t border-border/60">
            <h2 className="font-display text-lg font-black text-ink flex items-center gap-2">
              <Mail className="size-4 text-brand" /> Data Protection Officer & Inquiries
            </h2>
            <p className="text-ink/75">
              If you have any questions, concerns, or requests regarding this Privacy Policy or your personal information, please contact our data privacy team at:
            </p>
            <p className="font-black text-brand text-base">
              studysparkx@yahoo.com
            </p>
          </section>
        </div>

        <div className="text-center text-xs text-ink/40 space-y-1">
          <p>© 2026 Study Spark. Committed to safe, ethical student technology.</p>
        </div>
      </main>
    </div>
  );
}
