import { useQuery } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/** IDs of app owners (admins), readable by every signed-in user. */
export function useOwnerIds() {
  return useQuery({
    queryKey: ["owner-ids"],
    staleTime: 600_000,
    queryFn: async () => {
      const { data } = await supabase.rpc("owner_ids");
      return new Set<string>((data as unknown as string[]) ?? []);
    },
  });
}

export function OwnerBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
      <Crown className="size-3" /> Owner
    </span>
  );
}
