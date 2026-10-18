import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { EncryptedText } from "@/components/ui/encrypted-text";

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
  pendingComponent: () => (
    <div className="grid min-h-dvh place-items-center bg-cream text-ink">
      <EncryptedText
        text="Loading your spark…"
        className="font-display text-xl font-extrabold"
        revealDelayMs={45}
        encryptedClassName="text-ink/30"
        revealedClassName="text-ink"
      />
    </div>
  ),
});
