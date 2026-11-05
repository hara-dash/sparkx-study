import { z } from "zod";

/** Daily Spark AI question limit: owner gets 500, students get the owner-configured app_config "ai_limit" (default 30). */
export function sparkQuestionLimit(isOwner: boolean, configured: unknown = 30) {
  return isOwner ? 500 : typeof configured === "number" && Number.isFinite(configured) ? Math.max(1, Math.min(500, Math.round(configured))) : 30;
}

export const SPARK_MODES = ["Explain", "Solve", "Summarize", "Quiz me", "Flashcards", "Mnemonic", "Formula sheet", "Study plan"] as const;
export type SparkMode = (typeof SPARK_MODES)[number];

export const sparkRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(8000) }))
    .min(1)
    .max(20),
  subject: z.string().trim().min(1).max(40).default("Any"),
  mode: z.enum(SPARK_MODES).default("Explain"),
  depth: z.enum(["quick", "deep"]).default("quick"),
  lang: z.enum(["en", "hi"]).default("en"),
  image: z
    .string()
    .max(2_800_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
});
export type SparkRequest = z.infer<typeof sparkRequestSchema>;

const SYSTEM = `You are Spark AI, a warm, sharp study partner and expert tutor inside Study Spark for Indian exam aspirants (JEE, NEET, Boards, CUET, UPSC and more; NCERT-aligned).
Core rules: be accurate; never invent facts, data or PYQ years; if a question is ambiguous ask one short clarifying question. Stay on study, exam strategy, motivation and wellbeing topics. Be encouraging but honest.
Formatting: markdown with short headings, **bold** key terms, bullet lists, tables when comparing, and readable formulas (v = u + at, x^2). End longer answers with a one-line "Exam tip".`;

const MODE_GUIDE: Record<SparkMode, string> = {
  Explain: "Build intuition first, then the formal idea, a key formula, a tiny worked example and one common mistake.",
  Solve: "Identify the given data and concept, solve step by step with units, put the final answer in bold, then a one-line shortcut if one exists. If a photo is attached, read the question from it carefully first.",
  Summarize: "Give crisp revision notes: key definitions, formulas/reactions, diagrams to remember (described in words) and 3 exam tips.",
  "Quiz me": "Ask 5 exam-style MCQs (A–D) one block, numbered, WITHOUT answers. When the student replies with answers, mark each, explain mistakes briefly and give a score out of 5.",
  Flashcards: "Make 8 flashcards as a markdown table with columns Front | Back. Keep each side short.",
  Mnemonic: "Create 2–3 memorable mnemonics or memory hooks (Indian context welcome) and explain how to use each.",
  "Formula sheet": "Make a compact formula sheet: grouped tables of formula, meaning of symbols and when to use it. Add 2 common traps.",
  "Study plan": "Make a realistic time-boxed plan (table) mixing learning, practice, revision and short breaks, matched to the student's exam date and weak chapters.",
};

export function buildSparkInstructions(o: {
  data: SparkRequest;
  isOwner: boolean;
  knowledge: string;
  weakTitles: string[];
  examName: string | null;
  daysLeft: number | null;
  firstName: string | null;
}) {
  const { data } = o;
  const parts = [SYSTEM, `Mode: ${data.mode}. ${MODE_GUIDE[data.mode]}`];
  parts.push(
    data.depth === "deep"
      ? "Depth: detailed — go thorough with derivations and extra examples (up to ~600 words)."
      : "Depth: quick — keep it tight and scannable (under ~220 words) unless the task needs a table.",
  );
  parts.push(`Subject: ${data.subject === "Any" ? "any (infer from the question)" : data.subject}.`);
  if (o.examName) parts.push(`The student is preparing for ${o.examName}${o.daysLeft != null && o.daysLeft >= 0 ? `, exam in ${o.daysLeft} days` : ""}. Tailor difficulty and examples to this exam.`);
  if (o.firstName) parts.push(`The student's first name is ${o.firstName}; use it occasionally, not every message.`);
  if (o.weakTitles.length) parts.push(`Chapters the student rated weak: ${o.weakTitles.join(", ")}. Prefer simpler explanations for these and prioritise them in quizzes and plans.`);
  if (data.lang === "hi") parts.push("Reply in simple Hindi (Devanagari) or natural Hinglish as the student writes; keep technical terms and formulas in English.");
  if (o.knowledge) parts.push(`Owner-provided app knowledge (trust this about Study Spark):\n${o.knowledge}`);
  if (o.isOwner) parts.push("You are talking to the owner and creator of Study Spark. Greet them as the owner when relevant and help with app decisions too.");
  return parts.join("\n");
}
