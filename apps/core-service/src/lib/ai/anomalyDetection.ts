import { withAIFallback } from "./openaiClient";

export interface AnomalyCheckInput {
  flagKey: string;
  // Evaluation counts for the last N equal time buckets (e.g. last 24 hourly buckets), oldest first.
  recentCounts: number[];
}

export interface AnomalyResult {
  isAnomalous: boolean;
  summary: string;
  source: "ai" | "fallback";
}

function mean(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
}

function stdDev(nums: number[], avg: number): number {
  const variance = mean(nums.map((n) => (n - avg) ** 2));
  return Math.sqrt(variance);
}

// Simple z-score check: flag the latest bucket if it's more than 3 standard
// deviations away from the trailing mean. Crude but has zero dependency on
// an external model and catches the cases that matter most — a sudden
// traffic drop (likely a broken integration) or spike (likely a bot/incident).
function statisticalAnomalyCheck(input: AnomalyCheckInput): AnomalyResult {
  if (input.recentCounts.length < 5) {
    return { isAnomalous: false, summary: "Not enough historical data yet to detect anomalies.", source: "fallback" };
  }

  const history = input.recentCounts.slice(0, -1);
  const latest = input.recentCounts[input.recentCounts.length - 1];
  const avg = mean(history);
  const sd = stdDev(history, avg);

  if (sd === 0) {
    return { isAnomalous: false, summary: "Traffic has been perfectly steady.", source: "fallback" };
  }

  const zScore = (latest - avg) / sd;

  if (zScore <= -3) {
    return {
      isAnomalous: true,
      summary: `Evaluation volume for "${input.flagKey}" dropped sharply (${latest} vs. an average of ${Math.round(avg)}) — worth checking your SDK integration.`,
      source: "fallback",
    };
  }
  if (zScore >= 3) {
    return {
      isAnomalous: true,
      summary: `Evaluation volume for "${input.flagKey}" spiked unusually (${latest} vs. an average of ${Math.round(avg)}).`,
      source: "fallback",
    };
  }

  return { isAnomalous: false, summary: "Traffic looks within the normal range.", source: "fallback" };
}

export async function checkForAnomalies(input: AnomalyCheckInput): Promise<AnomalyResult> {
  return withAIFallback(
    async (client) => {
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              'You detect anomalies in feature flag evaluation traffic. Respond with ONLY JSON: {"isAnomalous": boolean, "summary": string (max 200 chars)}.',
          },
          { role: "user", content: JSON.stringify(input) },
        ],
        temperature: 0.1,
        max_tokens: 120,
      });

      const raw = completion.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());

      if (typeof parsed.isAnomalous !== "boolean" || typeof parsed.summary !== "string") {
        throw new Error("Malformed AI response shape");
      }

      return { isAnomalous: parsed.isAnomalous, summary: parsed.summary, source: "ai" as const };
    },
    () => statisticalAnomalyCheck(input),
  );
}
