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

const CONTEXT_EVENT = "sparkx:exam-mimo-context";
const MODE_EVENT = "sparkx:exam-mimo-mode";
const MODE_STORAGE_KEY = "sparkx_exam_mimo_enabled";

declare global {
  interface Window {
    __sparkxExamMimoCtx?: ExamMimoContext | null;
  }
}

export function getExamMimoEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(MODE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setExamMimoEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      sessionStorage.setItem(MODE_STORAGE_KEY, "true");
    } else {
      sessionStorage.removeItem(MODE_STORAGE_KEY);
      publishExamMimoContext(null);
    }
  } catch {}
  window.dispatchEvent(new CustomEvent(MODE_EVENT, { detail: enabled }));
}

export function useExamMimoEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => getExamMimoEnabled());

  useEffect(() => {
    setEnabled(getExamMimoEnabled());
    const handler = (e: Event) => {
      setEnabled(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener(MODE_EVENT, handler);
    return () => window.removeEventListener(MODE_EVENT, handler);
  }, []);

  return enabled;
}

export function getExamMimoContext(): ExamMimoContext | null {
  if (typeof window === "undefined") return null;
  return window.__sparkxExamMimoCtx ?? null;
}

export function publishExamMimoContext(ctx: ExamMimoContext | null) {
  if (typeof window === "undefined") return;
  window.__sparkxExamMimoCtx = ctx;
  window.dispatchEvent(new CustomEvent(CONTEXT_EVENT, { detail: ctx }));
}

export function useExamMimoContext(): ExamMimoContext | null {
  const [ctx, setCtx] = useState<ExamMimoContext | null>(() => getExamMimoContext());

  useEffect(() => {
    setCtx(getExamMimoContext());
    const handler = (e: Event) => {
      setCtx((e as CustomEvent<ExamMimoContext | null>).detail ?? null);
    };
    window.addEventListener(CONTEXT_EVENT, handler);
    return () => window.removeEventListener(CONTEXT_EVENT, handler);
  }, []);

  return ctx;
}
