import { useEffect, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SplashMessage, firstNameOf } from "@/components/SplashMessage";
import { claimReferralCode, clearPendingReferral, readPendingReferral } from "@/lib/referrals";

let profileEnsuredFor: string | null = null;

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) throw redirect({ to: "/auth" });
    if (profileEnsuredFor !== user.id && navigator.onLine) {
      const { error: pErr } = await supabase.rpc("ensure_profile");
      if (!pErr) profileEnsuredFor = user.id;
      const { data: prof } = await supabase.from("profiles").select("banned").eq("id", user.id).maybeSingle();
      if (prof?.banned) {
        await supabase.auth.signOut();
        sessionStorage.setItem("spark-banned", "1");
        throw redirect({ to: "/auth" });
      }
    }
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
  const name = firstNameOf(user);
  return (
    <>
      <Outlet />
      {welcome && (
        <SplashMessage
          text={`Welcome to Study Spark${name ? `, ${name}` : ""}`}
          onDismiss={() => setWelcome(false)}
        />
      )}
    </>
  );
}
