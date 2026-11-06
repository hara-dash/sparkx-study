import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

/** True for the owner (admin) and moderators. The server re-checks every staff action. */
export function useIsStaff() {
  const { user } = useUser();
  return (
    useQuery({
      queryKey: ["is-staff", user?.id],
      enabled: !!user,
      staleTime: 5 * 60_000,
      queryFn: async () => {
        const { data } = await supabase.rpc("is_staff");
        return !!data;
      },
    }).data ?? false
  );
}
