import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  X,
  Crown,
  CheckCircle2,
  Sparkles,
  Send,
  Compass,
  ExternalLink,
  Bot,
  Loader2,
  Bell,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useIsPremium } from "@/components/PremiumGate";
import { createSupportTicket, type GeneratedTicket } from "@/lib/support-ticket";
import { startMimoWalkthrough } from "@/components/AppWalkthrough";

interface LiveScreenContext {
  path: string;
  title: string;
  watchingSummary: string;
  viewport: string;
  recentPages: string[];
}

function captureLiveScreenContext(): LiveScreenContext {
  if (typeof window === "undefined") {
    return { path: "/", title: "Study SparkX", watchingSummary: "Home", viewport: "unknown", recentPages: [] };
  }
  const path = window.location.pathname;
  const title = document.title || "Study SparkX";

  // Read visible headings & active tabs so support knows what the user was watching
  const parts: string[] = [];
  const mainEl = document.querySelector("main") || document.body;
  const heading = mainEl.querySelector("h1, h2")?.textContent?.trim();
  if (heading) parts.push(heading.slice(0, 60));

  const activeTabs = Array.from(
    mainEl.querySelectorAll<HTMLElement>('[aria-selected="true"], [data-state="active"], .bg-brand.text-white')
  )
    .map((el) => el.textContent?.trim())
    .filter((t): t is string => !!t && t.length > 1 && t.length < 40);
  if (activeTabs.length > 0) {
    parts.push(Array.from(new Set(activeTabs)).slice(0, 3).join(" · "));
  }

  let recentPages: string[] = [];
  try {
    const raw = JSON.parse(sessionStorage.getItem("sparkx_recent_pages") || "[]");
    if (Array.isArray(raw)) recentPages = raw.slice(0, 5);
  } catch {}

  return {
    path,
    title,
    watchingSummary: parts.join(" — ") || title,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    recentPages,
  };
}

function getSuggestedBugsForPath(path: string): string[] {
  if (path.startsWith("/hub")) {
    return [
      "Question or math formula looks broken",
      "Wrong chapter questions shown",
      "Test won't launch or submit",
      "Pro / VIP gate still locking papers",
    ];
  }
  if (path.startsWith("/focus")) {
    return [
      "Timer stopped or didn't save session",
      "Today's study time or streak didn't update",
      "Ambient sound or companion glitch",
      "Focus page layout / button issue",
    ];
  }
  if (path.startsWith("/circles")) {
    return [
      "Can't join or create a Study Circle",
      "Circle chat messages not loading",
      "Leaderboard stats look out of sync",
      "Report spam or circle bug",
    ];
  }
  if (path.startsWith("/premium") || path.startsWith("/materials")) {
    return [
      "Activation key redeemed but still locked",
      "VIP grant or payment not reflected",
      "Study material / PDF not opening",
      "Pricing or checkout error",
    ];
  }
  return [
    "Something on this page isn't loading",
    "Button or feature not responding",
    "Pro / VIP access not showing",
    "Visual / layout glitch on screen",
  ];
}

function localInstantFix(bug: string, ctx: LiveScreenContext): string {
  const b = bug.toLowerCase();
  if (b.includes("formula") || b.includes("math") || b.includes("loading") || b.includes("not reflecting") || b.includes("sync")) {
    return "Quick Fix: Try a hard refresh (Ctrl+Shift+R on desktop, or close & reopen the tab on mobile) so the latest Study SparkX bundle loads instead of an older cached copy. Your progress is safely saved.";
  }
  if (b.includes("locked") || b.includes("vip") || b.includes("key") || b.includes("payment")) {
    return "Quick Fix: Your Pro status auto-refreshes every 12 seconds. If you just redeemed a key or received VIP, wait ~15s or sign out & back in once from Settings. Our team has also received your ticket with your account ID.";
  }
  if (b.includes("timer") || b.includes("streak")) {
    return "Quick Fix: Make sure you're online when ending a session so it syncs to your streak ledger. If a session was offline, it queues automatically and syncs as soon as connection returns.";
  }
  return `Mimo logged your exact screen (${ctx.path}) and details. Try refreshing the page once if the UI looks stuck—and we'll follow up on your ticket if needed!`;
}

export function openQuickSupport(_defaultCategoryId?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sparkx:open-support"));
  }
}

