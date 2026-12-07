import { useEffect, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SplashMessage, firstNameOf } from "@/components/SplashMessage";
import { claimReferralCode, clearPendingReferral, readPendingReferral } from "@/lib/referrals";

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async () => {
    // Instant fast check: returns instantly from localStorage in Supabase JS client
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: AuthedLayout,
  pendingComponent: () => <SplashMessage text="Loading your spark…" />,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [welcome, setWelcome] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("spark-welcome") === "1";
  });

  useEffect(() => {
    if (!welcome) return;
    sessionStorage.removeItem("spark-welcome");
    const t = setTimeout(() => setWelcome(false), 2200);
    return () => clearTimeout(t);
  }, [welcome]);

  // Non-blocking background profile initialization, email sync & ban check
  useEffect(() => {
    if (!user?.id || !navigator.onLine) return;

    void (async () => {
      try {
        const [, { data: prof }] = await Promise.all([
          supabase.rpc("ensure_profile"),
          supabase.from("profiles").select("banned, focus_layout").eq("id", user.id).maybeSingle(),
        ]);

        if (prof?.banned) {
          await supabase.auth.signOut();
          if (typeof sessionStorage !== "undefined") {
            sessionStorage.setItem("spark-banned", "1");
          }
          window.location.href = "/auth";
          return;
        }

        // Always record & synchronize user's account email if missing or out of sync
        if (user.email) {
          const fl = (prof?.focus_layout && typeof prof.focus_layout === "object") ? { ...(prof.focus_layout as any) } : {};
          if (fl.account_email !== user.email) {
            fl.account_email = user.email;
            await supabase.from("profiles").update({ focus_layout: fl }).eq("id", user.id);
          }

          // Also trigger server-side email sync API for admin registry
          const session = (await supabase.auth.getSession()).data.session;
          if (session?.access_token) {
            void fetch("/api/admin-users", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({
                action: "record_student_email",
                userId: user.id,
                email: user.email,
              }),
            }).catch(() => {});
          }
        }
      } catch (err) {
        console.warn("[Profile & Email Sync] Background sync warning:", err);
      }
    })();
  }, [user?.id, user?.email]);

  useEffect(() => {
    const pendingRef = readPendingReferral();
    if (!pendingRef || !user?.id) return;
    void claimReferralCode(pendingRef).then((res) => {
      clearPendingReferral();
      if (res.success && res.message) {
        toast.success(res.message);
        void qc.invalidateQueries({ queryKey: ["my-referrals", user.id] });
        void qc.invalidateQueries({ queryKey: ["spark-orbs", user.id] });
      }
    });
  }, [user?.id, qc]);

  const { data: profile } = useQuery({
    queryKey: ["my-profile-welcome", user?.id],
    enabled: Boolean(user?.id) && welcome,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("display_name").eq("id", user!.id).maybeSingle();
      return data;
    },
  });

  const name = firstNameOf(user, profile?.display_name);
  const welcomeText = name ? `Welcome to Study Spark, ${name}` : "Welcome to Study Spark";

  return (
    <>
      <Outlet />
      {welcome && (
        <SplashMessage
          text={welcomeText}
          onDismiss={() => setWelcome(false)}
        />
      )}
    </>
  );
}
