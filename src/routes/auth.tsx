import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Brand } from "@/components/Brand";
import { Motivation } from "@/components/Motivation";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";
import { EncryptedText } from "@/components/ui/encrypted-text";
import { useUser } from "@/lib/auth";
import {
  captureReferralFromUrl,
  readPendingReferral,
  setPendingReferral,
  useReferralConfig,
  formatReferralGift,
} from "@/lib/referrals";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Sign in — Study Spark study timer" },
      {
        name: "description",
        content:
          "Sign in to Study Spark to track pomodoro study sessions, join study circles and post to the community.",
      },
      { property: "og:title", content: "Sign in — Study Spark study timer" },
      {
        property: "og:description",
        content: "Track your study hours, join circles and share progress with friends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function friendlyGoogleError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/popup was blocked/i.test(msg))
    return "Your browser blocked the Google window. Allow pop-ups for this site and tap again.";
  if (/cancel/i.test(msg))
    return "Google sign-in was closed before it finished. Tap the button again and pick your account.";
  if (/preview mode|new tab/i.test(msg))
    return "Google sign-in can't finish inside this preview. Open the app in its own browser tab and try again.";
  return `Google sign-in failed: ${msg || "please try again"}`;
}

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const firstName = (
    (user?.user_metadata?.["display_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    ""
  ).trim().split(/\s+/)[0];
  function enterApp() {
    const token = sessionStorage.getItem("spark-invite-return");
    if (token && /^[0-9a-f-]{36}$/i.test(token)) {
      sessionStorage.removeItem("spark-invite-return");
      void navigate({ to: "/invite/$token", params: { token }, replace: true });
    } else void navigate({ to: "/focus", replace: true });
  }
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState<string>(() => captureReferralFromUrl() || readPendingReferral() || "");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const { enabled: referralsEnabled, config: referralConfig, orbsEnabled } = useReferralConfig();

  useEffect(() => {
    const captured = captureReferralFromUrl();
    if (captured) setReferralCode(captured);
  }, []);

  // If a session already exists (or appears after returning from Google), go straight in.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) enterApp();
    });
    if (sessionStorage.getItem("spark-banned")) {
      sessionStorage.removeItem("spark-banned");
      toast.error("This account has been banned from Study Spark.");
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        sessionStorage.setItem("spark-welcome", "1");
        enterApp();
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name || email.split("@")[0] },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          return;
        }
        enterApp();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        enterApp();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
        extraParams: { prompt: "select_account" },
      });
      if (result.redirected) return; // browser is going to Google
      if (result.error) {
        toast.error(friendlyGoogleError(result.error));
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        toast.error("Google sign-in didn't finish. Please try again.");
        return;
      }
      toast.success("Signed in with Google");
      enterApp();
    } catch (err) {
      toast.error(friendlyGoogleError(err));
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[520px] flex-col justify-center bg-cream px-5 py-10 text-ink">
      <header className="mb-8">
        <Brand />
        <p className="mt-7 text-xs font-extrabold uppercase tracking-wider text-primary">
          <EncryptedText
            text={firstName ? `Welcome, ${firstName}!` : "The next chapter starts now"}
            revealDelayMs={40}
            encryptedClassName="text-primary/40"
            revealedClassName="text-primary"
          />
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight">
          Show up today.
          <br />
          Shine tomorrow.
        </h1>
      </header>
      <Motivation />
      <div className="h-6" />

      {sent ? (
        <div className="rounded-3xl bg-card p-5">
          <h2 className="font-display text-xl">Check your email</h2>
          <p className="mt-2 text-[13px] font-semibold text-ink/60">
            Check {email} for a confirmation link, then sign in.
          </p>
        </div>
      ) : (
        <CardContainer containerClassName="py-0" className="w-full">
          <CardBody className="h-auto w-full rounded-3xl bg-card p-5">
            <CardItem translateZ={30} className="w-full">
              <h2 className="font-display text-xl">
                {mode === "signup" ? "Start your first session" : "Welcome back"}
              </h2>
              <p className="mt-1 text-[13px] font-semibold text-ink/50">
                {mode === "signup"
                  ? "Track hours, join circles, share wins."
                  : "Your streak is waiting."}
              </p>

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                {mode === "signup" && (
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                />
                {mode === "signup" && referralsEnabled && (
                  <div className="space-y-1">
                    <input
                      value={referralCode}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setReferralCode(val);
                        setPendingReferral(val);
                      }}
                      placeholder="Referral code (optional, e.g. SPK-XXXXXXXX)"
                      className="w-full rounded-2xl bg-cream px-4 py-2.5 text-xs font-mono font-bold uppercase outline-none placeholder:normal-case placeholder:font-sans placeholder:font-semibold placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                    />
                    {referralCode.trim().length >= 5 && (
                      <p className="px-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        🎁 Referral active: earn {formatReferralGift(referralConfig.referee_gift, orbsEnabled)}!
                      </p>
                    )}
                  </div>
                )}
                <MagneticButton strength={0.3} maxDistance={30}>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-2xl bg-brand py-3.5 text-base font-extrabold text-brand-foreground transition active:scale-95 disabled:opacity-60"
                  >
                    {busy ? "One sec…" : mode === "signup" ? "Create account" : "Sign in"}
                  </Button>
                </MagneticButton>
              </form>

              <MagneticButton strength={0.3} maxDistance={30}>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleGoogle}
                  disabled={googleBusy}
                  className="mt-3 w-full rounded-2xl bg-cream py-3.5 text-base font-extrabold text-ink transition active:scale-95 disabled:opacity-60"
                >
                  {googleBusy ? "Opening Google…" : "Continue with Google"}
                </Button>
              </MagneticButton>

              <Button
                variant="ghost"
                onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
                className="mt-4 w-full text-center text-[12px] font-bold text-ink/50"
              >
                {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
              </Button>
            </CardItem>
          </CardBody>
        </CardContainer>
      )}

      <Link to="/" className="mt-6 text-center text-[12px] font-bold text-ink/40">
        Back home
      </Link>
    </div>
  );
}
