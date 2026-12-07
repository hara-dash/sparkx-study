import { useEffect, useState } from "react";

export interface ExamMimoContext {
  enabled: boolean;
  source: "SparkPrep CBT" | "Spark Engine PYQ";
  examName?: string;
  paperTitle?: string;
  questionNumber: number;
  totalQuestions: number;
  subject?: string;
  chapter?: string;
  questionType?: string;
  questionText: string;
  options?: string[];
  correctAnswer?: string;
  officialSolution?: string;
}

const EVENT_NAME = "sparkx:exam-mimo-context";

declare global {
  interface Window {
    __sparkxExamMimoCtx?: ExamMimoContext | null;
  }
}

export function getExamMimoContext(): ExamMimoContext | null {
  if (typeof window === "undefined") return null;
  return window.__sparkxExamMimoCtx ?? null;
}

export function publishExamMimoContext(ctx: ExamMimoContext | null) {
  if (typeof window === "undefined") return;
  window.__sparkxExamMimoCtx = ctx;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: ctx }));
}

export function useExamMimoContext(): ExamMimoContext | null {
  const [ctx, setCtx] = useState<ExamMimoContext | null>(() => getExamMimoContext());

  useEffect(() => {
    setCtx(getExamMimoContext());
    const handler = (e: Event) => {
      setCtx((e as CustomEvent<ExamMimoContext | null>).detail ?? null);
    };
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
  }, []);

  return ctx;
}
