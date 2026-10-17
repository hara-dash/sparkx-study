import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { CircleMembership } from "@/components/CircleMembership";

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
        content: "Track your study hours, join your circle, and access student support from inside the app.",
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
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sent, setSent] = useState(false);

  // If a session already exists (or appears after returning from Google), go straight in.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) enterApp();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) enterApp();
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  // Inject Monetag tag on the auth page too
  useEffect(() => {
    if (typeof document === 'undefined') return;
    try {
      const s = document.createElement('script');
      s.innerHTML = `(function(s){s.dataset.zone='12051736',s.src='https://al5sm.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))}`;
      (document.body || document.documentElement).appendChild(s);
    } catch (e) {
      // ignore in SSR/CSP
      // eslint-disable-next-line no-console
      console.warn('Could not inject monetag script:', e);
    }
  }, []);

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
      alert(friendlyGoogleError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-6 py-12">
      <Brand />
      <h1 className="font-display text-3xl">Better together.</h1>
      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* simplified form for brevity */}
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />
          <Button type="submit" disabled={busy}>{mode === 'signup' ? 'Create account' : 'Sign in'}</Button>
        </form>
      ) : (
        <p>Check your email to confirm sign-up.</p>
      )}
    </main>
  );
}
