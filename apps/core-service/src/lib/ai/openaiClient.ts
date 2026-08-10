import OpenAI from "openai";
import { env, isAIConfigured } from "../../config/env";

let client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI | null {
  if (!isAIConfigured) return null;
  if (!client) client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return client;
}

/**
 * Runs `useAI` if OpenAI is configured; otherwise (or on ANY failure —
 * timeout, rate limit, malformed response, network error) silently falls
 * back to `fallback`. Callers never see an error and never need to branch on
 * whether AI is available — this is the single choke point that guarantees
 * that promise.
 */
export async function withAIFallback<T>(useAI: (client: OpenAI) => Promise<T>, fallback: () => T): Promise<T> {
  const client = getOpenAIClient();
  if (!client) return fallback();

  try {
    return await useAI(client);
  } catch (err) {
    console.error("[ai] OpenAI call failed, using deterministic fallback:", (err as Error)?.message);
    return fallback();
  }
}
