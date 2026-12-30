import { describe, expect, it } from "vitest";
import {
  buildDearManScript,
  evaluateFactVsDistortion,
  REALITY_ANCHOR_STEPS,
} from "../cbt-exercises.js";

describe("CBT & boundary exercises", () => {
  it("builds a calm DEAR MAN boundary script from structured inputs", () => {
    const script = buildDearManScript({
      describeFact: "plans were changed last minute three times this month",
      expressFeeling: "stressed and disrespected",
      assertNeed: "24 hours notice before rescheduling",
      reinforceOutcome: "we can both enjoy our time without last-minute friction",
    });

    expect(script).toContain("24 hours notice");
    expect(script).toContain("stressed and disrespected");
    expect(script.length).toBeGreaterThan(60);
  });

  it("evaluates fact vs self-doubt distortion check", () => {
    const result = evaluateFactVsDistortion({
      whatHappened: "They shouted and slammed the door when I asked about the budget.",
      selfDoubtThought: "Maybe I am overreacting and too sensitive.",
    });

    expect(result.groundingPrompt).toMatch(/observable/i);
    expect(result.reframe).toMatch(/boundary|facts/i);
  });

  it("provides Reality Anchor grounding steps", () => {
    expect(REALITY_ANCHOR_STEPS.length).toBeGreaterThanOrEqual(4);
  });
});
