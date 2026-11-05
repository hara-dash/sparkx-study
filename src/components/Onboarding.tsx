import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useExamList } from "@/lib/exam-catalog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function Onboarding() {
  const { user } = useUser();
  const qc = useQueryClient();
  const exams = useExamList();
  const [dismissed, setDismissed] = useState(false);
  const [exam, setExam] = useState("");
  const [date, setDate] = useState("");
  const [goal, setGoal] = useState(4);
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);

  const me = useQuery({
    queryKey: ["onboarded", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("onboarded_at").eq("id", user!.id).maybeSingle()).data,
  });
  if (!user || !me.data || me.data.onboarded_at || dismissed) return null;

  const subjects = exams.data?.find((e) => e.id === exam)?.subjects ?? [];
  const all = [...new Set([...picked, ...extra.split(",").map((s) => s.trim()).filter(Boolean)])].slice(0, 30);

  async function finish(skip: boolean) {
    setBusy(true);
    const { error } = await supabase.rpc("complete_onboarding", {
      _exam: exam || "other", _date: (date || null) as string, _goal: goal, _subjects: all.length ? all : ["Study"], _skip: skip,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setDismissed(true);
    for (const k of ["onboarded", "exam-profile", "account-subjects", "exam-subjects"]) void qc.invalidateQueries({ queryKey: [k] });
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o) void finish(true); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display">Welcome to Study Spark ✨</DialogTitle>
          <DialogDescription>Three quick answers and your app is ready.</DialogDescription>
        </DialogHeader>
        <p className="text-sm font-extrabold">1. Your exam</p>
        <div className="flex flex-wrap gap-2">
          {(exams.data ?? []).map((e) => (
            <button key={e.id} onClick={() => { setExam(e.id); setPicked(e.subjects); }}
              className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold ${exam === e.id ? "bg-brand text-brand-foreground" : "bg-cream"}`}>{e.name}</button>
          ))}
          <button onClick={() => { setExam("other"); setPicked([]); }}
            className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold ${exam === "other" ? "bg-brand text-brand-foreground" : "bg-cream"}`}>Something else</button>
        </div>
        <label className="text-xs font-bold">Exam date (optional)
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background p-2 text-sm" />
        </label>
        <p className="text-sm font-extrabold">2. Daily study goal</p>
        <div className="flex gap-2">
          {[2, 4, 6, 8].map((h) => (
            <button key={h} onClick={() => setGoal(h)} className={`flex-1 rounded-xl py-2 text-sm font-extrabold ${goal === h ? "bg-ink text-cream" : "bg-cream"}`}>{h}h</button>
          ))}
        </div>
        <p className="text-sm font-extrabold">3. Your subjects</p>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <button key={s} onClick={() => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))}
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${picked.includes(s) ? "bg-brand text-brand-foreground" : "bg-cream"}`}>{s}</button>
          ))}
        </div>
        <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Add more, comma separated" className="w-full rounded-lg border border-border bg-background p-2 text-sm" />
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy || !exam || all.length === 0} onClick={() => void finish(false)}>Start studying</Button>
          <Button variant="secondary" disabled={busy} onClick={() => void finish(true)}>Skip</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
