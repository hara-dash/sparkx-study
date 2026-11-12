import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  SYLLABUS,
  getOfficialExamUrl,
  resolveBuiltInExamKey,
  type Subject,
} from "@/lib/syllabus";

export const slug = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export interface ExamListItem {
  id: string;
  name: string;
  category: string;
  default_date: string | null;
  subjects: string[];
  official_url: string | null;
  sort_order: number;
}

export const BUILTIN_EXAMS: ExamListItem[] = [
  {
    id: "jee",
    name: "JEE Main",
    category: "Engineering",
    default_date: "2027-01-20",
    subjects: ["Physics", "Chemistry", "Mathematics"],
    official_url: getOfficialExamUrl("jee"),
    sort_order: 1,
  },
  {
    id: "neet",
    name: "NEET UG",
    category: "Medical",
    default_date: "2027-05-02",
    subjects: ["Physics", "Chemistry", "Botany", "Zoology"],
    official_url: getOfficialExamUrl("neet"),
    sort_order: 2,
  },
  {
    id: "upsc",
    name: "UPSC CSE",
    category: "Civil Services",
    default_date: "2027-05-23",
    subjects: ["Prelims GS I", "Prelims CSAT (II)", "Mains GS I", "Mains GS II", "Mains GS III", "Mains GS IV (Ethics)", "Essay & Optional"],
    official_url: getOfficialExamUrl("upsc"),
    sort_order: 3,
  },
  {
    id: "gate",
    name: "GATE CS & IT",
    category: "Postgrad / Tech",
    default_date: "2027-02-06",
    subjects: ["General Aptitude", "Engg Mathematics", "Systems & Architecture", "DSA & Algorithms", "Theory & Compilers", "Databases & Networks"],
    official_url: getOfficialExamUrl("gate"),
    sort_order: 4,
  },
  {
    id: "cat",
    name: "CAT (IIM)",
    category: "Management",
    default_date: "2026-11-29",
    subjects: ["VARC", "DILR", "Quantitative Ability"],
    official_url: getOfficialExamUrl("cat"),
    sort_order: 5,
  },
  {
    id: "cuet",
    name: "CUET UG",
    category: "University",
    default_date: "2027-05-15",
    subjects: ["English & General Test", "Science Domains", "Commerce & Economics"],
    official_url: getOfficialExamUrl("cuet"),
    sort_order: 6,
  },
  {
    id: "clat",
    name: "CLAT UG",
    category: "Law",
    default_date: "2026-12-06",
    subjects: ["English Language", "Current Affairs & GK", "Legal Reasoning", "Logical Reasoning", "Quantitative Techniques"],
    official_url: getOfficialExamUrl("clat"),
    sort_order: 7,
  },
  {
    id: "ssc",
    name: "SSC CGL",
    category: "Government",
    default_date: null,
    subjects: ["Reasoning", "General Awareness", "Quantitative Aptitude", "English Comprehension", "Computer Knowledge"],
    official_url: getOfficialExamUrl("ssc"),
    sort_order: 8,
  },
  {
    id: "bitsat",
    name: "BITSAT",
    category: "Engineering",
    default_date: "2027-05-20",
    subjects: ["Physics", "Chemistry", "Mathematics", "English & Reasoning"],
    official_url: getOfficialExamUrl("bitsat"),
    sort_order: 9,
  },
  {
    id: "nda",
    name: "NDA & NA",
    category: "Defence",
    default_date: "2027-04-18",
    subjects: ["Mathematics", "GAT: English", "GAT: General Knowledge"],
    official_url: getOfficialExamUrl("nda"),
    sort_order: 10,
  },
  {
    id: "ca",
    name: "CA Foundation",
    category: "Commerce / CA",
    default_date: "2027-01-12",
    subjects: ["Accounting", "Business Laws", "Quantitative Aptitude", "Business Economics"],
    official_url: getOfficialExamUrl("ca"),
    sort_order: 11,
  },
];

export function useExamList() {
  return useQuery({
    queryKey: ["exams"],
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<ExamListItem[]> => {
      const { data, error } = await supabase
        .from("exams")
        .select("id, name, category, default_date, subjects, official_url, sort_order")
        .order("sort_order");
      if (error) {
        return BUILTIN_EXAMS;
      }

      const byId = new Map<string, ExamListItem>();
      for (const b of BUILTIN_EXAMS) {
        byId.set(b.id, b);
      }
      for (const r of data ?? []) {
        const canonical = resolveBuiltInExamKey(r.id);
        const existing = canonical ? byId.get(canonical) : byId.get(r.id);
        byId.set(r.id, {
          id: r.id,
          name: r.name,
          category: r.category,
          default_date: r.default_date,
          subjects: r.subjects?.length ? r.subjects : (existing?.subjects ?? []),
          official_url: r.official_url ?? existing?.official_url ?? null,
          sort_order: r.sort_order,
        });
        // Avoid duplicating e.g. "upsc-cse" alongside "upsc" if DB uses alias id
        if (canonical && canonical !== r.id) {
          byId.delete(canonical);
        }
      }
      return [...byId.values()].sort((a, b) => a.sort_order - b.sort_order);
    },
  });
}

/** Subjects for an exam: catalog (exam_chapters) or built-in official syllabus, plus student-added subjects. */
export function useExamSubjects(exam: string | null, userId: string | undefined) {
  return useQuery({
    queryKey: ["exam-subjects", exam, userId],
    enabled: !!exam && !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<Subject[]> => {
      const e = exam!;
      const { data, error } = await supabase
        .from("exam_chapters")
        .select("chapter_key, subject_key, subject_name, class_level, title, note, sort_order")
        .eq("exam_id", e)
        .order("sort_order");
      if (error) throw error;
      const map = new Map<string, Subject>();
      const ensure = (key: string, name: string): Subject => {
        let s = map.get(key);
        if (!s) {
          s = { key, name, classes: { 0: [], 11: [], 12: [] } } as Subject;
          map.set(key, s);
        }
        return s;
      };
      if (data.length) {
        for (const r of data) {
          const lvl = (r.class_level === 11 || r.class_level === 12 ? r.class_level : 0) as 0 | 11 | 12;
          ensure(r.subject_key, r.subject_name).classes[lvl].push({
            key: r.chapter_key,
            title: r.title,
            ...(r.note ? { note: r.note } : {}),
          });
        }
      } else {
        const builtInKey = resolveBuiltInExamKey(e);
        for (const s of (builtInKey ? SYLLABUS[builtInKey]?.subjects : undefined) ?? []) {
          map.set(s.key, {
            ...s,
            classes: {
              0: s.classes[0] ?? [],
              11: s.classes[11] ?? [],
              12: s.classes[12] ?? [],
            },
          });
        }
      }
      // student-built subjects (custom chapters under a subject that isn't in the list above)
      const { data: custom } = await supabase
        .from("syllabus_custom")
        .select("subject_key, subject_name")
        .eq("exam_key", e);
      for (const c of custom ?? []) {
        if (c.subject_name && !map.has(c.subject_key)) {
          ensure(c.subject_key, c.subject_name);
        }
      }
      return [...map.values()];
    },
  });
}
