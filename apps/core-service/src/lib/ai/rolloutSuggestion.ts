import { withAIFallback } from "./openaiClient";

export interface RolloutSuggestionInput {
  flagName: string;
  currentRolloutPercentage: number;
  daysSinceEnabled: number;
  recentEvaluationCount: number;
  recentErrorRate: number | null; // 0-1, or null if the customer isn't reporting errors
}

export interface RolloutSuggestion {
  suggestedPercentage: number;
  reasoning: string;
  source: "ai" | "fallback";
}

// A fixed, safe ramp schedule — the same shape a careful engineer would
// follow by hand: slow start, faster once it's proven safe, always pausing
// (not advancing) if the error rate looks bad.
const RAMP_STEPS = [1, 5, 10, 25, 50, 75, 100];

function deterministicSuggestion(input: RolloutSuggestionInput): RolloutSuggestion {
  if (input.recentErrorRate != null && input.recentErrorRate > 0.02) {
    return {
      suggestedPercentage: Math.max(0, input.currentRolloutPercentage - 10),
      reasoning: `Recent error rate (${(input.recentErrorRate * 100).toFixed(1)}%) is above the 2% safety threshold — recommending a rollback rather than an increase until it's addressed.`,
      source: "fallback",
    };
  }

  if (input.recentEvaluationCount < 100) {
    return {
      suggestedPercentage: input.currentRolloutPercentage,
      reasoning: "Not enough recent traffic to confidently expand the rollout yet. Holding at the current percentage.",
      source: "fallback",
    };
  }

  const nextStep = RAMP_STEPS.find((step) => step > input.currentRolloutPercentage) ?? 100;
  // Don't advance faster than one ramp step per day of stable data.
  const suggested = input.daysSinceEnabled >= 1 ? nextStep : input.currentRolloutPercentage;

  return {
    suggestedPercentage: suggested,
    reasoning:
      suggested === input.currentRolloutPercentage
        ? "Flag was enabled too recently to expand further — recommending at least 24 hours of stable data before the next step."
        : `Error rate and traffic look healthy at ${input.currentRolloutPercentage}%. Recommending the next standard ramp step.`,
    source: "fallback",
  };
}

export async function suggestRolloutPercentage(input: RolloutSuggestionInput): Promise<RolloutSuggestion> {
  return withAIFallback(
    async (client) => {
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a release engineering assistant. Given feature flag rollout metrics, respond with ONLY a JSON object: {\"suggestedPercentage\": number (0-100), \"reasoning\": string (max 240 chars)}. Be conservative — never suggest jumping more than one standard ramp step (1,5,10,25,50,75,100) at once, and always recommend holding or rolling back if error rate exceeds 2%.",
          },
          { role: "user", content: JSON.stringify(input) },
        ],
        temperature: 0.2,
        max_tokens: 150,
      });

      const raw = completion.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());

      if (typeof parsed.suggestedPercentage !== "number" || typeof parsed.reasoning !== "string") {
        throw new Error("Malformed AI response shape");
      }

      return {
        suggestedPercentage: Math.max(0, Math.min(100, Math.round(parsed.suggestedPercentage))),
        reasoning: parsed.reasoning,
        source: "ai" as const,
      };
    },
    () => deterministicSuggestion(input),
  );
}
