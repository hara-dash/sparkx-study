import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  X,
  Crown,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Send,
  Compass,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useIsPremium } from "@/components/PremiumGate";
import { createSupportTicket, type GeneratedTicket } from "@/lib/support-ticket";
import { startMimoWalkthrough } from "@/components/AppWalkthrough";

interface IssueCategory {
  id: string;
  label: string;
  emoji: string;
  symptoms: string[];
}

const ISSUE_CATEGORIES: IssueCategory[] = [
  {
    id: "Exam Hub & Questions",
    label: "Exam Hub & Questions",
    emoji: "📚",
    symptoms: [
      "Formula or math looks broken",
      "Wrong chapter questions shown",
      "Test won't launch or submit",
      "Answer or explanation mismatch",
    ],
  },
  {
    id: "Pro / VIP & Activation Keys",
    label: "Pro / VIP & Keys",
    emoji: "👑",
    symptoms: [
      "Key activated but still locked",
      "VIP grant not showing yet",
      "Payment completed, not unlocked",
      "Need help activating Pro Pass",
    ],
  },
  {
    id: "Focus Timer & Streak",
    label: "Timer & Streak",
    emoji: "⏱️",
    symptoms: [
      "Timer stopped or didn't save",
      "Today's study time didn't update",
      "Streak count looks wrong",
      "Ambient sound / companion issue",
    ],
  },
  {
    id: "Study Circles & Chat",
    label: "Circles & Chat",
    emoji: "👥",
    symptoms: [
      "Can't join or create a circle",
      "Messages not loading",
      "Leaderboard not updating",
      "Report spam or chat issue",
    ],
  },
  {
    id: "Login & Account",
    label: "Login & Account",
    emoji: "🔐",
    symptoms: [
      "Google sign-in failed",
      "Profile or avatar not saving",
      "App feels slow or stuck loading",
      "Other account issue",
    ],
  },
  {
    id: "Feature Request / Feedback",
    label: "Suggestion / Other",
    emoji: "✨",
    symptoms: [
      "Request a new exam or paper",
      "Suggest a UI improvement",
      "General question for support",
      "Something else looks off",
    ],
  },
];

export function openQuickSupport(defaultCategoryId?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sparkx:open-support", { detail: { categoryId: defaultCategoryId } }));
  }
}

