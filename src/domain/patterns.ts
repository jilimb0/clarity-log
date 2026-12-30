export type PatternTier = "green" | "yellow" | "red";

export interface CommunicationPattern {
  id: string;
  label: string;
  tier: PatternTier;
  description: string;
}

export const PATTERN_CATALOG: readonly CommunicationPattern[] = [
  {
    id: "healthy-repair",
    label: "Accountability & Repair",
    tier: "green",
    description: "Owned a mistake without deflecting and adjusted behavior.",
  },
  {
    id: "respects-boundaries",
    label: "Respects Boundaries",
    tier: "green",
    description: 'Accepted "no" or a personal limit calmly without guilt-tripping.',
  },
  {
    id: "mixed-signals",
    label: "Hot-and-Cold / Mixed Signals",
    tier: "yellow",
    description: "Sudden warmth followed by unexplained withdrawal or coldness.",
  },
  {
    id: "moving-goalposts",
    label: "Moving Goalposts",
    tier: "yellow",
    description: "Expectations shift immediately after you meet what was asked.",
  },
  {
    id: "gaslighting-denial",
    label: 'Reality Denial / "Never Happened"',
    tier: "red",
    description: "Flatly denying verifiable words, promises, or events to make you doubt memory.",
  },
  {
    id: "minimizing-feelings",
    label: 'Minimizing ("Too Sensitive")',
    tier: "red",
    description: 'Dismissing legitimate hurt as "crazy", "dramatic", or "overreacting".',
  },
  {
    id: "darvo-blame-shift",
    label: "DARVO / Blame-Shifting",
    tier: "red",
    description: "Reversing victim and offender when you raise a calm concern.",
  },
  {
    id: "silent-treatment",
    label: "Punitive Silent Treatment",
    tier: "red",
    description:
      "Withholding all communication as punishment rather than taking a stated cool-off.",
  },
];

export interface RealityEntry {
  id: string;
  createdAt: string;
  facts: string;
  feeling: string;
  tags: string[];
  intensity: 1 | 2 | 3 | 4 | 5;
}

export interface RepetitionAlert {
  patternId: string;
  label: string;
  tier: PatternTier;
  count: number;
  message: string;
}

export interface PatternInsights {
  totalLast30Days: number;
  tierCounts: Record<PatternTier, number>;
  repetitionAlerts: RepetitionAlert[];
}

const THIRTY_DAYS_MS = 30 * 86_400_000;
const REPETITION_THRESHOLD = 3;

export function analyzeCommunicationPatterns(
  entries: readonly RealityEntry[],
  nowMs = Date.now(),
): PatternInsights {
  const cutoff = nowMs - THIRTY_DAYS_MS;
  const recent = entries.filter((entry) => {
    const ts = Date.parse(entry.createdAt);
    return Number.isFinite(ts) && ts >= cutoff;
  });

  const tierCounts: Record<PatternTier, number> = { green: 0, yellow: 0, red: 0 };
  const tagCounts = new Map<string, number>();
  const catalogById = new Map(PATTERN_CATALOG.map((p) => [p.id, p]));

  for (const entry of recent) {
    let entryHasRed = false;
    let entryHasYellow = false;
    let entryHasGreen = false;

    for (const tag of entry.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      const pattern = catalogById.get(tag);
      if (pattern?.tier === "red") entryHasRed = true;
      else if (pattern?.tier === "yellow") entryHasYellow = true;
      else if (pattern?.tier === "green") entryHasGreen = true;
    }

    if (entryHasRed) tierCounts.red += 1;
    else if (entryHasYellow) tierCounts.yellow += 1;
    else if (entryHasGreen) tierCounts.green += 1;
  }

  const repetitionAlerts: RepetitionAlert[] = [];
  for (const [patternId, count] of tagCounts.entries()) {
    const pattern = catalogById.get(patternId);
    if (!pattern || pattern.tier === "green") continue;
    if (count >= REPETITION_THRESHOLD) {
      repetitionAlerts.push({
        patternId,
        label: pattern.label,
        tier: pattern.tier,
        count,
        message: `"${pattern.label}" appeared ${count} times in the last 30 days.`,
      });
    }
  }

  repetitionAlerts.sort((a, b) => b.count - a.count);

  return {
    totalLast30Days: recent.length,
    tierCounts,
    repetitionAlerts,
  };
}
