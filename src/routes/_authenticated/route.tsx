import { useEffect, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { SplashMessage, firstNameOf } from "@/components/SplashMessage";
import { StudioProvider } from "@/lib/studio";

let profileEnsuredFor: string | null = null;

export const Route = createFileRoute("/_authenticated")({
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
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("spark-welcome") !== "1") return;
    sessionStorage.removeItem("spark-welcome");
    setWelcome(true);
    const t = setTimeout(() => setWelcome(false), 2200);
    return () => clearTimeout(t);
  }, []);
  const name = firstNameOf(user);
  return (
    <StudioProvider>
      <Outlet />
      {welcome && <SplashMessage text={`Welcome to Study Spark${name ? `, ${name}` : ""}`} />}
    </StudioProvider>
  );
}
