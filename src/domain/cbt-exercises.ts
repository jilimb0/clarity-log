export interface DearManInput {
  describeFact: string;
  expressFeeling: string;
  assertNeed: string;
  reinforceOutcome: string;
}

export function buildDearManScript(input: DearManInput): string {
  const fact = input.describeFact.trim();
  const feeling = input.expressFeeling.trim();
  const need = input.assertNeed.trim();
  const outcome = input.reinforceOutcome.trim();

  return [
    `When ${fact},`,
    `I feel ${feeling}.`,
    `What I need going forward is ${need}.`,
    `That way, ${outcome}.`,
  ].join(" ");
}

export interface FactDistortionInput {
  whatHappened: string;
  selfDoubtThought: string;
}

export interface FactDistortionResult {
  observableFacts: string;
  groundingPrompt: string;
  reframe: string;
}

export function evaluateFactVsDistortion(input: FactDistortionInput): FactDistortionResult {
  return {
    observableFacts: input.whatHappened.trim(),
    groundingPrompt:
      "Separate observable facts (what a camera/microphone would record) from self-doubt.",
    reframe:
      'Having a reaction to crossed boundaries is normal data—stick to the recorded facts rather than debating whether you are "too sensitive".',
  };
}

export const REALITY_ANCHOR_STEPS: readonly string[] = [
  "1. Name 3 physical objects you can see right now to exit fight-or-flight.",
  "2. Write down the exact quote or action within 10 minutes before memory blurs.",
  '3. Ask: "If a close friend told me this happened to them, what would I see?"',
  "4. Decide one small boundary for the next 24 hours (e.g., end circular debates after 1 restatement).",
];
