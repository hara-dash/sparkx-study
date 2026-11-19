import { useEffect, useRef, useState } from "react";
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
import { captureReferralFromUrl } from "@/lib/referrals";

export const Route = createFileRoute("/auth")({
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

function isLovableOAuthBrokerAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith(".lovable.app") ||
    host.endsWith(".lovableproject.com") ||
    host.endsWith(".lovableproject-dev.com") ||
    host.endsWith(".lovable.dev") ||
    host.endsWith(".gptengineer.run") ||
    host.endsWith(".gpt-eng.com")
  );
}

function friendlyAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "Something went wrong");
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    return "Network connection error. Please check your internet connection and try again.";
  }
  if (/invalid login credentials/i.test(msg)) {
    return "Incorrect email or password. If you are new here, switch to 'Create account'.";
  }
  if (/email not confirmed/i.test(msg)) {
    return "Please confirm your email address first, or click 'Resend confirmation email' below.";
  }
  if (/rate limit|too many requests/i.test(msg)) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }
  return msg;
}

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const navigatingRef = useRef(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const firstName = (
    (user?.user_metadata?.["display_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    ""
  )
    .trim()
    .split(/\s+/)[0];

  async function enterApp() {
    if (navigatingRef.current) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    navigatingRef.current = true;
    const token = sessionStorage.getItem("spark-invite-return");
    if (token && /^[0-9a-f-]{36}$/i.test(token)) {
      sessionStorage.removeItem("spark-invite-return");
      void navigate({ to: "/invite/$token", params: { token }, replace: true });
    } else {
      void navigate({ to: "/focus", replace: true });
    }
  }

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  useEffect(() => {
    captureReferralFromUrl();

    // Check URL query/hash for email confirmation callbacks or error messages
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const urlMode = searchParams.get("mode");
      if (urlMode === "signup" || urlMode === "signin") {
        setMode(urlMode);
      }

      const errorDesc =
        searchParams.get("error_description") ||
        hashParams.get("error_description") ||
        searchParams.get("error") ||
        hashParams.get("error");
      if (errorDesc) {
        toast.error(decodeURIComponent(errorDesc.replace(/\+/g, " ")));
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      const tokenHash = searchParams.get("token_hash");
      const otpType = searchParams.get("type") as
        | "signup"
        | "email"
        | "recovery"
        | "magiclink"
        | null;
      if (tokenHash && otpType) {
        void supabase.auth
          .verifyOtp({ token_hash: tokenHash, type: otpType })
          .then(({ data, error }) => {
            window.history.replaceState({}, document.title, window.location.pathname);
            if (error) {
              toast.error(friendlyAuthError(error));
            } else if (data.session) {
              toast.success("Email verified! Signing you in…");
              sessionStorage.setItem("spark-welcome", "1");
              void enterApp();
            }
          });
      }
    }
  }, []);

  // If a session already exists (or appears after returning from OAuth / confirmation), go straight in.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void enterApp();
    });
    if (sessionStorage.getItem("spark-banned")) {
      sessionStorage.removeItem("spark-banned");
      toast.error("This account has been banned from Study Spark.");
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
        if (event === "SIGNED_IN") {
          sessionStorage.setItem("spark-welcome", "1");
        }
        void enterApp();
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  async function handleResendConfirmation() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Please enter your email address first.");
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: cleanEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });
      if (error) throw error;
      toast.success(`Confirmation email sent to ${cleanEmail}. Check your inbox and spam folder.`);
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setResending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.trim();
    if (!cleanEmail || !cleanOtp) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanOtp,
        type: "signup",
      });
      if (error) throw error;
      if (data.session) {
        toast.success("Account verified! Welcome to Study Spark.");
        sessionStorage.setItem("spark-welcome", "1");
        await enterApp();
      } else {
        toast.success("Email verified! Signing you in…");
        const signInRes = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInRes.error) {
          setSent(false);
          setMode("signin");
        } else {
          await enterApp();
        }
      }
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Enter your email address above first, then tap 'Forgot password?'.");
      emailInputRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) throw error;
      toast.success(`Password reset link sent to ${cleanEmail}.`);
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanEmail || !password) return;

    setBusy(true);
    setNeedsConfirmation(false);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { display_name: cleanName || cleanEmail.split("@")[0] },
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });

        // If user already exists (either explicit error or empty identities array from Supabase Enumeration Protection)
        const alreadyRegistered =
          (error && /already registered|already exists/i.test(error.message)) ||
          (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0);

        if (alreadyRegistered) {
          const signInAttempt = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!signInAttempt.error && signInAttempt.data.session) {
            toast.success("Welcome back! Signed in to your existing account.");
            sessionStorage.setItem("spark-welcome", "1");
            await enterApp();
            return;
          }
          setMode("signin");
          toast.info("An account with this email already exists. Please enter your password to sign in.");
          return;
        }

        if (error) throw error;

        if (!data.session) {
          // Try immediate sign-in in case auto-confirm succeeded server-side
          const immediateSignIn = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!immediateSignIn.error && immediateSignIn.data.session) {
            sessionStorage.setItem("spark-welcome", "1");
            await enterApp();
            return;
          }
          setSent(true);
          return;
        }
        sessionStorage.setItem("spark-welcome", "1");
        await enterApp();
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          if (/email not confirmed/i.test(error.message)) {
            setNeedsConfirmation(true);
          }
          throw error;
        }
        if (data.session) {
          sessionStorage.setItem("spark-welcome", "1");
          await enterApp();
        }
      }
    } catch (err) {
      toast.error(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    if (googleBusy) return;
    if (!isLovableOAuthBrokerAvailable()) {
      toast.info(
        "Google Sign-In is available on the live domain (sparkx-study.lovable.app). In this preview, please sign in or create an account with your Email & Password below.",
      );
      emailInputRef.current?.focus();
      return;
    }
    setGoogleBusy(true);
    try {
      const redirectUri = `${window.location.origin}/auth`;
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: redirectUri,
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
      await enterApp();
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
        <div className="rounded-3xl bg-card p-5 space-y-4">
          <div>
            <h2 className="font-display text-xl">Check your email</h2>
            <p className="mt-1.5 text-[13px] font-semibold text-ink/60">
              We sent a confirmation link to <strong className="text-ink">{email.trim()}</strong>.
              Click the link in your email (or enter the verification code below if included), then sign in.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-2.5">
            <input
              type="text"
              inputMode="numeric"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="6-digit verification code (optional)"
              className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
            />
            {otpCode.trim().length >= 6 && (
              <Button
                type="submit"
                disabled={busy}
                className="w-full rounded-2xl bg-brand py-3 text-sm font-extrabold text-brand-foreground"
              >
                {busy ? "Verifying…" : "Verify code & Sign in"}
              </Button>
            )}
          </form>

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              onClick={async () => {
                setBusy(true);
                try {
                  const { data, error } = await supabase.auth.signInWithPassword({
                    email: email.trim().toLowerCase(),
                    password,
                  });
                  if (error) {
                    setSent(false);
                    setMode("signin");
                    toast.info("Once you click the email confirmation link, sign in with your password.");
                  } else if (data.session) {
                    sessionStorage.setItem("spark-welcome", "1");
                    await enterApp();
                  }
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
              className="w-full rounded-2xl bg-brand py-3 text-sm font-extrabold text-brand-foreground"
            >
              {busy ? "Checking…" : "I've confirmed my email → Sign in"}
            </Button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                onClick={handleResendConfirmation}
                disabled={resending}
                className="text-xs font-bold text-brand hover:bg-brand/10"
              >
                {resending ? "Sending…" : "Resend confirmation email"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setSent(false);
                  setMode("signin");
                }}
                className="text-xs font-bold text-ink/60"
              >
                Back to Sign in
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <CardContainer containerClassName="py-0" className="w-full">
          <CardBody className="h-auto w-full rounded-3xl bg-card p-5">
            <CardItem translateZ={30} className="w-full">
              {/* Clear Sign In / Create Account Mode Switcher */}
              <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-cream p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setNeedsConfirmation(false);
                  }}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    mode === "signin"
                      ? "bg-brand text-brand-foreground shadow-xs"
                      : "text-ink/60 hover:text-ink"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setNeedsConfirmation(false);
                  }}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    mode === "signup"
                      ? "bg-brand text-brand-foreground shadow-xs"
                      : "text-ink/60 hover:text-ink"
                  }`}
                >
                  Create account
                </button>
              </div>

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
                    autoComplete="name"
                    className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                  />
                )}
                <input
                  ref={emailInputRef}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  autoComplete="email"
                  className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className="w-full rounded-2xl bg-cream px-4 py-3 text-sm font-semibold outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-brand"
                />

                {needsConfirmation && (
                  <div className="rounded-2xl bg-brand/10 p-3 text-xs font-semibold text-ink space-y-2">
                    <p>Your email address hasn&apos;t been confirmed yet. Check your inbox or resend the link:</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleResendConfirmation}
                      disabled={resending}
                      className="w-full rounded-xl text-xs font-extrabold"
                    >
                      {resending ? "Sending…" : "Resend confirmation email"}
                    </Button>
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

              <div className="mt-4 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup");
                    setNeedsConfirmation(false);
                  }}
                  className="text-[12px] font-bold text-ink/50 px-2"
                >
                  {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
                </Button>

                {mode === "signin" && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleForgotPassword}
                    disabled={busy}
                    className="text-[12px] font-bold text-ink/50 px-2"
                  >
                    Forgot password?
                  </Button>
                )}
              </div>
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
