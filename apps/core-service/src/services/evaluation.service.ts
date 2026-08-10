import { prisma } from "@rollentz/db";
import { evaluateFlag } from "../lib/targeting";
import type { EvaluateFlagsInput } from "@rollentz/shared";

interface FlagResult {
  value: unknown;
  variationId: string;
  reason: string;
}

export async function evaluateFlagsForUser(environmentId: string, projectId: string, input: EvaluateFlagsInput) {
  const flags = await prisma.featureFlag.findMany({
    where: {
      projectId,
      status: "ACTIVE",
      ...(input.flagKeys && input.flagKeys.length > 0 ? { key: { in: input.flagKeys } } : {}),
    },
    include: {
      environmentConfigs: {
        where: { environmentId },
        include: { rules: { include: { segment: { select: { rules: true } } } } },
      },
    },
  });

  const results: Record<string, FlagResult> = {};
  const eventsToLog: { environmentId: string; flagKey: string; externalUserId: string; servedVariation: string; reason: string }[] = [];

  for (const flag of flags) {
    const config = flag.environmentConfigs[0];
    if (!config) continue; // flag not configured for this environment yet

    const evaluation = evaluateFlag(
      flag.key,
      config,
      config.rules as any,
      input.externalUserId,
      (input.attributes ?? {}) as Record<string, string | number | boolean>,
    );

    const variations = flag.variations as Array<{ id: string; name: string; value: unknown }>;
    const variation = variations.find((v) => v.id === evaluation.variationId);

    results[flag.key] = {
      value: variation?.value ?? null,
      variationId: evaluation.variationId,
      reason: evaluation.reason,
    };

    eventsToLog.push({
      environmentId,
      flagKey: flag.key,
      externalUserId: input.externalUserId,
      servedVariation: evaluation.variationId,
      reason: evaluation.reason,
    });
  }

  // Fire-and-forget analytics logging — must never slow down or fail the
  // evaluation response itself, which is on the hot path of the customer's app.
  if (eventsToLog.length > 0) {
    prisma.evaluationEvent.createMany({ data: eventsToLog }).catch((err: unknown) => {
      console.error("[core-service] Failed to log evaluation events:", err);
    });
  }

  return results;
}
