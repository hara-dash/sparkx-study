import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SYLLABUS, type Subject } from "@/lib/syllabus";

export const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export function useExamList() {
  return useQuery({
    queryKey: ["exams"], staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("exams").select("id, name, category, default_date, subjects, official_url, sort_order").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

/** Subjects for an exam: catalog (exam_chapters) or built-in, plus anything the student added themselves. */
export function useExamSubjects(exam: string | null, userId: string | undefined) {
  return useQuery({
    queryKey: ["exam-subjects", exam, userId],
    enabled: !!exam && !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<Subject[]> => {
      const e = exam!;
      const { data, error } = await supabase.from("exam_chapters")
        .select("chapter_key, subject_key, subject_name, class_level, title, note, sort_order")
        .eq("exam_id", e).order("sort_order");
      if (error) throw error;
      const map = new Map<string, Subject>();
      const ensure = (key: string, name: string): Subject => {
        let s = map.get(key);
        if (!s) { s = { key, name, classes: { 0: [], 11: [], 12: [] } } as Subject; map.set(key, s); }
        return s;
      };
      if (data.length) {
        for (const r of data) {
          const lvl = (r.class_level === 11 || r.class_level === 12 ? r.class_level : 0) as 0 | 11 | 12;
          ensure(r.subject_key, r.subject_name).classes[lvl].push({ key: r.chapter_key, title: r.title, ...(r.note ? { note: r.note } : {}) });
        }
      } else {
        for (const s of SYLLABUS[e as "jee" | "neet"]?.subjects ?? []) map.set(s.key, { ...s, classes: { ...s.classes, 0: s.classes[0] ?? [] } } as Subject);
      }
      // student-built subjects (custom chapters under a subject that isn't in the list above)
      const { data: custom } = await supabase.from("syllabus_custom").select("subject_key, subject_name").eq("exam_key", e);
      for (const c of custom ?? []) if (c.subject_name && !map.has(c.subject_key)) ensure(c.subject_key, c.subject_name);
      return [...map.values()];
    },
  });
}
