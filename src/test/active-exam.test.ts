import { describe, expect, it, vi } from "vitest";
import { activeExamId, isSparkEngineExam, resolveSparkEngineExam } from "@/lib/active-exam";
import { isSubjectAllowedForExam, fetchSkoreQuestions } from "@/lib/skore-data";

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

describe("resolveSparkEngineExam & isSparkEngineExam", () => {
  it("recognizes only JEE and NEET for Spark Engine", () => {
    expect(resolveSparkEngineExam("jee")).toBe("jee");
    expect(resolveSparkEngineExam("jee-main")).toBe("jee");
    expect(resolveSparkEngineExam("JEE_MAIN")).toBe("jee");
    expect(resolveSparkEngineExam("neet")).toBe("neet");
    expect(resolveSparkEngineExam("neet-ug")).toBe("neet");
    expect(isSparkEngineExam("jee")).toBe(true);
    expect(isSparkEngineExam("neet")).toBe(true);
  });

  it("rejects non-JEE/NEET exams from Spark Engine", () => {
    for (const other of [
      "upsc",
      "gate",
      "cat",
      "clat",
      "ssc",
      "cuet",
      "bitsat",
      "nda",
      "ca",
      "custom",
      "other",
      null,
      undefined,
    ]) {
      expect(resolveSparkEngineExam(other)).toBeNull();
      expect(isSparkEngineExam(other)).toBe(false);
    }
  });
});

describe("isSubjectAllowedForExam & fetchSkoreQuestions", () => {
  it("strictly allows only PCM for JEE and only PCB for NEET", () => {
    expect(isSubjectAllowedForExam("physics", "JEE_MAIN")).toBe(true);
    expect(isSubjectAllowedForExam("chemistry", "JEE_MAIN")).toBe(true);
    expect(isSubjectAllowedForExam("mathematics", "JEE_MAIN")).toBe(true);
    expect(isSubjectAllowedForExam("biology", "JEE_MAIN")).toBe(false);
    expect(isSubjectAllowedForExam("botany", "JEE_MAIN")).toBe(false);
    expect(isSubjectAllowedForExam("zoology", "JEE_MAIN")).toBe(false);

    expect(isSubjectAllowedForExam("physics", "NEET")).toBe(true);
    expect(isSubjectAllowedForExam("chemistry", "NEET")).toBe(true);
    expect(isSubjectAllowedForExam("biology", "NEET")).toBe(true);
    expect(isSubjectAllowedForExam("botany", "NEET")).toBe(true);
    expect(isSubjectAllowedForExam("zoology", "NEET")).toBe(true);
    expect(isSubjectAllowedForExam("mathematics", "NEET")).toBe(false);
  });

  it("never returns Biology questions for JEE_MAIN or Mathematics questions for NEET", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    try {
      const jeeRes = await fetchSkoreQuestions({ exam: "JEE_MAIN", top_k: 50 });
      expect(jeeRes.hits.length).toBeGreaterThan(0);
      for (const hit of jeeRes.hits) {
        const subj = hit.question.subject.toLowerCase();
        expect(["physics", "chemistry", "mathematics"]).toContain(subj);
        expect(subj).not.toBe("biology");
      }

      const neetRes = await fetchSkoreQuestions({ exam: "NEET", top_k: 50 });
      expect(neetRes.hits.length).toBeGreaterThan(0);
      for (const hit of neetRes.hits) {
        const subj = hit.question.subject.toLowerCase();
        expect(["physics", "chemistry", "biology", "botany", "zoology"]).toContain(subj);
        expect(subj).not.toBe("mathematics");
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
