import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useExamSubjects } from "@/lib/exam-catalog";

export const examProfileKey = (userId?: string) => ["exam-profile", userId];
export function useExamProfile(userId?: string) {
  return useQuery({ queryKey: examProfileKey(userId), enabled: !!userId, queryFn: async () => {
    if (!userId) return null;
    const { data, error } = await supabase.from("profiles").select("exam_choice, custom_exam_name, custom_exam_date").eq("id", userId).maybeSingle();
    if (error) throw error;
    return data;
  }});
}
export function chapterStatus(stars: number) {
  return stars === 0 ? "Not started" : stars === 1 ? "Weak" : stars === 3 ? "Strong" : "Learning";
}
export function revisionDays(stage: number) { return [1, 3, 7, 21][Math.min(3, Math.max(0, stage))] ?? 21; }
export type StudyChapter = { key: string; title: string; subject: string; stars: number; seconds: number; due: string | null };
export function suggestedChapters(chapters: StudyChapter[], now: number) {
  return [...chapters].sort((a, b) => {
    const priority = (c: StudyChapter) => (c.stars === 1 ? 2 : 0) + (c.due && Date.parse(c.due) <= now ? 3 : 0);
    return priority(b) - priority(a) || a.seconds - b.seconds || a.title.localeCompare(b.title);
  }).slice(0, 3);
}
export function useChapterStudy(userId: string | undefined, exam: string | null) {
  const subjects = useExamSubjects(exam, userId);
  return useQuery({ queryKey: ["chapter-study", userId, exam, subjects.dataUpdatedAt], enabled: !!userId && !!exam && !!subjects.data, queryFn: async () => {
    const e = exam!;
    const [p, c, h, t] = await Promise.all([
      supabase.from("syllabus_progress").select("chapter_key,stars,next_revision_at").eq("exam_key", e),
      supabase.from("syllabus_custom").select("id,title,subject_key").eq("exam_key", e),
      supabase.from("syllabus_hidden").select("chapter_key").eq("exam_key", e),
      supabase.rpc("my_chapter_totals", { _exam: e }),
    ]);
    for (const r of [p,c,h,t]) if (r.error) throw r.error;
    const progress = new Map(p.data?.map(r => [r.chapter_key, r]));
    const totals = new Map(t.data?.map(r => [r.chapter_key, Number(r.seconds)]));
    const hidden = new Set(h.data?.map(r => r.chapter_key));
    return (subjects.data ?? []).flatMap(s => [...(s.classes[0] ?? []), ...(s.classes[11] ?? []), ...(s.classes[12] ?? []), ...(c.data ?? []).filter(r => r.subject_key === s.key).map(r => ({key: `custom.${r.id}`,title:r.title}))].filter(ch => !hidden.has(ch.key)).map(ch => ({ key: ch.key, title: ch.title, subject: s.name, stars: progress.get(ch.key)?.stars ?? 0, seconds: totals.get(ch.key) ?? 0, due: progress.get(ch.key)?.next_revision_at ?? null })));
  }});
}
