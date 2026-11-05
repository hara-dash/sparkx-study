import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useConfirmAction } from "@/lib/confirm-action";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";
const csv = (s: string) => `"${s.replace(/"/g, '""')}"`;

export function FieldsAdmin() {
  const qc = useQueryClient();
  const confirm = useConfirmAction();
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"text" | "number" | "date" | "select">("text");
  const [options, setOptions] = useState("");
  const defs = useQuery({
    queryKey: ["profile-fields-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profile_fields").select("key, label, kind, options, sort_order, visible").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["profile-fields-admin"] }); void qc.invalidateQueries({ queryKey: ["profile-fields"] }); };
  const add = useMutation({
    mutationFn: async () => {
      const key = label.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
      if (key.length < 2) throw new Error("Give the field a name");
      const opts = kind === "select" ? options.split(",").map((o) => o.trim()).filter(Boolean).slice(0, 20) : [];
      if (kind === "select" && opts.length < 2) throw new Error("Add at least two options");
      const { error } = await supabase.from("profile_fields").insert({ key, label: label.trim().slice(0, 60), kind, options: opts, sort_order: (defs.data?.length ?? 0) + 1 });
      if (error) throw error;
    },
    onSuccess: () => { setLabel(""); setOptions(""); toast.success("Field added"); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add"),
  });
  const toggle = useMutation({
    mutationFn: async ({ key, visible }: { key: string; visible: boolean }) => {
      const { error } = await supabase.from("profile_fields").update({ visible }).eq("key", key);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not update"),
  });
  const del = useMutation({
    mutationFn: async (key: string) => { const { error } = await supabase.from("profile_fields").delete().eq("key", key); if (error) throw error; },
    onSuccess: () => { toast.success("Field deleted"); refresh(); },
    onError: () => toast.error("Could not delete"),
  });

  async function exportCsv() {
    const { data, error } = await supabase.rpc("admin_field_export");
    if (error) { toast.error(error.message); return; }
    const text = ["Name,Field,Value", ...(data ?? []).map((r) => [r.display_name, r.field_label, r.value].map((x) => csv(String(x ?? ""))).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = "study-spark-fields.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  return (
    <section className={box}>
      <h2 className="font-display text-lg">Extra profile fields</h2>
      <p className="text-xs text-muted-foreground">Students see these under “More about you” on their You page.</p>
      <div className="grid grid-cols-2 gap-2">
        <input className={`${field} col-span-2`} placeholder="Field name (e.g. School, City, Target year)" maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Field name" />
        <select className={field} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Type">
          <option value="text">Text</option><option value="number">Number</option><option value="date">Date</option><option value="select">Choice</option>
        </select>
        {kind === "select" && <input className={field} placeholder="Options, comma separated" value={options} onChange={(e) => setOptions(e.target.value)} aria-label="Options" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={add.isPending} onClick={() => add.mutate()}>Add field</Button>
        <Button size="sm" variant="secondary" onClick={() => void exportCsv()}>Export answers (CSV)</Button>
      </div>
      <ul className="divide-y divide-border text-sm">
        {(defs.data ?? []).map((d) => (
          <li key={d.key} className="flex items-center gap-2 py-1.5">
            <span className="min-w-0 flex-1 truncate"><b>{d.label}</b> <span className="text-xs text-muted-foreground">{d.kind}</span></span>
            <label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" checked={d.visible} onChange={(e) => toggle.mutate({ key: d.key, visible: e.target.checked })} /> shown</label>
            <Button size="icon" variant="ghost" aria-label="Delete field" onClick={async () => { if (await confirm("Delete this field and all answers?")) del.mutate(d.key); }}><Trash2 className="size-4" /></Button>
          </li>
        ))}
        {defs.data?.length === 0 && <li className="py-1.5 text-muted-foreground">No extra fields yet.</li>}
      </ul>
    </section>
  );
}
