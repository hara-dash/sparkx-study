/**
 * Study Spark — Smart Spaced Repetition Mistake Notebook & Error Ledger
 * 
 * Automatically captures questions answered incorrectly in SparkPrep CBT or Spark Engine.
 * Uses the Leitner Spaced Repetition System (1 day, 3 days, 7 days, 21 days)
 * to ensure students review their mistakes at optimal psychological intervals
 * until permanently mastered.
 */

export type ErrorClassification = 
  | "calculation" 
  | "concept_gap" 
  | "formula_forgot" 
  | "rushed" 
  | "unclassified";

export interface MistakeEntry {
  id: string;
  questionId: string;
  exam: string; // e.g. "jee", "neet", "bitsat"
  subject: string; // "Physics", "Chemistry", "Mathematics", "Biology"
  chapter: string;
  questionText: string;
  options: string[];
  selectedOption: number;
  correctOption: number;
  explanation?: string;
  errorType: ErrorClassification;
  timeSpentSeconds: number;
  leitnerBox: number; // 1 to 4 (Box 1 = 1d, Box 2 = 3d, Box 3 = 7d, Box 4 = 21d)
  nextReviewAt: string; // ISO date string
  consecutiveCorrect: number;
  attemptCount: number;
  createdAt: string;
  lastAttemptedAt: string;
  sourcePaperTitle?: string;
}

const STORAGE_KEY = "study_spark_mistake_vault_v1";

// Spaced repetition interval in days by Leitner box
const BOX_INTERVALS_DAYS = [1, 3, 7, 21];

export function getMistakeVault(): MistakeEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMistakeVault(vault: MistakeEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    window.dispatchEvent(new CustomEvent("study-spark-mistake-vault-updated", { detail: vault }));
  } catch {}
}

/**
 * Record or update an incorrectly answered question into the Mistake Notebook.
 */
