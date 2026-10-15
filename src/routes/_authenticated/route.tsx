import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

let profileEnsuredFor: string | null = null;

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    // Make sure every signed-in user (email or Google) has a profile row.
    if (profileEnsuredFor !== data.user.id) {
      const { error: pErr } = await supabase.rpc("ensure_profile");
      if (!pErr) profileEnsuredFor = data.user.id;
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
