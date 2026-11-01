import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { suggestedChapters, useChapterStudy, type StudyChapter } from "@/lib/exam-data";
import type { ExamKey } from "@/lib/syllabus";

export function RevisionCards({ userId, exam, onSelect, suggestions = true }: { userId?: string | undefined; exam: ExamKey; onSelect?: (chapter: StudyChapter) => void; suggestions?: boolean }) {
  const chapters = useChapterStudy(userId, exam);
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const due = (chapters.data ?? []).filter(c => c.due && Date.parse(c.due) <= Date.now()).sort((a,b) => Date.parse(a.due ?? "") - Date.parse(b.due ?? ""));
  async function revised(ch: StudyChapter) {
    if (!userId) return;
    setPending(ch.key);
    const {error} = await supabase.from("syllabus_progress").upsert({user_id:userId,exam_key:exam,chapter_key:ch.key,stars:ch.stars,updated_at:new Date().toISOString()},{onConflict:"user_id,exam_key,chapter_key"});
    setPending(null);
    if(error) toast.error("Could not save revision");
    else { toast.success("Revision saved"); void qc.invalidateQueries({queryKey:["chapter-study",userId,exam]}); }
  }
  return <div className={`grid gap-3 ${suggestions ? "sm:grid-cols-2" : ""}`}>
    <section className="space-y-2 rounded-2xl bg-card p-4">
      <h3 className="font-display font-bold">Revise today <span className="text-muted-foreground">({due.length})</span></h3>
      {chapters.isError ? <p className="text-sm text-destructive">Could not load revisions.</p> : due.length === 0 ? <p className="text-sm text-muted-foreground">No revisions due today.</p> : <ul className="max-h-60 space-y-2 overflow-y-auto">{due.map(ch => <li key={ch.key} className="flex min-w-0 items-center gap-2"><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{ch.title}</p><p className="text-xs text-muted-foreground">{ch.subject}</p></div>{onSelect && <Button size="sm" variant="ghost" onClick={() => onSelect(ch)}>Study</Button>}<Button size="sm" variant="outline" disabled={pending === ch.key} onClick={() => void revised(ch)}>Revised</Button></li>)}</ul>}
    </section>
    {suggestions && <section className="space-y-2 rounded-2xl bg-card p-4"><h3 className="font-display font-bold">Today's suggestion</h3><ul className="space-y-2">{suggestedChapters(chapters.data ?? [],Date.now()).map(ch => <li key={ch.key} className="flex min-w-0 items-center gap-2"><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{ch.title}</p><p className="text-xs text-muted-foreground">{ch.stars === 1 ? "Weak · " : ""}{ch.due && Date.parse(ch.due)<=Date.now() ? "Revision due · " : ""}{(ch.seconds/3600).toFixed(1)}h spent</p></div>{onSelect && <Button size="sm" variant="ghost" onClick={() => onSelect(ch)}>Study</Button>}</li>)}</ul></section>}
  </div>;
}