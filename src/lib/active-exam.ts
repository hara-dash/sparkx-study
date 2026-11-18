/** The student's active exam id, or null if they haven't picked one yet. 'other' = their own exam. */
export function activeExamId(p?: { exam_choice?: string | null } | null): string | null {
  const c = p?.exam_choice ?? "";
  if (!c || c === "unselected") return null;
  return c === "other" ? "custom" : c;
}

/** Returns "jee" or "neet" if the exam is suitable for Spark Engine, otherwise null. */
export function resolveSparkEngineExam(examId?: string | null): "jee" | "neet" | null {
  if (!examId) return null;
  const normalized = examId.toLowerCase().trim();
  if (normalized === "jee" || normalized.startsWith("jee-") || normalized.startsWith("jee_")) {
    return "jee";
  }
  if (normalized === "neet" || normalized.startsWith("neet-") || normalized.startsWith("neet_")) {
    return "neet";
  }
  return null;
}

export function isSparkEngineExam(examId?: string | null): boolean {
  return resolveSparkEngineExam(examId) !== null;
}
