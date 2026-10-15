import { describe, expect, it } from "vitest";
import { focusSections, moveFocusSection, normalizeFocusLayout } from "@/lib/focus-layout";

describe("Focus customization", () => {
  it("keeps every optional section exactly once when restoring saved ordering", () => {
    const result = normalizeFocusLayout({ order: ["support", "support", "unknown"] });
    expect(result.order).toEqual(["support", "plan", "room", "social", "insights", "countdown"]);
    expect(result.order.length).toBe(focusSections.length);
  });
  it("allows support, countdown and insights to be hidden", () => {
    expect(normalizeFocusLayout({ hidden: ["support", "countdown", "insights", "timer"] }).hidden).toEqual(["support", "countdown", "insights"]);
  });
  it("moves a selected section one position without losing others", () => {
    const result = moveFocusSection(normalizeFocusLayout(null), "support", -1);
    expect(result.order).toEqual(["plan", "room", "social", "insights", "support", "countdown"]);
  });
  it("does not move the first section above the start", () => {
    const layout = normalizeFocusLayout(null);
    expect(moveFocusSection(layout, "plan", -1)).toEqual(layout);
  });
});