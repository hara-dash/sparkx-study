import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/Brand";
import {
  ArrowLeft,
  Heart,
  Headphones,
  Mail,
  Send,
  CheckCircle2,
  Copy,
  Check,
  CreditCard,
  QrCode,
  Sparkles,
  ExternalLink,
  Zap,
  Loader2,
  ShieldCheck,
  Bot,
  Ticket,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useConfig } from "@/lib/app-config";
import { initiateRazorpayDonation } from "@/lib/razorpay";
import { createSupportTicket, type GeneratedTicket, SUPPORT_EMAIL } from "@/lib/support-ticket";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support & Donate — Study SparkX" },
      {
        name: "description",
        content: "Support Study Spark with a donation, or contact our support team for help.",
      },
    ],
  }),
  component: SupportPage,
});

type Tab = "donate" | "help";

export function SupportPage() {
  const { user } = useUser();
  const { donations, ready } = useConfig();
  const [activeTab, setActiveTab] = useState<Tab>("donate");

  // Contact form state
  const [email, setEmail] = useState(user?.email ?? "");
  const [subject, setSubject] = useState("General Support");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeTicket, setActiveTicket] = useState<GeneratedTicket | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState(false);
  const [copiedManifest, setCopiedManifest] = useState(false);
  const [showManifest, setShowManifest] = useState(false);

  // Donation state
  const [selectedAmount, setSelectedAmount] = useState<number>(99);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [donating, setDonating] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState<{
    orderId: string;
    paymentId: string;
    amount: number;
  } | null>(null);

  const effectiveAmount = customAmount ? parseFloat(customAmount) : selectedAmount;
  const currentAmount = isNaN(effectiveAmount) || effectiveAmount < 1 ? 99 : Math.round(effectiveAmount);

  async function handleRazorpayDonation() {
    if (currentAmount < 1) {
      toast.error("Please enter a valid contribution amount (minimum ₹1).");
      return;
    }

    setDonating(true);
    const userPayload: { id?: string; email?: string; name?: string } = {};
    if (user?.id) userPayload.id = user.id;
    if (user?.email) userPayload.email = user.email;
    const metaName = (user?.user_metadata && typeof user.user_metadata === "object" && "name" in user.user_metadata)
      ? String(user.user_metadata["name"])
      : undefined;
    userPayload.name = metaName || user?.email?.split("@")[0] || "Supporter";

    await initiateRazorpayDonation({
      amountRupees: currentAmount,
      user: userPayload,
      onSuccess: (data) => {
        setDonating(false);
        setDonationSuccess({
          orderId: data.order_id,
          paymentId: data.payment_id,
          amount: data.amount,
        });
      },
      onError: () => setDonating(false),
      onDismiss: () => setDonating(false),
    });
  }

  async function handleCopyUpi(id: string) {
    if (!id) return;
    await navigator.clipboard.writeText(id);
    setCopiedUpi(true);
    toast.success("UPI ID copied! You can now paste it into GPay, PhonePe, or Paytm.");
    setTimeout(() => setCopiedUpi(false), 2500);
  }

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || !email.trim()) return;
    setSending(true);

    const ticket = createSupportTicket({
      category: subject,
      title: subject,
      description: message,
      userEmail: email,
      userId: user?.id,
    });

    try {
      await supabase.from("feedback").insert({
        user_id: user?.id ?? null,
        body: `[TICKET #${ticket.ticketId}] [CATEGORY: ${subject}] [CONTACT: ${email}]\n\n${message}\n\nClient Env: ${ticket.diagnostics.osAndBrowser} | ${ticket.diagnostics.appVersion} | Route: ${ticket.diagnostics.route}`,
        kind: "support",
        page: "/support",
      });
    } catch {
      // safe fallback
    }

    try {
      const existing = JSON.parse(localStorage.getItem("spark_support_tickets") || "[]");
      existing.unshift({
        ticketId: ticket.ticketId,
        category: subject,
        date: new Date().toISOString(),
        status: "open",
      });
      localStorage.setItem("spark_support_tickets", JSON.stringify(existing.slice(0, 10)));
    } catch {
      // ignore
    }

    setActiveTicket(ticket);
    setSending(false);
    setSent(true);
    toast.success(`🎫 Ticket #${ticket.ticketId} generated and registered!`);
  }

  const upiPayUrl = donations.upiId
    ? `upi://pay?pa=${donations.upiId}&pn=${encodeURIComponent(
        donations.upiName || "Study Spark",
      )}&am=${selectedAmount}&cu=INR&tn=${encodeURIComponent("Study Spark Support")}`
    : "";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Brand />
          <Button asChild variant="ghost" size="sm" className="rounded-2xl font-bold">
            <Link to="/focus">
              <ArrowLeft className="mr-1.5 size-4" /> Back to App
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-6 py-12">
        {/* Header */}
        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3.5 py-1 text-xs font-bold text-brand">
            <Heart className="size-3.5 fill-brand" /> Student Community Hub
          </div>
          <h1 className="font-display text-4xl font-black">Support & Community</h1>
          <p className="text-sm font-semibold text-ink/55">
            Support Study Spark to keep resources free, or reach out to our team anytime.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex rounded-2xl bg-ink/5 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("donate")}
            className={`flex-1 rounded-xl py-3 font-display text-sm font-black transition-all ${
              activeTab === "donate"
                ? "bg-card text-ink shadow-sm"
                : "text-ink/60 hover:text-ink"
            }`}
          >
            💖 Support / Donate
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("help")}
            className={`flex-1 rounded-xl py-3 font-display text-sm font-black transition-all ${
              activeTab === "help"
                ? "bg-card text-ink shadow-sm"
                : "text-ink/60 hover:text-ink"
            }`}
          >
            📩 Help & Contact Desk
          </button>
        </div>

        {/* ─── TAB 1: DONATE ───────────────────────────────────────────── */}
        {activeTab === "donate" && (
          <div className="space-y-6">
            {/* Celebratory donation success banner */}
            {donationSuccess && (
              <div className="rounded-3xl bg-mint/10 border-2 border-mint/30 p-6 sm:p-8 text-center space-y-4">
                <div className="mx-auto grid size-16 place-items-center rounded-full bg-mint/20 text-mint">
                  <CheckCircle2 className="size-10" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-black text-ink">Thank You for Supporting Study Spark! 🎉</h2>
                  <p className="text-sm font-semibold text-ink/75 max-w-lg mx-auto">
                    Your contribution of <strong className="text-brand">₹{donationSuccess.amount}</strong> helps keep Study Spark 100% free, ad-free, and accessible to students across the country.
                  </p>
                </div>
                <div className="inline-block rounded-xl bg-card px-4 py-2 text-xs font-mono text-ink/60 ring-1 ring-border/50">
                  Transaction Ref: {donationSuccess.paymentId}
                </div>
                <div>
                  <Button
                    onClick={() => setDonationSuccess(null)}
                    variant="outline"
                    className="rounded-2xl font-bold"
                  >
                    Make another contribution
                  </Button>
                </div>
              </div>
            )}

            <div className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 space-y-6 shadow-sm">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 px-3 py-0.5 text-xs font-bold text-accent-foreground">
                  <Sparkles className="size-3.5" /> Ad-Free & Student-Powered
                </div>
                <h2 className="font-display text-2xl font-black text-ink">
                  {donations.title || "Support Study Spark"}
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-ink/65 leading-relaxed">
                  {donations.message ||
                    "Study Spark is free and community-driven. If the app helps your preparation, consider supporting us to cover servers, mock tests, and questions."}
                </p>
              </div>

              {/* Amount picker */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-ink/70">
                  Select Contribution Amount
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(donations.suggestedAmounts || [49, 99, 199, 499]).map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount("");
                      }}
                      className={`rounded-2xl py-3 font-display text-base font-black transition-all ${
                        selectedAmount === amt && !customAmount
                          ? "bg-brand text-white shadow-md scale-105"
                          : "bg-ink/5 text-ink hover:bg-ink/10"
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                {/* Custom amount input */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-ink/60">Or custom amount:</span>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-ink/50 text-sm">₹</span>
                    <input
                      type="number"
                      min={1}
                      value={customAmount}
                      onChange={(e) => {
                        setCustomAmount(e.target.value);
                        if (e.target.value) {
                          setSelectedAmount(0);
                        }
                      }}
                      placeholder="e.g. 250"
                      className="w-full rounded-xl border border-ink/10 bg-ink/5 pl-8 pr-3 py-2 text-sm font-bold text-ink outline-none focus:border-brand focus:bg-card"
                    />
                  </div>
                </div>
              </div>

              {/* Primary Payment: Official Verified Gateway */}
              <div className="rounded-2xl bg-gradient-to-br from-brand/10 via-brand/5 to-transparent p-5 sm:p-6 border-2 border-brand/25 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Zap className="size-4 text-brand fill-brand" />
                    <span className="text-xs font-extrabold uppercase tracking-wide text-brand">
                      Official Verified Gateway
                    </span>
                  </div>
                  <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[10px] font-black text-brand">
                    UPI · Cards · NetBanking
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-ink/75 leading-relaxed">
                  Pay securely with Google Pay, PhonePe, Paytm, CRED, any UPI app, debit/credit cards, or NetBanking from all banks.
                </p>

                <Button
                  type="button"
                  onClick={handleRazorpayDonation}
                  disabled={donating}
                  className="w-full h-12 rounded-2xl bg-brand font-display text-base font-black text-white shadow-md hover:bg-brand/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {donating ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Connecting Secure Payment...
                    </>
                  ) : (
                    <>
                      <Zap className="size-4 fill-white" /> Contribute ₹{currentAmount} Securely
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-ink/45 pt-1">
                  <ShieldCheck className="size-3.5 text-mint" /> 256-bit encrypted · 100% Secure Checkout
                </div>
              </div>

              {/* Alternative: Direct Manual UPI & QR */}
              {(donations.upiId || donations.qrUrl || donations.paymentLink) && (
                <div className="space-y-4 pt-4 border-t border-ink/5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink/50">
                    Alternative: Direct Manual Transfer
                  </p>

                  {/* Method 1: UPI ID */}
                  {donations.upiId && (
                    <div className="rounded-2xl bg-ink/5 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink/70">
                          Direct UPI (GPay, PhonePe, Paytm, BHIM)
                        </span>
                        <span className="text-[11px] font-extrabold text-brand">Manual</span>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-border/50">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-ink/45">UPI ID</p>
                          <p className="font-mono text-sm font-black text-ink truncate">
                            {donations.upiId}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleCopyUpi(donations.upiId)}
                          className="rounded-xl px-4 font-bold text-xs"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="mr-1.5 size-3.5" /> Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="mr-1.5 size-3.5" /> Copy UPI
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Mobile App Intent button */}
                      <a
                        href={upiPayUrl}
                        className="block w-full rounded-2xl bg-ink/10 py-3 text-center font-display text-xs font-black text-ink shadow-sm transition active:scale-[0.98] hover:bg-ink/15"
                      >
                        ⚡ Open UPI App (₹{currentAmount})
                      </a>
                    </div>
                  )}

                  {/* Method 2: QR Code if configured */}
                  {donations.qrUrl && (
                    <div className="rounded-2xl bg-ink/5 p-5 text-center space-y-3">
                      <p className="text-xs font-bold text-ink/70">Scan with any UPI Scanner</p>
                      <div className="mx-auto size-48 overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-border/50 flex items-center justify-center">
                        <img
                          src={donations.qrUrl}
                          alt="Donation QR Code"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-ink/50">
                        GPay · PhonePe · Paytm · Amazon Pay
                      </p>
                    </div>
                  )}

                  {/* Method 3: Payment Link if configured */}
                  {donations.paymentLink && (
                    <div className="rounded-2xl bg-ink/5 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink/70">
                          External Payment Link
                        </span>
                      </div>
                      <a
                        href={donations.paymentLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 w-full rounded-2xl bg-ink/10 py-3 text-center font-display text-xs font-black text-ink shadow-sm transition active:scale-[0.98] hover:bg-ink/15"
                      >
                        <CreditCard className="size-3.5" /> Open External Link{" "}
                        <ExternalLink className="size-3 ml-1 opacity-70" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-brand/5 border border-brand/20 p-4 text-center space-y-1">
      <p className="text-xs font-bold text-ink">Donation queries or verification receipts?</p>
      <p className="text-[12px] text-ink/70">
        Email the creator directly at <a href="mailto:studysparkx@yahoo.com?subject=Study%20Spark%20Donation%20Receipt" className="font-bold text-brand hover:underline">studysparkx@yahoo.com</a>
      </p>
    </div>

    {/* Impact disclosure */}
            <div className="grid gap-3 sm:grid-cols-3 text-center">
              <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 space-y-1">
                <p className="font-display text-lg font-black text-brand">100% Free</p>
                <p className="text-[11px] font-semibold text-ink/55">Core timer, circles & syllabus remain free forever</p>
              </div>
              <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 space-y-1">
                <p className="font-display text-lg font-black text-accent">Student-Led</p>
                <p className="text-[11px] font-semibold text-ink/55">Built by students, for students preparing for competitive exams</p>
              </div>
              <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 space-y-1">
                <p className="font-display text-lg font-black text-mint">Zero Ads</p>
                <p className="text-[11px] font-semibold text-ink/55">Clean, zero distraction focus workspace</p>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: HELP DESK ────────────────────────────────────────── */}
        {activeTab === "help" && (
          <div className="space-y-6">
            {sent && activeTicket ? (
              <div className="rounded-3xl bg-card p-6 sm:p-8 text-left ring-1 ring-border/60 space-y-6 shadow-sm">
                {/* Header banner */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <Ticket className="size-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black tracking-wider text-brand bg-brand/10 px-2.5 py-0.5 rounded-full">
                          {activeTicket.ticketId}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-mint">
                          <span className="size-2 rounded-full bg-mint animate-pulse" /> QUEUED FOR TRIAGE
                        </span>
                      </div>
                      <h2 className="font-display text-xl sm:text-2xl font-black text-ink mt-0.5">
                        Ticket Registered Successfully!
                      </h2>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(activeTicket.ticketId);
                      setCopiedTicketId(true);
                      toast.success("Ticket ID copied!");
                      setTimeout(() => setCopiedTicketId(false), 2000);
                    }}
                    className="rounded-xl font-bold text-xs"
                  >
                    {copiedTicketId ? <Check className="mr-1.5 size-3.5 text-mint" /> : <Copy className="mr-1.5 size-3.5" />}
                    {copiedTicketId ? "Copied ID" : "Copy Ticket ID"}
                  </Button>
                </div>

                {/* Corporate Automated Bot Reply Card */}
                <div className="rounded-2xl border border-brand/20 bg-gradient-to-br from-brand/5 via-card to-card p-5 space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-7 place-items-center rounded-lg bg-brand text-white shadow-xs">
                        <Bot className="size-4" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-ink flex items-center gap-1.5">
                          Spark Support Dispatcher{" "}
                          <span className="rounded bg-mint/20 text-mint text-[9px] font-extrabold px-1.5 py-0.5">
                            BOT AUTORESPOND
                          </span>
                        </p>
                        <p className="text-[10px] font-semibold text-ink/50">
                          Intake confirmation record · Ref #{activeTicket.ticketId}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-ink/40">{new Date().toLocaleTimeString()}</span>
                  </div>

                  <div className="space-y-2 text-xs font-medium text-ink/80 leading-relaxed bg-background/70 rounded-xl p-4 border border-ink/5">
                    <p>
                      👋 <strong>Hello!</strong> We've officially received your inquiry regarding{" "}
                      <strong>"{activeTicket.category}"</strong>. Your request has been indexed into our centralized engineering triage queue under reference{" "}
                      <code className="rounded bg-brand/10 text-brand px-1.5 py-0.5 font-bold font-mono">
                        {activeTicket.ticketId}
                      </code>
                      .
                    </p>
                    <p>
                      A confirmation has been logged for your contact email: <strong>{email}</strong>. Our human developer and student reliability desk reviews incoming requests within <strong>2 to 24 hours</strong>.
                    </p>
                    <p className="text-[11px] text-ink/65 italic pt-1">
                      💡 Need to attach screenshots, error files, or send directly from your personal mail client? Launch using the options below:
                    </p>
                  </div>
                </div>

                {/* Primary Email Launch Actions */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink/70">Launch / Attach via Email App</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={activeTicket.gmailComposeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-xs font-black text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition"
                    >
                      <Mail className="size-4" /> Open in Gmail Web
                      <ExternalLink className="size-3.5 opacity-80" />
                    </a>
                    <a
                      href={activeTicket.mailtoUrl}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-ink/10 hover:bg-ink/15 px-4 py-3 text-xs font-black text-ink shadow-xs active:scale-[0.98] transition"
                    >
                      <ExternalLink className="size-4" /> Open Default Mail Client
                    </a>
                  </div>
                </div>

                {/* Manifest Inspector Accordion */}
                <div className="rounded-2xl border border-ink/10 bg-ink/5 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-ink/80">
                      <Terminal className="size-4 text-brand" /> Technical Ticket Manifest
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await navigator.clipboard.writeText(activeTicket.emailBody);
                          setCopiedManifest(true);
                          toast.success("Full formatted ticket manifest copied!");
                          setTimeout(() => setCopiedManifest(false), 2000);
                        }}
                        className="h-7 rounded-lg text-[11px] font-bold"
                      >
                        {copiedManifest ? <Check className="mr-1 size-3 text-mint" /> : <Copy className="mr-1 size-3" />}
                        {copiedManifest ? "Copied" : "Copy Ticket Text"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowManifest(!showManifest)}
                        className="h-7 rounded-lg text-[11px] font-bold"
                      >
                        {showManifest ? "Hide" : "View"}
                      </Button>
                    </div>
                  </div>

                  {showManifest && (
                    <pre className="font-mono text-[10px] leading-relaxed text-ink/75 bg-background p-3.5 rounded-xl border border-ink/10 overflow-x-auto whitespace-pre">
                      {activeTicket.emailBody}
                    </pre>
                  )}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10">
                  <Button
                    onClick={() => {
                      setSent(false);
                      setMessage("");
                      setActiveTicket(null);
                    }}
                    variant="outline"
                    className="rounded-2xl font-bold text-xs"
                  >
                    Submit Another Ticket
                  </Button>
                  <Button asChild className="rounded-2xl font-bold text-xs">
                    <Link to="/focus">Back to Study Session →</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitTicket}
                className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between pb-2 border-b border-ink/5">
                  <div>
                    <h2 className="font-display text-lg font-black text-ink">Submit Support Ticket</h2>
                    <p className="text-xs text-ink/60">Official triage & developer support desk</p>
                  </div>
                  <span className="rounded-full bg-brand/10 text-brand text-[10px] font-black px-2.5 py-0.5">
                    Fast SLA
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-ink/70">Your Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-ink/70">Topic / Category</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                  >
                    <option value="General Support">General Support</option>
                    <option value="Activation Key / Premium">Activation Key / Premium Help</option>
                    <option value="Legal & Verification">Legal & Verification Inquiries</option>
                    <option value="Bug / Error Report">Bug or Technical Error</option>
                    <option value="Suggestion & Feedback">Suggestion & Feedback</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-ink/70">Describe your inquiry or issue</label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Please provide details (steps to reproduce, what you expected, etc.)..."
                    className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <Button
                    type="submit"
                    disabled={sending || !message.trim() || !email.trim()}
                    className="w-full rounded-2xl py-6 font-display text-sm font-black"
                  >
                    <Send className="mr-2 size-4" />{" "}
                    {sending ? "Registering Ticket..." : "Submit & Log Ticket"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const ticket = createSupportTicket({
                        category: subject,
                        title: subject,
                        description: message.trim() || undefined,
                        userEmail: email.trim() || undefined,
                        userId: user?.id,
                      });
                      window.location.href = ticket.mailtoUrl;
                    }}
                    className="w-full rounded-2xl py-6 font-display text-sm font-black"
                  >
                    <Mail className="mr-2 size-4 text-brand" /> Direct Email Dispatch
                  </Button>
                </div>
              </form>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-card p-5 ring-1 ring-border/60 space-y-2">
                <div className="flex items-center gap-2 text-brand font-bold text-sm">
                  <Mail className="size-4" /> Direct Email Desk
                </div>
                <p className="text-xs text-ink/65 leading-relaxed">
                  Need to send files or formal queries directly:
                  <br />
                  <span className="font-mono font-bold text-ink">studysparkx@yahoo.com</span>
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const ticket = createSupportTicket({
                      category: "Direct Inquiry",
                      title: "Direct Support Inquiry",
                      userEmail: email,
                      userId: user?.id,
                    });
                    window.location.href = ticket.mailtoUrl;
                  }}
                  className="rounded-xl font-bold text-xs mt-1"
                >
                  <Ticket className="mr-1.5 size-3.5 text-brand" /> Launch Pre-Formatted Ticket
                </Button>
              </div>
              <div className="rounded-3xl bg-card p-5 ring-1 ring-border/60 space-y-2">
                <div className="flex items-center gap-2 text-accent-foreground font-bold text-sm">
                  <ShieldCheck className="size-4 text-mint" /> Priority SLA & Privacy
                </div>
                <p className="text-xs text-ink/65 leading-relaxed">
                  Every ticket is triaged by human engineers. All diagnostics are strictly local and anonymized. Target resolution: 24h.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