export function QuickSupportDrawer() {
  const { user } = useUser();
  const isPremium = !!useIsPremium().data;

  const [open, setOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState<IssueCategory | null>(null);
  const [selectedSymptom, setSelectedSymptom] = useState<string>("");
  const [extraNote, setExtraNote] = useState("");
  const [sending, setSending] = useState(false);
  const [ticket, setTicket] = useState<GeneratedTicket | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ categoryId?: string }>).detail;
      setTicket(null);
      setExtraNote("");
      setSelectedSymptom("");
      if (detail?.categoryId) {
        const match = ISSUE_CATEGORIES.find((c) => c.id === detail.categoryId);
        setSelectedCat(match || null);
      } else {
        setSelectedCat(null);
      }
      setOpen(true);
    };
    window.addEventListener("sparkx:open-support", handler);
    return () => window.removeEventListener("sparkx:open-support", handler);
  }, []);

  if (!open) return null;

  const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";

  async function submitSmartReport(symptom: string) {
    if (!selectedCat || sending) return;
    setSelectedSymptom(symptom);
    setSending(true);

    const priorityTag = isPremium ? "PRO_VIP_PRIORITY" : "STANDARD";
    const autoDescription = [
      `Category: ${selectedCat.id}`,
      `Symptom: ${symptom}`,
      `Tier: ${priorityTag}`,
      `Page: ${currentPath}`,
      `Viewport: ${typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : "unknown"}`,
      extraNote.trim() ? `User note: ${extraNote.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const generated = createSupportTicket({
      category: selectedCat.id,
      title: `${selectedCat.label}: ${symptom}`,
      description: autoDescription,
      userEmail: user?.email || "in-app-user",
      userId: user?.id,
    });

    try {
      await supabase.from("feedback").insert({
        user_id: user?.id,
        body: `[TICKET #${generated.ticketId}] [${priorityTag}] [${selectedCat.id}] ${symptom}\nPage: ${currentPath}${extraNote.trim() ? `\nNote: ${extraNote.trim()}` : ""}`,
        kind: isPremium ? "pro-support" : "bug-report",
        page: currentPath,
      });
    } catch {
      // safe fallback
    }

    try {
      const existing = JSON.parse(localStorage.getItem("spark_support_tickets") || "[]");
      existing.unshift({
        ticketId: generated.ticketId,
        category: `${selectedCat.label} — ${symptom}`,
        date: new Date().toISOString(),
        status: "open",
      });
      localStorage.setItem("spark_support_tickets", JSON.stringify(existing.slice(0, 10)));
    } catch {}

    setTicket(generated);
    setSending(false);
    toast.success(`🎫 Ticket #${generated.ticketId} sent! Mimo captured all details.`);
  }

  return (
    <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-ink/50 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {selectedCat && !ticket && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCat(null);
                  setSelectedSymptom("");
                }}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
                aria-label="Back to categories"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-black text-foreground">
              {ticket ? "Report Sent!" : selectedCat ? selectedCat.label : "2-Tap Smart Help"}
            </h2>
            {isPremium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 text-[10px] font-black text-amber-600 dark:text-amber-300">
                <Crown className="size-3" /> Pro Priority
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
            aria-label="Close support"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Mimo Banner */}
        <div className="flex items-center gap-3 rounded-2xl bg-muted/40 p-3 border border-border/50">
          <img
            src={ticket ? "/assets/mascot/mimo_excited.jpg" : "/assets/mascot/mimo_sad.jpg"}
            alt="Mimo Support Cat"
            className="size-12 rounded-xl object-cover border border-brand/30 shrink-0"
          />
          <p className="text-xs font-semibold text-foreground/90 leading-snug">
            {ticket
              ? `Purr-fect! Ticket #${ticket.ticketId} is logged with your current page (${currentPath}) & account info.`
              : selectedCat
              ? "Tap what happened below—no need to type an explanation, Mimo attaches the details automatically!"
              : "Hit a snag? Just tap the area below and pick what went wrong—no long forms needed."}
          </p>
        </div>

        {/* State 1: Pick Category */}
        {!selectedCat && !ticket && (
          <div className="grid grid-cols-2 gap-2.5">
            {ISSUE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className="flex items-center gap-2.5 rounded-2xl border border-border/70 bg-background/70 p-3 text-left transition hover:border-brand/50 hover:bg-brand/5 active:scale-95"
              >
                <span className="text-xl shrink-0">{cat.emoji}</span>
                <span className="text-xs font-extrabold text-foreground leading-tight">{cat.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* State 2: Pick Symptom Chip (1 tap sends!) */}
        {selectedCat && !ticket && (
          <div className="space-y-3">
            <div className="space-y-2">
              <p className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Tap exact issue (submits instantly)
              </p>
              <div className="grid gap-2">
                {selectedCat.symptoms.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    disabled={sending}
                    onClick={() => void submitSmartReport(sym)}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/80 px-4 py-3 text-left text-xs font-bold text-foreground transition hover:border-brand hover:bg-brand/10 active:scale-[0.99] disabled:opacity-50"
                  >
                    <span>{sym}</span>
                    <Send className="size-3.5 text-brand shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <input
                type="text"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Optional 1-line note (e.g. NEET Q14) before tapping above…"
                maxLength={140}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        {/* State 3: Submitted Ticket Confirmation */}
        {ticket && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2 text-center">
            <CheckCircle2 className="mx-auto size-8 text-emerald-500" />
            <p className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-300">
              Ticket #{ticket.ticketId}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedCat?.label} · {selectedSymptom}
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <Button size="sm" onClick={() => setOpen(false)} className="rounded-xl bg-brand text-white text-xs font-bold">
                Done
              </Button>
            </div>
          </div>
        )}

        {/* Footer utilities */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[11px]">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              startMimoWalkthrough();
            }}
            className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline"
          >
            <Compass className="size-3.5" /> Replay 20s App Tour with Mimo
          </button>
          <Link
            to="/support"
            search={{ tab: "help" }}
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
          >
            Full Support Center <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
