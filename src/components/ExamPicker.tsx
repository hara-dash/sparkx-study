import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { examProfileKey } from "@/lib/exam-data";
import { useExamList } from "@/lib/exam-catalog";
import { Button } from "@/components/ui/button";

export function ExamPicker({ onDone }: { onDone?: () => void }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const exams = useExamList();
  const [q, setQ] = useState("");
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState(false);

  async function choose(patch: { exam_choice: string; custom_exam_name?: string | null }) {
    if (!user || busy) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    setBusy(false);
    if (error) { toast.error("Could not save your exam"); return; }
    await qc.invalidateQueries({ queryKey: examProfileKey(user.id) });
    for (const k of ["syllabus", "exam-subjects", "chapter-study"]) void qc.invalidateQueries({ queryKey: [k] });
    onDone?.();
  }

  const list = (exams.data ?? []).filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = list.reduce<Record<string, typeof list>>((m, e) => { (m[e.category] ??= []).push(e); return m; }, {});

  return (
    <section className="space-y-4 rounded-3xl bg-card p-4 md:p-5">
      <div>
        <h2 className="font-display text-xl">What are you preparing for?</h2>
        <p className="text-sm text-muted-foreground">You can change this any time — your progress is kept for each exam.</p>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exams…" aria-label="Search exams"
        className="w-full rounded-xl border border-border bg-background p-2.5 text-sm" />
      {Object.entries(groups).map(([cat, items]) => (
        <div key={cat}>
          <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-widest text-ink/50">{cat}</p>
          <div className="flex flex-wrap gap-2">
            {items.map((e) => (
              <button key={e.id} disabled={busy} onClick={() => void choose({ exam_choice: e.id, custom_exam_name: null })}
                className="rounded-full bg-cream px-4 py-2 text-sm font-extrabold text-ink transition active:scale-95">{e.name}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="space-y-2 rounded-2xl border border-border p-3">
        <p className="text-sm font-extrabold">My own exam</p>
        <p className="text-xs text-muted-foreground">Not listed? Name it and build your own syllabus.</p>
        <div className="flex gap-2">
          <input value={own} maxLength={60} onChange={(e) => setOwn(e.target.value)} placeholder="e.g. Semester 5 exams"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background p-2.5 text-sm" />
          <Button disabled={busy || own.trim().length < 2} onClick={() => void choose({ exam_choice: "other", custom_exam_name: own.trim() })}>Use this</Button>
        </div>
      </div>
    </section>
  );
}
