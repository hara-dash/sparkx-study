import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => ({ middleware: () => ({ inputValidator: () => ({ handler: () => ({}) }) }) }) }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { sparkQuestionLimit } from "@/lib/spark-ai.functions";
describe("Spark AI daily question limits", () => {
  it("limits students to 30 questions", () => { expect(sparkQuestionLimit(false)).toBe(30); });
  it("limits the owner to 500 questions", () => { expect(sparkQuestionLimit(true)).toBe(500); });
});