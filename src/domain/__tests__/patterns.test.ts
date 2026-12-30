import { describe, expect, it } from "vitest";
import { analyzeCommunicationPatterns, PATTERN_CATALOG, type RealityEntry } from "../patterns.js";

function makeEntry(
  id: string,
  daysAgo: number,
  tags: string[],
  facts = "Sample facts",
): RealityEntry {
  const date = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  return {
    id,
    createdAt: date,
    facts,
    feeling: "Unsettled",
    tags,
    intensity: 3,
  };
}

describe("communication pattern catalog & analyzer", () => {
  it("includes green, yellow, and red communication patterns", () => {
    const tiers = new Set(PATTERN_CATALOG.map((p) => p.tier));
    expect(tiers).toEqual(new Set(["green", "yellow", "red"]));
  });

  it("computes 30-day green/yellow/red ratios and flags repeated red patterns", () => {
    const entries: RealityEntry[] = [
      makeEntry("1", 2, ["darvo-blame-shift"]),
      makeEntry("2", 5, ["darvo-blame-shift"]),
      makeEntry("3", 8, ["darvo-blame-shift"]),
      makeEntry("4", 12, ["healthy-repair"]),
      makeEntry("5", 45, ["silent-treatment"]), // outside 30-day window
    ];

    const insights = analyzeCommunicationPatterns(entries);
    expect(insights.totalLast30Days).toBe(4);
    expect(insights.tierCounts.red).toBe(3);
    expect(insights.tierCounts.green).toBe(1);
    expect(insights.repetitionAlerts.length).toBeGreaterThanOrEqual(1);
    expect(insights.repetitionAlerts[0]?.patternId).toBe("darvo-blame-shift");
    expect(insights.repetitionAlerts[0]?.count).toBe(3);
  });
});
