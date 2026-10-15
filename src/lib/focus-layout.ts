import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const focusSections = ["plan", "room", "social", "insights", "countdown", "support"] as const;
export type FocusSection = (typeof focusSections)[number];
export type FocusLayout = { order: FocusSection[]; hidden: FocusSection[] };
export const sectionNames: Record<FocusSection, string> = {
  plan: "Today's plan", room: "Focus room", social: "Circles & Community",
  insights: "Study insights", countdown: "Exam countdown", support: "Support & motivation",
};
export function normalizeFocusLayout(value: unknown): FocusLayout {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const valid = (v: unknown): v is FocusSection => typeof v === "string" && focusSections.some((s) => s === v);
  const order = Array.isArray(raw["order"]) ? raw["order"].filter(valid) : [];
  return {
    order: [...new Set([...order, ...focusSections])],
    hidden: Array.isArray(raw["hidden"]) ? [...new Set(raw["hidden"].filter(valid))] : [],
  };
}
export function moveFocusSection(layout: FocusLayout, section: FocusSection, direction: -1 | 1): FocusLayout {
  const order = [...layout.order];
  const index = order.indexOf(section);
  const other = index + direction;
  const neighbor = order[other];
  if (index < 0 || !neighbor) return layout;
  order[index] = neighbor;
  order[other] = section;
  return { ...layout, order };
}
export function useFocusLayout(userId?: string) {
  const qc = useQueryClient();
  const key = ["focus-layout", userId];
  const query = useQuery({
    queryKey: key, enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("focus_layout").eq("id", userId ?? "").single();
      if (error) throw error;
      return normalizeFocusLayout(data.focus_layout);
    },
  });
  const save = useMutation({
    mutationFn: async (layout: FocusLayout) => {
      if (!userId) throw new Error("Sign in to save your layout");
      const { error } = await supabase.from("profiles").update({ focus_layout: layout }).eq("id", userId);
      if (error) throw error;
      return layout;
    },
    onSuccess: (layout) => { qc.setQueryData(key, layout); toast.success("Focus layout saved"); },
    onError: () => toast.error("Could not save your layout. Please try again."),
  });
  return { layout: query.data ?? normalizeFocusLayout(null), save, isLoading: query.isLoading };
}