import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useExamList } from "@/lib/exam-catalog";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";

export function Announce() {
  const exams = useExamList();
  const confirm = useConfirmAction();
  const [aud, setAud] = useState("inactive7");
  const [text, setText] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const check = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("admin_audience_count", { _audience: aud });
      if (error) throw error;
      return data as number;
    },
    onSuccess: setCount,
    onError: (e) => toast.error(e.message),
  });
  const send = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("admin_broadcast", { _audience: aud, _text: text });
      if (error) throw error;
      return data as number;
    },
    onSuccess: (n) => { toast.success(`Sent to ${n} students`); setText(""); setCount(null); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
      <h2 className="font-display text-lg">Announce to students</h2>
      <p className="text-xs text-muted-foreground">Shows as a card on each student's Focus page and in their Message-the-maker box, signed “Study Spark team”.</p>
      <select className="w-full rounded-lg border border-border bg-background p-2 text-sm" value={aud} onChange={(e) => { setAud(e.target.value); setCount(null); }} aria-label="Audience">
        <option value="inactive7">Win-back: not studied in 7 days</option>
        <option value="new7">New this week</option>
        <option value="all">Everyone</option>
        {(exams.data ?? []).map((e) => <option key={e.id} value={`exam:${e.id}`}>Exam: {e.name}</option>)}
      </select>
      <textarea className="h-24 w-full rounded-lg border border-border bg-background p-2 text-sm" maxLength={600} placeholder="Your message (max 600 characters)." value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled={check.isPending} onClick={() => check.mutate()}>Check audience</Button>
        {count !== null && <span className="text-sm font-bold">{count} students</span>}
        <Button size="sm" disabled={!text.trim() || send.isPending}
          onClick={async () => { if (await confirm(`Send this to ${count ?? "the selected"} students?`)) send.mutate(); }}>Send</Button>
      </div>
    </section>
  );
}
