import { prisma } from "@rollentz/db";
import { suggestRolloutPercentage } from "../lib/ai/rolloutSuggestion";
import { checkForAnomalies } from "../lib/ai/anomalyDetection";
import { AppError } from "../middleware/errorHandler";

async function loadFlagConfig(flagId: string, environmentId: string) {
  const flag = await prisma.featureFlag.findUnique({ where: { id: flagId } });
  const config = await prisma.flagEnvironmentConfig.findUnique({
    where: { flagId_environmentId: { flagId, environmentId } },
  });

  if (!flag || !config) throw new AppError("Flag or environment config not found", 404, "CONFIG_NOT_FOUND");
  return { flag, config };
}

export async function getRolloutSuggestion(flagId: string, environmentId: string) {
  const { flag, config } = await loadFlagConfig(flagId, environmentId);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentEvaluationCount = await prisma.evaluationEvent.count({
    where: { environmentId, flagKey: flag.key, createdAt: { gte: since } },
  });

  // Days since the flag was created — a proxy for "days since enabled" since
  // exact enable timestamps aren't tracked per-toggle in this schema version.
  const daysSinceEnabled = Math.floor((Date.now() - flag.createdAt.getTime()) / (24 * 60 * 60 * 1000));

  return suggestRolloutPercentage({
    flagName: flag.name,
    currentRolloutPercentage: config.rolloutPercentage,
    daysSinceEnabled,
    recentEvaluationCount,
    recentErrorRate: null, // customer-reported error rates aren't wired up yet
  });
}

export async function getAnomalyCheck(flagId: string, environmentId: string) {
  const { flag } = await loadFlagConfig(flagId, environmentId);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const events = await prisma.evaluationEvent.findMany({
    where: { environmentId, flagKey: flag.key, createdAt: { gte: since } },
    select: { createdAt: true },
  });

  // Bucket into 24 hourly counts, oldest first.
  const buckets = new Array(24).fill(0);
  const now = Date.now();
  for (const event of events) {
    const hoursAgo = Math.floor((now - event.createdAt.getTime()) / (60 * 60 * 1000));
    const index = 23 - hoursAgo;
    if (index >= 0 && index < 24) buckets[index] += 1;
  }

  return checkForAnomalies({ flagKey: flag.key, recentCounts: buckets });
}
