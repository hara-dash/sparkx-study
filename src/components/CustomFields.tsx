import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function CustomFields() {
  const { user } = useUser();
  const qc = useQueryClient();
  const defs = useQuery({
    queryKey: ["profile-fields"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("profile_fields").select("key, label, kind, options, sort_order").eq("visible", true).order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const vals = useQuery({
    queryKey: ["my-field-values", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profile_field_values").select("field_key, value").eq("user_id", user!.id);
      if (error) throw error;
      return Object.fromEntries(data.map((r) => [r.field_key, r.value])) as Record<string, string>;
    },
  });
  const [draft, setDraft] = useState<Record<string, string>>({});
  useEffect(() => { if (vals.data) setDraft(vals.data); }, [vals.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const allowed = new Set((defs.data ?? []).map((d) => d.key));
      const entries = Object.entries(draft).filter(([k]) => allowed.has(k));
      const rows = entries.filter(([, v]) => v.trim()).map(([field_key, v]) => ({ user_id: user.id, field_key, value: v.trim().slice(0, 200) }));
      const cleared = entries.filter(([, v]) => !v.trim()).map(([k]) => k);
      if (rows.length) {
        const { error } = await supabase.from("profile_field_values").upsert(rows, { onConflict: "user_id,field_key" });
        if (error) throw error;
      }
      if (cleared.length) {
        const { error } = await supabase.from("profile_field_values").delete().eq("user_id", user.id).in("field_key", cleared);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Saved"); void qc.invalidateQueries({ queryKey: ["my-field-values", user?.id] }); },
    onError: () => toast.error("Could not save"),
  });

  if (!defs.data?.length) return null;
  const field = "mt-1 w-full rounded-lg border border-border bg-background p-2 text-sm";
  return (
    <section className="space-y-3 rounded-3xl bg-card p-4 md:p-5">
      <h2 className="font-display text-base">More about you</h2>
      {defs.data.map((d) => (
        <label key={d.key} className="block text-xs font-bold">
          {d.label}
          {d.kind === "select" ? (
            <select className={field} value={draft[d.key] ?? ""} onChange={(e) => setDraft((x) => ({ ...x, [d.key]: e.target.value }))}>
              <option value="">—</option>
              {d.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input className={field} type={d.kind === "number" ? "number" : d.kind === "date" ? "date" : "text"} maxLength={200}
              value={draft[d.key] ?? ""} onChange={(e) => setDraft((x) => ({ ...x, [d.key]: e.target.value }))} />
          )}
        </label>
      ))}
      <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>Save</Button>
    </section>
  );
}
