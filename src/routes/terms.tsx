import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import { ArrowLeft, ShieldCheck, AlertCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/terms" }],
    meta: [
      { title: "Terms of Service — Study SparkX" },
      { name: "description", content: "Official Terms of Service and End-User License Agreement for Study SparkX." },
      { property: "og:title", content: "Terms of Service — Study SparkX" },
      { property: "og:description", content: "Official Terms of Service and End-User License Agreement for Study SparkX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

export function TermsPage() {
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
          <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3.5 py-1 text-xs font-black text-brand">
            <ShieldCheck className="size-3.5" /> Official Legal Agreement
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight">Terms of Service</h1>
          <p className="text-sm font-semibold text-ink/60">Effective Date: November 2026 • Version 2.4</p>
        </div>

        <div className="rounded-3xl border border-brand/20 bg-brand/5 p-5 text-xs sm:text-sm font-semibold text-ink/80 leading-relaxed space-y-2">
          <p className="font-black text-ink flex items-center gap-2">
            <AlertCircle className="size-4 text-brand" /> Important Notice for Students and Guardians
          </p>
          <p>
            Please read these Terms of Service carefully before utilizing the Study Spark platform, website, web application, and associated mobile services. By creating an account, launching a focus session, or accessing study materials, you acknowledge that you have read, understood, and agreed to be bound by all provisions herein.
          </p>
        </div>

        <div className="space-y-8 rounded-3xl bg-card p-6 sm:p-10 shadow-sm ring-1 ring-border/60 text-sm leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">1</span>
              Acceptance of Terms & Eligibility
            </h2>
            <p className="text-ink/75">
              These Terms of Service ("Terms") constitute a legally binding agreement between you ("User", "Student", or "You") and Study Spark ("we", "us", or "our"). Study Spark provides a digital educational suite designed for academic preparation, personal focus tracking, mock testing, and collaborative study groups.
            </p>
            <p className="text-ink/75">
              If you are under 18 years of age, you represent that you have reviewed these Terms with your parent or legal guardian and that they have consented to your registration and utilization of the service.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">2</span>
              Educational Nature & Past Papers Fair Use Disclaimer
            </h2>
            <p className="text-ink/75">
              Study Spark serves exclusively as an educational study aid, habit builder, and productivity tracking platform. 
            </p>
            <div className="rounded-2xl bg-ink/5 p-4 space-y-2 text-xs text-ink/75">
              <p className="font-bold text-ink">Past Examination Papers & Question Bank Attribution:</p>
              <p>
                All past examination papers, syllabus outlines, sample test items, and answer keys referenced within Study Spark (including but not limited to CBSE, NTA JEE Main, JEE Advanced, NEET-UG, ICSE/ISC, NDA, and State Board exams) remain the exclusive intellectual property and copyright of their respective official governing bodies and examination authorities.
              </p>
              <p>
                Such materials are referenced, formatted, and provided strictly for personal non-commercial educational review, historical practice, and self-evaluation under recognized fair use and fair dealing doctrines. Study Spark is an independent developer platform and is not officially affiliated with, endorsed by, or sponsored by the National Testing Agency (NTA), the Central Board of Secondary Education (CBSE), or any government examination authority.
              </p>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">3</span>
              Academic Integrity & User Conduct Policy
            </h2>
            <p className="text-ink/75">
              Study Spark is dedicated to fostering an uplifting, respectful, and distraction-free learning sanctuary. Users must adhere strictly to the following standards:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li><strong>Zero Harassment:</strong> Bullying, abusive conduct, hate speech, vulgarity, or personal insults in Circle chats, comments, or community feeds are strictly prohibited.</li>
              <li><strong>No Inappropriate or NSFW Content:</strong> Uploading or transmitting sexually explicit, violent, defamatory, or unlawful materials will result in immediate permanent account termination.</li>
              <li><strong>Academic Honesty:</strong> Study Spark's tools must not be used to facilitate live test cheating or unauthorized academic collusion.</li>
              <li><strong>No Spam or Commercial Solicitation:</strong> Promotional advertising, unsolicited referral links, or mass repetitive messaging is forbidden.</li>
            </ul>
            <p className="text-ink/75">
              Violations are subject to automated strikes, message deletions, chat mutes, and permanent platform bans at the sole discretion of our moderation team.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">4</span>
              User Accounts & Security
            </h2>
            <p className="text-ink/75">
              To access personalized study vaults, streak tracking, and study circles, you must register via our secure Google OAuth or email sign-in infrastructure. You agree to provide accurate registration details and maintain the security of your credentials. You are solely responsible for all activities conducted under your user account.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">5</span>
              Premium Keys, In-App Purchases & Licensing
            </h2>
            <p className="text-ink/75">
              Certain features within Study Spark (such as unlimited AI doubt-solving, advanced CBT mock test analytics, and full archive downloads) may be gated as premium capabilities.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink/75">
              <li><strong>Activation Keys:</strong> Digital activation keys grant a revocable, non-exclusive, non-transferable personal license to access premium features for the duration specified at issuance.</li>
              <li><strong>No Cash Value:</strong> Keys and sparks have no monetary or cash redemption value and cannot be bartered, resold, or transferred between accounts.</li>
              <li><strong>Key Expiration & Usage Limits:</strong> Keys may carry maximum redemption caps and validity windows as set by the platform administrator.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">6</span>
              Limitation of Liability & Warranty Disclaimer
            </h2>
            <p className="text-ink/75">
              Study Spark and all associated software, timers, study analytics, and content are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied.
            </p>
            <p className="text-ink/75">
              In no event shall Study Spark, its founders, developers, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of study data, device errors, or performance outcomes in real-world academic examinations.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-ink/10 text-xs font-black">7</span>
              Modifications & Governing Law
            </h2>
            <p className="text-ink/75">
              We reserve the right to modify or amend these Terms at any time. When updates occur, the "Effective Date" at the top of this document will be revised. Continued use of Study Spark following notice of modifications constitutes your acceptance of the revised Terms.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-3 pt-2 border-t border-border/60">
            <h2 className="font-display text-lg font-black text-ink flex items-center gap-2">
              <Mail className="size-4 text-brand" /> Contact & Legal Support
            </h2>
            <p className="text-ink/75">
              For legal inquiries, copyright notices, or account assistance, please contact our dedicated support team directly at:
            </p>
            <p className="font-black text-brand text-base">
              studysparkx@yahoo.com
            </p>
          </section>
        </div>

        <div className="text-center text-xs text-ink/40 space-y-1">
          <p>© 2026 Study Spark. All rights reserved.</p>
          <p>Designed for focused, distraction-free study worldwide.</p>
        </div>
      </main>
    </div>
  );
}
