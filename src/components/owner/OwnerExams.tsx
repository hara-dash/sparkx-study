import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { slug, useExamList } from "@/lib/exam-catalog";
import { Button } from "@/components/ui/button";
import { useConfirmAction } from "@/lib/confirm-action";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";

export function OwnerExams() {
  const qc = useQueryClient();
  const exams = useExamList();
  const confirmAction = useConfirmAction();
  const [sel, setSel] = useState<string>("");
  const [name, setName] = useState(""); const [category, setCategory] = useState("Entrance");
  const [date, setDate] = useState(""); const [subjects, setSubjects] = useState("");
  const [subj, setSubj] = useState(""); const [level, setLevel] = useState<0 | 11 | 12>(0); const [lines, setLines] = useState("");
  const refresh = () => { for (const k of ["exams", "exam-subjects", "owner-chapters"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed");

  const chapters = useQuery({
    queryKey: ["owner-chapters", sel], enabled: !!sel,
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_chapters").select("chapter_key, subject_name, class_level, title, sort_order").eq("exam_id", sel).order("sort_order").limit(500);
      if (error) throw error; return data;
    },
  });

  const addExam = useMutation({
    mutationFn: async () => {
      const id = slug(name); if (!id || !name.trim()) throw new Error("Give the exam a name");
      const { error } = await supabase.from("exams").insert({
        id, name: name.trim().slice(0, 60), category: category.trim().slice(0, 30) || "Entrance",
        default_date: date || null, subjects: subjects.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20),
        sort_order: (exams.data?.length ?? 0) + 1,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Exam added"); setName(""); setDate(""); setSubjects(""); refresh(); }, onError: err,
  });
  const delExam = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("exams").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { setSel(""); refresh(); }, onError: err,
  });
  const addChapters = useMutation({
    mutationFn: async () => {
      const titles = lines.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 200);
      if (!sel || !subj.trim() || !titles.length) throw new Error("Pick an exam, a subject and paste chapter names");
      const start = chapters.data?.length ?? 0;
      const rows = titles.map((title, i) => ({
        chapter_key: `${sel}.${slug(subj)}.${slug(title)}`, exam_id: sel, subject_key: slug(subj), subject_name: subj.trim().slice(0, 40),
        class_level: level, title: title.slice(0, 120), sort_order: start + i,
      }));
      const { error } = await supabase.from("exam_chapters").upsert(rows, { onConflict: "chapter_key", ignoreDuplicates: true });
      if (error) throw error;
      return rows.length;
    },
    onSuccess: (n) => { toast.success(`Added ${n} chapters`); setLines(""); refresh(); }, onError: err,
  });
  const delChapter = useMutation({
    mutationFn: async (key: string) => { const { error } = await supabase.from("exam_chapters").delete().eq("chapter_key", key); if (error) throw error; },
    onSuccess: refresh, onError: err,
  });

  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="font-display text-lg">Add an exam</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className={`${field} col-span-2`} placeholder="Exam name (e.g. BITSAT)" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <input className={field} placeholder="Category" maxLength={30} value={category} onChange={(e) => setCategory(e.target.value)} />
          <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Exam date" />
          <input className={`${field} col-span-2`} placeholder="Subjects, comma separated" value={subjects} onChange={(e) => setSubjects(e.target.value)} />
        </div>
        <Button size="sm" disabled={addExam.isPending} onClick={() => addExam.mutate()}>Add exam</Button>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg">Syllabus editor</h2>
        <select className={`${field} w-full`} value={sel} onChange={(e) => setSel(e.target.value)} aria-label="Exam">
          <option value="">Choose an exam…</option>
          {(exams.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {sel && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <input className={field} placeholder="Subject (e.g. Polity)" maxLength={40} value={subj} onChange={(e) => setSubj(e.target.value)} />
              <select className={field} value={level} onChange={(e) => setLevel(Number(e.target.value) as 0 | 11 | 12)} aria-label="Level">
                <option value={0}>General</option><option value={11}>Class 11</option><option value={12}>Class 12</option>
              </select>
              <textarea className={`${field} col-span-2 h-28`} placeholder={"Paste chapters — one per line"} value={lines} onChange={(e) => setLines(e.target.value)} />
            </div>
            <Button size="sm" disabled={addChapters.isPending} onClick={() => addChapters.mutate()}>Add chapters</Button>
            <ul className="max-h-72 divide-y divide-border overflow-y-auto text-sm">
              {(chapters.data ?? []).map((c) => (
                <li key={c.chapter_key} className="flex items-center gap-2 py-1.5">
                  <span className="min-w-0 flex-1 truncate"><b>{c.subject_name}</b> · {c.title}</span>
                  <Button size="icon" variant="ghost" aria-label="Delete chapter" onClick={() => delChapter.mutate(c.chapter_key)}><Trash2 className="size-4" /></Button>
                </li>
              ))}
            </ul>
            <Button size="sm" variant="destructive" onClick={() => void confirmAction("Delete this exam and its chapters? Student progress stays.").then((ok) => { if (ok) delExam.mutate(sel); })}>Delete this exam</Button>
          </>
        )}
      </section>
    </div>
  );
}