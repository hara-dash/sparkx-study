import { describe, expect, it } from "vitest";
import { activeExamId } from "@/lib/active-exam";

describe("activeExamId", () => {
  it("returns null when the student has not picked an exam", () => {
    expect(activeExamId({ exam_choice: "unselected" })).toBeNull();
    expect(activeExamId(null)).toBeNull();
  });
  it("maps the student's own exam to the custom syllabus", () => {
    expect(activeExamId({ exam_choice: "other" })).toBe("custom");
  });
  it("keeps catalog exam ids as they are", () => {
    expect(activeExamId({ exam_choice: "upsc" })).toBe("upsc");
  });
});