export function QuickSupportDrawer() {
  const { user } = useUser();
  const isPremium = !!useIsPremium().data;
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [ctx, setCtx] = useState<LiveScreenContext>(() => captureLiveScreenContext());
  const [selectedBug, setSelectedBug] = useState<string>("");
  const [extraNote, setExtraNote] = useState("");
  const [notifyUpdates, setNotifyUpdates] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [ticket, setTicket] = useState<GeneratedTicket | null>(null);

  // Track lightweight page trail in sessionStorage so support sees where the user came from
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const cur = window.location.pathname;
      const prev: string[] = JSON.parse(sessionStorage.getItem("sparkx_recent_pages") || "[]");
      if (prev[0] !== cur) {
        sessionStorage.setItem("sparkx_recent_pages", JSON.stringify([cur, ...prev].slice(0, 6)));
      }
    } catch {}
  });

  useEffect(() => {
    const handler = () => {
      setCtx(captureLiveScreenContext());
      setTicket(null);
      setSelectedBug("");
      setExtraNote("");
      setAiAdvice("");
      setNotifyUpdates(true);
      setOpen(true);
    };
    window.addEventListener("sparkx:open-support", handler);
    return () => window.removeEventListener("sparkx:open-support", handler);
  }, []);

  if (!open) return null;

  const suggestions = getSuggestedBugsForPath(ctx.path);

  async function fetchAiHelp(bugLabel: string, screenCtx: LiveScreenContext) {
    setAiLoading(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const prompt = `A Study SparkX student is on page "${screenCtx.path}" (viewing: "${screenCtx.watchingSummary}") and reported this issue: "${bugLabel}"${extraNote.trim() ? ` (Note: ${extraNote.trim()})` : ""}. Give a short, friendly 2-3 sentence troubleshooting tip or quick fix they can try right now while our support team reviews their ticket. Plain text, no markdown headers.`;
      const res = await fetch("/api/spark-ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sess.session?.access_token ? { Authorization: `Bearer ${sess.session.access_token}` } : {}),
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: prompt }],
          mode: "support",
        }),
      });
      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let full = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          full += decoder.decode(value, { stream: true });
        }
        const cleaned = full.replace(/\$\$[\s\S]*?\$\$/g, "").trim();
        if (cleaned.length > 20) {
          setAiAdvice(cleaned.slice(0, 500));
          setAiLoading(false);
          return;
        }
      }
    } catch {
      // fallback below
    }
    setAiAdvice(localInstantFix(bugLabel, screenCtx));
    setAiLoading(false);
  }

  async function handleOneTapReport(bugLabel: string) {
    if (submitting) return;
    setSelectedBug(bugLabel);
    setSubmitting(true);

    const priorityTag = isPremium ? "PRO_VIP_PRIORITY" : "STANDARD";
    const updateTag = notifyUpdates ? "UPDATES_REQUESTED" : "NO_UPDATES";
    const autoDescription = [
      `Issue: ${bugLabel}`,
      `Current Page: ${ctx.path}`,
      `Viewing: ${ctx.watchingSummary}`,
      `Recent Trail: ${ctx.recentPages.join(" -> ") || ctx.path}`,
      `Viewport: ${ctx.viewport}`,
      `Tier: ${priorityTag}`,
      `Future Updates: ${notifyUpdates ? "Yes, notify user when seen/resolved" : "No"}`,
      extraNote.trim() ? `User Note: ${extraNote.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const generated = createSupportTicket({
      category: `1-Tap Report (${ctx.path})`,
      title: bugLabel,
      description: autoDescription,
      userEmail: user?.email || "in-app-user",
      userId: user?.id,
    });

    const fullBody = `[TICKET #${generated.ticketId}] [${priorityTag}] [${updateTag}]\n${autoDescription}`;
    let delivered = false;

    try {
      const { error: rpcErr } = await supabase.rpc("send_feedback", {
        _kind: "bug",
        _body: fullBody,
        _anonymous: false,
        _page: ctx.path,
      });
      if (!rpcErr) delivered = true;
    } catch {}

    if (!delivered) {
      for (const fallbackKind of ["bug", "other"] as const) {
        try {
          const { error: insertErr } = await supabase.from("feedback").insert({
            user_id: user?.id,
            body: fullBody,
            kind: fallbackKind,
            anonymous: false,
            page: ctx.path,
            status: "new",
          });
          if (!insertErr) {
            delivered = true;
            break;
          }
        } catch {}
      }
    }

    if (delivered) {
      void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
      void qc.invalidateQueries({ queryKey: ["my-feedback"] });
    } else {
      toast.error("Could not send report to server — saved locally. Please try again.");
    }

    try {
      const existing = JSON.parse(localStorage.getItem("spark_support_tickets") || "[]");
      existing.unshift({
        ticketId: generated.ticketId,
        category: `${ctx.path} — ${bugLabel}`,
        date: new Date().toISOString(),
        status: "open",
        notifyUpdates,
      });
      localStorage.setItem("spark_support_tickets", JSON.stringify(existing.slice(0, 10)));
    } catch {}

    setTicket(generated);
    setSubmitting(false);
    toast.success(`🎫 Ticket #${generated.ticketId} raised!`);
    void fetchAiHelp(bugLabel, ctx);
  }

  return (
    <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-ink/50 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-black text-foreground">
              {ticket ? "Ticket Raised + AI Fix" : "1-Tap Bug Report & AI Help"}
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

        {/* Live Auto-Captured Context Pill */}
        <div className="rounded-2xl bg-muted/50 border border-border/60 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-brand">
            <Eye className="size-3.5" /> Auto-Detected Screen Context
          </div>
          <p className="text-xs font-bold text-foreground truncate">
            Page: <span className="font-mono text-brand">{ctx.path}</span> · {ctx.watchingSummary}
          </p>
          {ctx.recentPages.length > 1 && (
            <p className="text-[10px] text-muted-foreground truncate">
              Recent: {ctx.recentPages.join(" → ")}
            </p>
          )}
        </div>

        {/* Before Submit: 1-Tap Issue Chips + Notify Toggle */}
        {!ticket && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl bg-brand/5 p-3 border border-brand/20">
              <img
                src="/assets/mascot/mimo_sad.jpg"
                alt="Mimo Helper"
                className="size-11 rounded-xl object-cover border border-brand/30 shrink-0"
              />
              <p className="text-xs font-semibold text-foreground/90 leading-snug">
                Tap what's wrong below—Mimo raises your ticket with full screen context <strong>and</strong> gives an instant AI fix!
              </p>
            </div>

            <div className="grid gap-2">
              {suggestions.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleOneTapReport(sym)}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/80 px-4 py-3 text-left text-xs font-bold text-foreground transition hover:border-brand hover:bg-brand/10 active:scale-[0.99] disabled:opacity-50"
                >
                  <span>{sym}</span>
                  <Send className="size-3.5 text-brand shrink-0" />
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Optional: describe another bug & hit Report…"
                maxLength={160}
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-brand"
              />
              <Button
                type="button"
                size="sm"
                disabled={submitting || !extraNote.trim()}
                onClick={() => void handleOneTapReport(extraNote.trim())}
                className="rounded-xl bg-brand text-white text-xs font-bold shrink-0"
              >
                1-Tap Report
              </Button>
            </div>

            {/* Future Updates Checkbox */}
            <label className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={notifyUpdates}
                onChange={(e) => setNotifyUpdates(e.target.checked)}
                className="size-4 rounded border-border accent-brand"
              />
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Bell className="size-3.5 text-brand shrink-0" />
                Get future updates when this issue is reviewed or resolved
              </span>
            </label>
          </div>
        )}

        {/* After Submit: Ticket Confirmation + Instant AI Fix */}
        {ticket && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center gap-3">
              <CheckCircle2 className="size-6 text-emerald-500 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-300">
                  Ticket #{ticket.ticketId} · {selectedBug}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {notifyUpdates ? "🔔 You'll be updated when seen/resolved." : "Logged to support queue."}
                </p>
              </div>
            </div>

            {/* AI Instant Help Box */}
            <div className="rounded-2xl border border-brand/30 bg-brand/5 p-4 space-y-2">
              <div className="flex items-center gap-2">
                <img
                  src="/assets/mascot/mimo_excited.jpg"
                  alt="Mimo AI Fix"
                  className="size-8 rounded-lg object-cover border border-brand/30"
                />
                <span className="inline-flex items-center gap-1 text-xs font-black text-brand">
                  <Bot className="size-3.5" /> Spark AI Instant Fix
                </span>
              </div>
              {aiLoading ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
                  <Loader2 className="size-3.5 animate-spin text-brand" />
                  Analyzing your screen & generating a quick fix…
                </div>
              ) : (
                <p className="text-xs font-medium text-foreground/90 leading-relaxed whitespace-pre-line">
                  {aiAdvice}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Button size="sm" onClick={() => setOpen(false)} className="rounded-xl bg-brand text-white text-xs font-bold">
                Done
              </Button>
            </div>
          </div>
        )}

        {/* Footer links */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[11px]">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              startMimoWalkthrough();
            }}
            className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline"
          >
            <Compass className="size-3.5" /> Replay App Tour
          </button>
          <Link
            to="/support"
            search={{ tab: "help" }}
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
          >
            Full Support Center (2-Tap Categories) <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
