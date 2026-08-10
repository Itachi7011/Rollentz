import { prisma } from "@rollentz/db";

export async function getFlagStats(environmentId: string, flagKey: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const events = await prisma.evaluationEvent.findMany({
    where: { environmentId, flagKey, createdAt: { gte: since } },
    select: { createdAt: true, reason: true, servedVariation: true },
  });

  const hourlyBuckets: { hour: string; count: number }[] = [];
  const now = new Date();
  for (let i = 23; i >= 0; i--) {
    const bucketStart = new Date(now.getTime() - i * 60 * 60 * 1000);
    hourlyBuckets.push({ hour: bucketStart.toISOString().slice(11, 16), count: 0 });
  }

  const reasonCounts: Record<string, number> = {};
  const variationCounts: Record<string, number> = {};

  for (const event of events) {
    const hoursAgo = Math.floor((now.getTime() - event.createdAt.getTime()) / (60 * 60 * 1000));
    const index = 23 - hoursAgo;
    if (index >= 0 && index < 24) hourlyBuckets[index].count += 1;

    reasonCounts[event.reason] = (reasonCounts[event.reason] ?? 0) + 1;
    variationCounts[event.servedVariation] = (variationCounts[event.servedVariation] ?? 0) + 1;
  }

  return {
    totalEvaluations: events.length,
    hourly: hourlyBuckets,
    byReason: Object.entries(reasonCounts).map(([reason, count]) => ({ reason, count })),
    byVariation: Object.entries(variationCounts).map(([variationId, count]) => ({ variationId, count })),
  };
}