export function recordQuestionMistake({
  questionId,
  exam,
  subject,
  chapter,
  questionText,
  options,
  selectedOption,
  correctOption,
  explanation,
  timeSpentSeconds = 0,
  sourcePaperTitle,
  errorType,
}: {
  questionId: string;
  exam: string;
  subject: string;
  chapter: string;
  questionText: string;
  options: string[];
  selectedOption: number;
  correctOption: number;
  explanation?: string;
  timeSpentSeconds?: number;
  sourcePaperTitle?: string;
  errorType?: ErrorClassification;
}): MistakeEntry {
  const vault = getMistakeVault();
  const existingIdx = vault.findIndex((m) => m.questionId === questionId || m.questionText === questionText);

  // Auto-classify error type if not explicitly set
  let detectedError: ErrorClassification = errorType || "unclassified";
  if (!errorType) {
    if (timeSpentSeconds > 0 && timeSpentSeconds < 35) {
      detectedError = "rushed"; // Answered too quickly without reading carefully
    } else if (timeSpentSeconds > 240) {
      detectedError = "concept_gap"; // Spent > 4 minutes and still got wrong
    } else {
      detectedError = "calculation";
    }
  }

  const now = new Date();
  const nextReview = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString(); // 1 day

  if (existingIdx >= 0) {
    const existing = vault[existingIdx];
    const updated: MistakeEntry = {
      ...existing,
      selectedOption,
      timeSpentSeconds,
      errorType: detectedError,
      leitnerBox: 1, // Demote back to Box 1 for reinforcement
      nextReviewAt: nextReview,
      consecutiveCorrect: 0,
      attemptCount: existing.attemptCount + 1,
      lastAttemptedAt: now.toISOString(),
      sourcePaperTitle: sourcePaperTitle || existing.sourcePaperTitle,
    };
    vault[existingIdx] = updated;
    saveMistakeVault(vault);
    return updated;
  }

  const newEntry: MistakeEntry = {
    id: `mistake_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    questionId,
    exam: exam.toLowerCase(),
    subject: subject || "Physics",
    chapter: chapter || "General",
    questionText,
    options: options.length ? options : ["Option A", "Option B", "Option C", "Option D"],
    selectedOption,
    correctOption,
    explanation,
    errorType: detectedError,
    timeSpentSeconds,
    leitnerBox: 1,
    nextReviewAt: nextReview,
    consecutiveCorrect: 0,
    attemptCount: 1,
    createdAt: now.toISOString(),
    lastAttemptedAt: now.toISOString(),
    sourcePaperTitle,
  };

  vault.unshift(newEntry);
  saveMistakeVault(vault);
  return newEntry;
}

/**
 * Record a review attempt on an existing mistake.
 * If correct: promotes to next Leitner Box (1d -> 3d -> 7d -> 21d -> Mastered).
 * If incorrect: resets to Box 1.
 */
export function recordMistakeAttempt(id: string, isCorrect: boolean): MistakeEntry | null {
  const vault = getMistakeVault();
  const idx = vault.findIndex((m) => m.id === id);
  if (idx < 0) return null;

  const item = vault[idx];
  const now = new Date();
  let nextBox = item.leitnerBox;
  let nextCorrect = item.consecutiveCorrect;

  if (isCorrect) {
    nextCorrect += 1;
    nextBox = Math.min(4, item.leitnerBox + 1);
  } else {
    nextCorrect = 0;
    nextBox = 1;
  }

  const intervalDays = BOX_INTERVALS_DAYS[nextBox - 1] || 1;
  const nextReview = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000).toISOString();

  const updated: MistakeEntry = {
    ...item,
    leitnerBox: nextBox,
    consecutiveCorrect: nextCorrect,
    attemptCount: item.attemptCount + 1,
    lastAttemptedAt: now.toISOString(),
    nextReviewAt: nextReview,
  };

  vault[idx] = updated;
  saveMistakeVault(vault);
  return updated;
}

/**
 * Remove or graduate a mastered mistake from the active deck.
 */
export function removeMistake(id: string): void {
  const vault = getMistakeVault();
  const filtered = vault.filter((m) => m.id !== id);
  saveMistakeVault(filtered);
}

/**
 * Get mistakes that are due for review right now.
 */
export function getDueMistakes(exam?: string): MistakeEntry[] {
  const vault = getMistakeVault();
  const now = new Date().getTime();
  return vault.filter((m) => {
    if (exam && m.exam !== exam.toLowerCase()) return false;
    return new Date(m.nextReviewAt).getTime() <= now;
  });
}

/**
 * Get stats for student review: total, due today, mastered (Box 4).
 */
export function getMistakeVaultStats(exam?: string) {
  const vault = getMistakeVault().filter((m) => !exam || m.exam === exam.toLowerCase());
  const now = new Date().getTime();

  const due = vault.filter((m) => new Date(m.nextReviewAt).getTime() <= now).length;
  const mastered = vault.filter((m) => m.leitnerBox >= 4 && m.consecutiveCorrect >= 2).length;
  const rushedCount = vault.filter((m) => m.errorType === "rushed").length;
  const conceptCount = vault.filter((m) => m.errorType === "concept_gap").length;

  return {
    total: vault.length,
    due,
    mastered,
    rushedCount,
    conceptCount,
    learning: vault.length - mastered,
  };
}

/**
 * Generate a CBT test payload from active mistakes so students can 1-click drill their weak spots!
 */
export function generateWeakSpotCbtQuestions(limit = 15, exam?: string, subject?: string) {
  let list = getMistakeVault();
  if (exam) {
    list = list.filter((m) => m.exam === exam.toLowerCase());
  }
  if (subject && subject !== "All") {
    list = list.filter((m) => m.subject.toLowerCase() === subject.toLowerCase());
  }

  // Prioritize due questions first, then newest
  const now = new Date().getTime();
  list.sort((a, b) => {
    const aDue = new Date(a.nextReviewAt).getTime() <= now ? 0 : 1;
    const bDue = new Date(b.nextReviewAt).getTime() <= now ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    return new Date(b.lastAttemptedAt).getTime() - new Date(a.lastAttemptedAt).getTime();
  });

  const selected = list.slice(0, limit);

  return selected.map((m, idx) => ({
    id: m.questionId || `q_${m.id}`,
    mistakeId: m.id,
    questionNumber: idx + 1,
    subject: m.subject,
    chapter: m.chapter,
    question: m.questionText,
    options: m.options,
    correctAnswer: m.correctOption,
    explanation: m.explanation || `Correct Answer: Option ${String.fromCharCode(65 + m.correctOption)}. Review formula and steps.`,
    errorType: m.errorType,
    leitnerBox: m.leitnerBox,
  }));
}
