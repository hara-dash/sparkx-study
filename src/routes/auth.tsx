import { useEffect, useState, useCallback, useRef } from "react";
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
import { useConfigKey } from "@/lib/app-config";
import { captureReferralFromUrl } from "@/lib/referrals";
import { firstNameOf } from "@/components/SplashMessage";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: any) => void;
          prompt: (momentListener?: (notification: any) => void) => void;
          renderButton: (parent: HTMLElement, options: any) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = "23262588702-7lh3n9bh2k6oiam316uf24m7beujd6uo.apps.googleusercontent.com";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    links: [{ rel: "canonical", href: "https://sparkx-study.pages.dev/auth" }],
    meta: [
      { title: "Sign in — Study SparkX Study Timer" },
      {
        name: "description",
        content:
          "Sign in to Study SparkX to track pomodoro study sessions, join study circles and post to the community.",
      },
      { property: "og:title", content: "Sign in — Study SparkX Study Timer" },
      {
        property: "og:description",
        content: "Track your study hours, join circles and share progress with friends on Study SparkX.",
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

async function generateNonce(): Promise<[string, string]> {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  const rawNonce = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return [rawNonce, hashedNonce];
}

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const firstName = firstNameOf(user);

  function enterApp() {
    const token = sessionStorage.getItem("spark-invite-return");
    if (token && /^[0-9a-f-]{36}$/i.test(token)) {
      sessionStorage.removeItem("spark-invite-return");
      void navigate({ to: "/invite/$token", params: { token }, replace: true });
    } else void navigate({ to: "/focus", replace: true });
  }

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem("sparkx_last_login_email") || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [gisLoaded, setGisLoaded] = useState(false);
  const gisBtnRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef<string | null>(null);

  const remoteAuthMode = useConfigKey<string>("google_auth_mode", "onetap");
  const configuredClientId = useConfigKey<string>("google_client_id", GOOGLE_CLIENT_ID);
  const activeClientId = configuredClientId?.trim() || GOOGLE_CLIENT_ID;

  // One-Tap GIS is the primary auth flow unless explicitly switched to classic in Supabase app_config
  // We do NOT let stale localStorage trap the user in classic mode
  const [authMode, setAuthMode] = useState<string>("onetap");

  useEffect(() => {
    let mode = remoteAuthMode || "onetap";
    if (typeof window !== "undefined") {
      const local = localStorage.getItem("spark_google_auth_mode");
      if (local === "classic" || local === "onetap") {
        mode = local;
      }
    }
    if (remoteAuthMode === "classic" || remoteAuthMode === "onetap") {
      mode = remoteAuthMode;
    }
    setAuthMode(mode);
  }, [remoteAuthMode]);

  const isOneTap = authMode !== "classic";

  const handleGoogle = useCallback(async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const redirectUri = `${window.location.origin}/auth`;
      const isInIframe = typeof window !== "undefined" && window.self !== window.top;

      // 1. If running inside Lovable editor preview iframe, try Lovable OAuth broker first
      if (isInIframe && typeof lovable?.auth?.signInWithOAuth === "function") {
        try {
          const result = await lovable.auth.signInWithOAuth("google", {
            redirect_uri: redirectUri,
            extraParams: { prompt: "select_account" },
          });
          if (result.redirected) return;
          if (result.error) {
            console.warn("[Auth] Lovable OAuth warning, falling back to direct Supabase OAuth:", result.error);
          } else {
            const { data } = await supabase.auth.getSession();
            if (data?.session) {
              toast.success("Signed in with Google");
              enterApp();
              return;
            }
          }
        } catch (iframeErr) {
          console.warn("[Auth] Lovable OAuth exception, falling back to direct Supabase OAuth:", iframeErr);
        }
      }

      // 2. Universal direct Supabase OAuth — works reliably on all deployed domains (.pages.dev, custom domains, etc.)
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
          queryParams: {
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });

      if (error) {
        toast.error(friendlyGoogleError(error));
        return;
      }

      // If Supabase provides the direct authorization URL, redirect immediately
      if (data?.url) {
        window.location.assign(data.url);
        return;
      }
    } catch (err) {
      toast.error(friendlyGoogleError(err));
    } finally {
      setGoogleBusy(false);
    }
  }, [googleBusy]);

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      if (!response?.credential) return;
      setGoogleBusy(true);
      const activeNonce = nonceRef.current;
      try {
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: response.credential,
          ...(activeNonce ? { nonce: activeNonce } : {}),
        });
        if (error) throw error;
        if (data.session) {
          sessionStorage.setItem("spark-welcome", "1");
          if (data.session.user?.email) {
            try {
              window.localStorage.setItem("sparkx_last_login_email", data.session.user.email);
            } catch {}
          }
          toast.success("Welcome to Study SparkX!");
          enterApp();
        }
      } catch (err: any) {
        console.warn("[Google Auth] One-tap ID token sign-in failed, seamlessly falling back to standard OAuth:", err);
        // Seamless fallback to standard OAuth redirect so the user doesn't face failure or need another click
        await handleGoogle();
      } finally {
        setGoogleBusy(false);
      }
    },
    [handleGoogle]
  );

  useEffect(() => {
    if (typeof window === "undefined" || !isOneTap) return;

    async function setupGis() {
      if (!window.google?.accounts?.id) return;
      try {
        let hashedNonce: string | undefined;
        try {
          const [raw, hashed] = await generateNonce();
          nonceRef.current = raw;
          hashedNonce = hashed;
        } catch (cryptoErr) {
          console.warn("[OneTap] Could not generate nonce with Web Crypto:", cryptoErr);
        }

        window.google.accounts.id.initialize({
          client_id: activeClientId,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
          ...(hashedNonce ? { nonce: hashedNonce } : {}),
        });

        setGisLoaded(true);

        // 1. Automatically trigger Google One-Tap floating prompt (if One-Tap mode enabled)
        window.google.accounts.id.prompt((notification: any) => {
          if (notification?.isNotDisplayed?.()) {
            console.log("[OneTap] not displayed:", notification.getNotDisplayedReason?.());
          }
        });

        // 2. Render Google official button with transparent container and English locale for stealth layer
        if (gisBtnRef.current) {
          gisBtnRef.current.innerHTML = "";
          window.google.accounts.id.renderButton(gisBtnRef.current, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            logo_alignment: "left",
            width: 380,
            locale: "en",
          });
        }
      } catch (err) {
        console.warn("[OneTap] Setup warning:", err);
      }
    }

    const existing = document.getElementById("google-gsi-client");
    if (!existing) {
      const script = document.createElement("script");
      script.id = "google-gsi-client";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        void setupGis();
      };
      document.head.appendChild(script);
    } else if (window.google?.accounts?.id) {
      void setupGis();
    }
  }, [handleCredentialResponse, isOneTap, activeClientId]);

  // Secondary render hook to guarantee stealth button attaches as soon as gisLoaded is true
  useEffect(() => {
    if (!isOneTap || !gisLoaded || !gisBtnRef.current || !window.google?.accounts?.id) return;
    try {
      gisBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(gisBtnRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "left",
        width: 380,
        locale: "en",
      });
    } catch (e) {
      console.warn("[OneTap] renderButton error:", e);
    }
  }, [isOneTap, gisLoaded]);

  useEffect(() => {
    captureReferralFromUrl();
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
        if (session.user?.email) {
          try {
            window.localStorage.setItem("sparkx_last_login_email", session.user.email);
          } catch {}
        }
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
        const cleanName = name.trim();
        const firstToken = cleanName ? cleanName.split(/\s+/)[0] || "" : "";
        const metaData: Record<string, string> = {
          display_name: cleanName || email.split("@")[0] || "",
        };
        if (cleanName) {
          metaData["name"] = cleanName;
          metaData["full_name"] = cleanName;
          if (firstToken) {
            metaData["first_name"] = firstToken;
            metaData["given_name"] = firstToken;
          }
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: metaData,
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          return;
        }
        if (data.session.user?.id && email) {
          void supabase.from("profiles").update({
            focus_layout: { account_email: email }
          }).eq("id", data.session.user.id);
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

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }
    setForgotBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) throw error;
      toast.success("Password reset link sent to your email!");
      setShowForgot(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send reset link");
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleGoogleClick() {
    if (googleBusy) return;
    if (isOneTap && window.google?.accounts?.id) {
      setGoogleBusy(true);
      try {
        window.google.accounts.id.prompt((notification: any) => {
          if (
            notification?.isNotDisplayed?.() ||
            notification?.isSkippedMoment?.() ||
            notification?.isDismissedMoment?.()
          ) {
            void handleGoogle();
          } else {
            setGoogleBusy(false);
          }
        });
        setTimeout(() => setGoogleBusy(false), 2500);
      } catch {
        void handleGoogle();
      }
    } else {
      await handleGoogle();
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col justify-center bg-cream px-4 py-8 text-ink dark:bg-[#07090E] dark:text-white transition-colors sm:px-6">
      <header className="mb-6">
        <Brand />
        <p className="mt-5 text-xs font-extrabold uppercase tracking-wider text-primary">
          <EncryptedText
            text={firstName ? `Welcome, ${firstName}!` : "The next chapter starts now"}
            revealDelayMs={40}
            encryptedClassName="text-primary/40"
            revealedClassName="text-primary"
          />
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold leading-tight text-ink dark:text-white">
          Show up today.
          <br />
          Shine tomorrow.
        </h1>
      </header>

      {/* Top Motivation Quote Banner as shown in preview */}
      <Motivation />
      <div className="h-4" />

      {/* Sleek Dark Auth Card with 3D Tilt & Magnetic Physics */}
      {sent ? (
        <div className="rounded-[28px] border border-white/10 bg-[#12141C] p-6 text-white text-center shadow-2xl shadow-black/40">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-[#FF5A36]/15 text-[#FF5A36] text-xl">
            ✉️
          </div>
          <h2 className="font-display text-xl font-bold">Check your email</h2>
          <p className="mt-2 text-[13px] font-semibold text-white/70">
            Check <span className="font-bold text-white">{email}</span> for a confirmation link, then sign in.
          </p>
          <div className="mt-3 rounded-xl bg-white/[0.04] p-3 text-xs text-white/60 text-left border border-white/5 space-y-1">
            <p className="font-semibold text-white/80 flex items-center gap-1.5">
              <span>💡</span> Official Auth Link
            </p>
            <p className="leading-relaxed">
              Your activation link is dispatched by Study Spark's secure auth system (<span className="text-[#FF5A36] font-mono">supabase.co</span>). Tap the confirmation button inside to activate your profile!
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => setSent(false)}
            className="mt-4 text-xs font-bold text-[#FF5A36] hover:underline cursor-pointer"
          >
            Back to Sign in
          </Button>
        </div>
      ) : showForgot ? (
        <CardContainer containerClassName="py-0" className="w-full">
          <CardBody className="h-auto w-full rounded-[28px] border border-white/10 bg-[#12141C] p-6 text-white shadow-2xl shadow-black/40 sm:p-7">
            <CardItem translateZ={18} className="w-full">
              <h2 className="font-display text-2xl font-black text-white">Reset password</h2>
              <p className="mt-1 text-xs font-semibold text-white/50">
                Enter your account email to receive a recovery link.
              </p>

              <form onSubmit={handleForgot} className="mt-5 space-y-3.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-2xl bg-[#1A1C24] px-4 py-3.5 text-sm font-medium text-white placeholder:text-neutral-500 border border-white/[0.08] outline-none transition-all focus:border-[#FF5A36]/70 focus:ring-2 focus:ring-[#FF5A36]/25"
                />
                <MagneticButton strength={0.18} maxDistance={16}>
                  <Button
                    type="submit"
                    disabled={forgotBusy}
                    className="w-full rounded-2xl bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white py-3.5 font-display font-extrabold text-base shadow-lg shadow-[#FF5A36]/25 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                  >
                    {forgotBusy ? "Sending link…" : "Send Reset Link"}
                  </Button>
                </MagneticButton>
              </form>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="text-xs font-bold text-neutral-400 hover:text-white transition cursor-pointer"
                >
                  ← Back to Sign in
                </button>
              </div>
            </CardItem>
          </CardBody>
        </CardContainer>
      ) : (
        <CardContainer containerClassName="py-0" className="w-full">
          <CardBody className="h-auto w-full rounded-[28px] border border-white/10 bg-[#12141C] p-6 text-white shadow-2xl shadow-black/40 sm:p-7">
            <CardItem translateZ={18} className="w-full">
              {/* Segmented Pill Toggle at top */}
              <div className="grid grid-cols-2 p-1 bg-black/40 rounded-full border border-white/[0.08] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setShowForgot(false);
                  }}
                  className={`py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all duration-200 cursor-pointer ${
                    mode === "signin"
                      ? "bg-[#FF5A36] text-white shadow-md shadow-[#FF5A36]/30"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setShowForgot(false);
                  }}
                  className={`py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all duration-200 cursor-pointer ${
                    mode === "signup"
                      ? "bg-[#FF5A36] text-white shadow-md shadow-[#FF5A36]/30"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Create account
                </button>
              </div>

              {/* Heading & Subtitle */}
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
                {mode === "signin" ? "Welcome back" : "Create account"}
              </h2>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-white/50">
                {mode === "signin" ? "Your streak is waiting." : "Track hours, join circles, share wins."}
              </p>

              {/* Primary: Google One-Tap / OAuth Sign In */}
              <div className="mt-6 flex flex-col items-center justify-center w-full">
                {isOneTap ? (
                  <div className="w-full flex flex-col items-center justify-center">
                    <div
                      className="relative w-full h-[52px] rounded-2xl overflow-hidden cursor-pointer group shadow-lg shadow-black/40 transition-all active:scale-[0.985]"
                      onClick={() => {
                        // If GIS button didn't capture click, trigger Google sign-in
                        void handleGoogleClick();
                      }}
                    >
                      {/* Premium Dark Glassmorphic Visual Layer */}
                      <div className="absolute inset-0 bg-[#0F121C] group-hover:bg-[#151926] border border-white/10 group-hover:border-white/20 rounded-2xl flex items-center justify-center gap-3 px-4 transition-all duration-200 pointer-events-none">
                        {googleBusy ? (
                          <div className="size-4.5 rounded-full border-2 border-white/20 border-t-white animate-spin shrink-0" />
                        ) : (
                          <svg className="size-5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                        )}
                        <span className="font-display font-extrabold text-sm sm:text-base text-white tracking-wide">
                          {googleBusy ? "Connecting with Google…" : "Continue with Google"}
                        </span>
                      </div>

                      {/* Official Google GIS Click Layer (Overlayed at opacity: 0.0001 for seamless native token popup) */}
                      <div
                        ref={gisBtnRef}
                        id="google-gis-btn-slot"
                        className="absolute inset-0 w-full h-full opacity-[0.0001] z-10 cursor-pointer flex items-center justify-center overflow-hidden"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex flex-col items-center justify-center">
                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={googleBusy}
                      className="w-full h-[52px] rounded-2xl bg-[#0F121C] hover:bg-[#151926] text-white border border-white/10 hover:border-white/20 px-4 font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-3 transition-all duration-200 active:scale-[0.985] disabled:opacity-60 cursor-pointer shadow-lg shadow-black/40"
                    >
                      <svg className="size-5 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>{googleBusy ? "Opening Google…" : "Continue with Google"}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Clean Divider */}
              <div className="relative my-5 flex items-center justify-center">
                <div className="w-full border-t border-white/10" />
                <span className="absolute bg-[#12141C] px-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  or with email
                </span>
              </div>

              {/* Input Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "signup" && (
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-2xl bg-[#1A1C24] px-4 py-3.5 text-sm font-medium text-white placeholder:text-neutral-500 border border-white/[0.08] outline-none transition-all focus:border-[#FF5A36]/70 focus:ring-2 focus:ring-[#FF5A36]/25"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-2xl bg-[#1A1C24] px-4 py-3.5 text-sm font-medium text-white placeholder:text-neutral-500 border border-white/[0.08] outline-none transition-all focus:border-[#FF5A36]/70 focus:ring-2 focus:ring-[#FF5A36]/25"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  className="w-full rounded-2xl bg-[#1A1C24] px-4 py-3.5 text-sm font-medium text-white placeholder:text-neutral-500 border border-white/[0.08] outline-none transition-all focus:border-[#FF5A36]/70 focus:ring-2 focus:ring-[#FF5A36]/25"
                />

                {/* Submit Action Button */}
                <Button
                  type="submit"
                  disabled={busy}
                  className="mt-2 w-full rounded-2xl bg-gradient-to-r from-[#FF5A36] to-[#FF451A] hover:from-[#FF6B4A] hover:to-[#FF5A36] text-white py-3.5 font-display font-extrabold text-base shadow-lg shadow-[#FF5A36]/25 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? "One sec…" : mode === "signup" ? "Create account" : "Sign in with email"}
                </Button>
              </form>

              {/* Bottom Split Links */}
              <div className="mt-5 flex items-center justify-between text-xs font-bold text-neutral-400">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup");
                    setShowForgot(false);
                  }}
                  className="transition hover:text-white cursor-pointer"
                >
                  {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-neutral-400 hover:text-[#FF5A36] transition cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            </CardItem>
          </CardBody>
        </CardContainer>
      )}

      {/* Back home link */}
      <Link to="/" className="mt-6 text-center text-xs font-bold text-ink/40 dark:text-white/40 hover:text-ink dark:hover:text-white transition">
        Back home
      </Link>
    </div>
  );
}
