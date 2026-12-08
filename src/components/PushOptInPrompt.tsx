import { useEffect, useState } from "react";
import { Bell, Sparkles, X } from "lucide-react";
import { useUser } from "@/lib/auth";
import {
  getCurrentPushSubscription,
  isWebPushSupported,
  subscribeToWebPush,
} from "@/lib/web-push-client";

const DISMISS_KEY_PREFIX = "sparkx_push_prompt_dismissed_v1_";

export function PushOptInPrompt() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    if (!isWebPushSupported()) return;
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      return;
    }

    const dismissKey = `${DISMISS_KEY_PREFIX}${user.id}`;
    try {
      if (localStorage.getItem(dismissKey) === "1") return;
    } catch {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const checkAndSchedule = async () => {
      try {
        const existing = await getCurrentPushSubscription();
        if (cancelled || existing) return;

        timer = setTimeout(() => {
          if (cancelled) return;
          try {
            if (sessionStorage.getItem("sparkx_tour_active") === "true") return;
          } catch {
            // ignore storage errors
          }
          setOpen(true);
        }, 2500);
      } catch {
        // ignore check errors
      }
    };

    checkAndSchedule();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.id]);

  if (!open || !user?.id) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(`${DISMISS_KEY_PREFIX}${user.id}`, "1");
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  };

  const handleEnable = async () => {
    if (subscribing) return;
    setSubscribing(true);
    setError(null);

    try {
      const res = await subscribeToWebPush(user.id);
      if (res.ok) {
        try {
          localStorage.setItem(`${DISMISS_KEY_PREFIX}${user.id}`, "1");
        } catch {
          // ignore
        }
        setDone(true);
        setTimeout(() => setOpen(false), 1200);
      } else {
        setError(res.error || "Could not enable alerts. Please try again.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not enable alerts."
      );
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="push-optin-title"
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-border/70 bg-card/95 p-5 shadow-2xl">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close notification prompt"
          className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3.5">
          <div className="relative shrink-0">
            <img
              src="/assets/mascot/mimo_excited.jpg"
              alt="Mimo"
              className="h-14 w-14 rounded-2xl object-cover border border-primary/25 shadow-sm"
            />
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
              <Bell className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="min-w-0 pr-5">
            <div className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary mb-1.5">
              <Sparkles className="h-3 w-3" />
              Background Alerts
            </div>
            <h2
              id="push-optin-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Stay updated with Mimo
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Opt in to get study reminders, streak nudges, and SparkX updates
              even when your browser tab is closed.
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        {done ? (
          <div className="mt-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2.5 text-center text-xs font-medium text-emerald-500">
            Alerts enabled! You&apos;re all set.
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleEnable}
              disabled={subscribing}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              <Bell className="h-3.5 w-3.5" />
              {subscribing ? "Enabling..." : "Enable Alerts"}
            </button>
            <button
              type="button"
              onClick={dismiss}
              disabled={subscribing}
              className="rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors"
            >
              Maybe later
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
