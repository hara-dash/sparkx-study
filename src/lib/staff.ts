import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser, useIsAdmin } from "@/lib/auth";

/** True for the owner (admin) and designated moderators. */
export function useIsStaff() {
  const { user } = useUser();
  const isAdmin = useIsAdmin();

  return (
    useQuery({
      queryKey: ["is-staff", user?.id],
      enabled: !!user,
      staleTime: 60_000,
      queryFn: async () => {
        if (!user) return false;
        if (isAdmin) return true;

        // 1. Check RPC
        try {
          const { data } = await supabase.rpc("is_staff");
          if (data) return true;
        } catch {}

        // 2. Check app_config moderator_ids
        try {
          const { data: cfg } = await supabase
            .from("app_config")
            .select("value")
            .eq("key", "moderator_ids")
            .maybeSingle();

          if (cfg?.value && Array.isArray(cfg.value) && cfg.value.includes(user.id)) {
            return true;
          }
        } catch {}

        // 3. Check profiles role
        try {
          const { data: prof } = await supabase
            .from("profiles")
            .select("focus_layout")
            .eq("id", user.id)
            .maybeSingle();

          if ((prof?.focus_layout as any)?.is_moderator) {
            return true;
          }
        } catch {}

        return false;
      },
    }).data ?? false
  );
}
