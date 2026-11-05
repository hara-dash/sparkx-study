/** The student's active exam id, or null if they haven't picked one yet. 'other' = their own exam. */
export function activeExamId(p?: { exam_choice?: string | null } | null): string | null {
  const c = p?.exam_choice ?? "";
  if (!c || c === "unselected") return null;
  return c === "other" ? "custom" : c;
}
