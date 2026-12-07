import { useState, useEffect } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useConfig } from "@/lib/app-config";
import { initiateRazorpayDonation } from "@/lib/razorpay";
import { createSupportTicket, type GeneratedTicket, SUPPORT_EMAIL } from "@/lib/support-ticket";

type Tab = "donate" | "help";

type SupportSearchParams = {
  tab?: Tab;
  category?: string;
  subject?: string;
  message?: string;
};

export const Route = createFileRoute("/support")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): SupportSearchParams => ({
    tab: search.tab === "help" ? "help" : search.tab === "donate" ? "donate" : undefined,
    category: typeof search.category === "string" ? search.category : undefined,
    subject: typeof search.subject === "string" ? search.subject : undefined,
    message: typeof search.message === "string" ? search.message : undefined,
  }),
  head: () => ({
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/support" }],
    meta: [
      { title: "Support & Donate — Study SparkX" },
      {
        name: "description",
        content: "Support Study SparkX with a donation, or contact our support team for help.",
      },
      { property: "og:title", content: "Support & Donate — Study SparkX" },
      {
        property: "og:description",
        content: "Support Study SparkX with a donation, or contact our support team for help.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

export function SupportPage() {
  const search = Route.useSearch();
  const { user } = useUser();
  const { donations, ready } = useConfig();

  // If user navigated with help intent, open help tab directly
  const hasHelpIntent = search.tab === "help" || !!search.message || !!search.category || !!search.subject;
  const [activeTab, setActiveTab] = useState<Tab>(hasHelpIntent ? "help" : "donate");

  // Contact form state with prefilled context
  const [email, setEmail] = useState(user?.email ?? "");
  const [subject, setSubject] = useState(search.category || search.subject || "General Support");
  const [message, setMessage] = useState(search.message || "");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeTicket, setActiveTicket] = useState<GeneratedTicket | null>(null);
  const [notifyUpdates, setNotifyUpdates] = useState(true);
  const [quickCat, setQuickCat] = useState<string | null>(null);

  const QUICK_CATEGORIES: { id: string; emoji: string; symptoms: string[] }[] = [
    {
      id: "Exam Hub & Questions",
      emoji: "📚",
      symptoms: [
        "Formula or math looks broken",
        "Wrong chapter questions shown",
        "Test won't launch or submit",
        "Answer or explanation mismatch",
      ],
    },
    {
      id: "Activation Key / Premium",
      emoji: "👑",
      symptoms: [
        "Key activated but still locked",
        "VIP grant not showing yet",
        "Payment completed, not unlocked",
        "Need help activating Pro Pass",
      ],
    },
    {
      id: "Bug / Error Report",
      emoji: "⏱️",
      symptoms: [
        "Timer stopped or didn't save",
        "Streak count looks wrong",
        "Circle chat or join issue",
        "Google sign-in / account issue",
      ],
    },
    {
      id: "Suggestion & Feedback",
      emoji: "✨",
      symptoms: [
        "Request a new exam or paper",
        "Suggest a UI improvement",
        "General support question",
        "Other feedback",
      ],
    },
  ];
  const [copiedTicketId, setCopiedTicketId] = useState(false);

  useEffect(() => {
    if (search.tab === "help" || search.message || search.category || search.subject) {
      setActiveTab("help");
    }
    if (search.category || search.subject) {
      setSubject(search.category || search.subject || "General Support");
    }
    if (search.message) {
      setMessage(search.message);
    }
  }, [search.tab, search.category, search.subject, search.message]);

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
        user_id: user?.id,
        body: `[TICKET #${ticket.ticketId}] [${subject}] [${notifyUpdates ? "UPDATES_REQUESTED" : "NO_UPDATES"}] Contact: ${email}\n\n${message}`,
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
              <div className="rounded-3xl bg-card p-6 sm:p-8 text-center ring-1 ring-border/60 space-y-5 shadow-sm max-w-lg mx-auto">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint/15 text-mint">
                  <CheckCircle2 className="size-8" />
                </div>

                <div className="space-y-1.5">
                  <span className="inline-block rounded-full bg-brand/10 px-3 py-1 font-mono text-xs font-black text-brand">
                    Ticket #{activeTicket.ticketId}
                  </span>
                  <h2 className="font-display text-2xl font-black text-ink">Ticket Received!</h2>
                  <p className="text-xs sm:text-sm font-medium text-ink/70">
                    We've got your inquiry. Our team will review it and reply to <strong>{email}</strong> shortly.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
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
                    {copiedTicketId ? "Copied" : "Copy Ticket ID"}
                  </Button>
                  <a
                    href={activeTicket.gmailComposeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink/5 hover:bg-ink/10 px-3.5 py-2 text-xs font-bold text-ink transition"
                  >
                    <Mail className="size-3.5 text-brand" /> Open in Gmail
                  </a>
                </div>

                <div className="pt-3 border-t border-ink/5 flex items-center justify-center gap-3">
                  <Button
                    onClick={() => {
                      setSent(false);
                      setMessage("");
                      setActiveTicket(null);
                    }}
                    variant="ghost"
                    className="rounded-xl text-xs font-bold text-ink/60 hover:text-ink"
                  >
                    Send another message
                  </Button>
                  <Button asChild className="rounded-xl text-xs font-bold">
                    <Link to="/focus">Back to App →</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitTicket}
                className="rounded-3xl bg-card p-6 sm:p-8 ring-1 ring-border/60 space-y-4 shadow-sm"
              >
                <div className="space-y-1 pb-1">
                  <h2 className="font-display text-lg font-black text-ink">Submit Support Ticket</h2>
                  <p className="text-xs text-ink/60">Pick a quick category below or describe your issue.</p>
                </div>

                {/* 2-Tap Quick Category & Symptom Picker */}
                <div className="rounded-2xl border border-border/70 bg-muted/30 p-3.5 space-y-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-brand">
                    ⚡ 2-Tap Quick Select (Auto-fills ticket)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_CATEGORIES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setQuickCat(quickCat === c.id ? null : c.id);
                          setSubject(c.id);
                        }}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                          quickCat === c.id
                            ? "border-brand bg-brand/10 text-brand"
                            : "border-border/70 bg-background/80 text-foreground hover:border-brand/40"
                        }`}
                      >
                        <span>{c.emoji}</span>
                        <span className="truncate">{c.id}</span>
                      </button>
                    ))}
                  </div>
                  {quickCat && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_CATEGORIES.find((c) => c.id === quickCat)?.symptoms.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => {
                            setSubject(quickCat);
                            setMessage(`Issue: ${sym}\nDetails: `);
                            toast.info(`Selected "${sym}" — click Submit Ticket below!`);
                          }}
                          className="rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-[11px] font-bold text-foreground hover:bg-brand hover:text-white transition"
                        >
                          {sym}
                        </button>
                      ))}
                    </div>
                  )}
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
                    <option value="Bug / Error Report">Bug or Error Report</option>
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
                    placeholder="Please describe what you need help with..."
                    className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand resize-none"
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={notifyUpdates}
                    onChange={(e) => setNotifyUpdates(e.target.checked)}
                    className="size-4 rounded accent-brand"
                  />
                  <span className="text-xs font-semibold text-ink/80">
                    Get future updates on this issue when it is reviewed or resolved
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={sending || !message.trim() || !email.trim()}
                  className="w-full rounded-2xl py-6 font-display text-sm font-black"
                >
                  <Send className="mr-2 size-4" />{" "}
                  {sending ? "Submitting..." : "Submit Ticket"}
                </Button>
              </form>
            )}

            <div className="rounded-2xl bg-ink/5 p-4 text-center text-xs text-ink/65">
              Need direct email? Reach out at{" "}
              <a
                href="mailto:studysparkx@yahoo.com?subject=Study%20Spark%20Support"
                className="font-bold text-brand hover:underline"
              >
                studysparkx@yahoo.com
              </a>
              . We review and reply within 24 hours.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
