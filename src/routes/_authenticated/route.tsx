import { useEffect, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SplashMessage, firstNameOf } from "@/components/SplashMessage";
import { claimReferralCode, clearPendingReferral, readPendingReferral } from "@/lib/referrals";

export const Route = createFileRoute("/_authenticated")({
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

  // Non-blocking background profile initialization & ban check (never hangs initial page load)
  useEffect(() => {
    if (!user?.id || !navigator.onLine) return;
    const cacheKey = `spark_ensured_${user.id}`;
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(cacheKey)) {
      return;
    }

    Promise.all([
      supabase.rpc("ensure_profile"),
      supabase.from("profiles").select("banned, focus_layout").eq("id", user.id).maybeSingle(),
    ])
      .then(([, { data: prof }]) => {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem(cacheKey, "1");
        }
        if (prof?.banned) {
          void supabase.auth.signOut().then(() => {
            sessionStorage.setItem("spark-banned", "1");
            window.location.href = "/auth";
          });
        }
        if (user.email && (!prof?.focus_layout || typeof prof.focus_layout !== "object" || (prof.focus_layout as any).account_email !== user.email)) {
          const currentLayout = (prof?.focus_layout && typeof prof.focus_layout === "object") ? prof.focus_layout : {};
          void supabase.from("profiles").update({
            focus_layout: { ...currentLayout, account_email: user.email }
          }).eq("id", user.id);
        }
      })
      .catch(() => {});
  }, [user?.id]);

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
