import { prisma } from "@rollentz/db";
import { resolveRange, type BucketUnit } from "../lib/dateRange";

interface TimeseriesRow {
  bucket: Date;
  count: bigint;
}

interface SubscriptionWithPlan {
  plan: { tier: string; priceMonthlyCents: number };
}

// bucketUnit always comes from resolveRange()'s fixed internal set
// ('hour' | 'day' | 'month'), never from raw user input, so it's safe to
// interpolate directly into the SQL string here. Dates are still passed as
// proper parameterized placeholders via $queryRawUnsafe's positional args.
async function timeseriesQuery(table: string, bucketUnit: BucketUnit, start: Date, end: Date): Promise<TimeseriesRow[]> {
  const sql = `
    SELECT date_trunc('${bucketUnit}', "createdAt") AS bucket, COUNT(*)::bigint AS count
    FROM "${table}"
    WHERE "createdAt" >= $1 AND "createdAt" <= $2
    GROUP BY bucket
    ORDER BY bucket ASC
  `;
  const rows = await prisma.$queryRawUnsafe(sql, start, end);
  return rows as TimeseriesRow[];
}

export async function getOverview() {
  const [totalUsers, activeUsers, blockedUsers, totalOrganizations, totalProjects, totalFlags, totalExperiments, activeSubscriptions] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { status: "BLOCKED" } }),
      prisma.organization.count(),
      prisma.project.count(),
      prisma.featureFlag.count(),
      prisma.experiment.count(),
      prisma.subscription.findMany({ where: { status: "ACTIVE" }, include: { plan: true } }) as Promise<SubscriptionWithPlan[]>,
    ]);

  const mrrCents = activeSubscriptions.reduce((sum: number, sub: SubscriptionWithPlan) => sum + sub.plan.priceMonthlyCents, 0);

  const evaluationsLast30Days = await prisma.evaluationEvent.count({
    where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
  });

  return {
    totalUsers,
    activeUsers,
    blockedUsers,
    totalOrganizations,
    totalProjects,
    totalFlags,
    totalExperiments,
    activeSubscriptionCount: activeSubscriptions.length,
    mrrCents,
    evaluationsLast30Days,
  };
}

function formatRows(rows: TimeseriesRow[]) {
  return rows.map((r) => ({ bucket: r.bucket, count: Number(r.count) }));
}

export async function getSignupTimeseries(range: string, from?: Date, to?: Date) {
  const { from: start, to: end, bucket } = resolveRange(range, from, to);
  return formatRows(await timeseriesQuery("User", bucket, start, end));
}

export async function getEvaluationTimeseries(range: string, from?: Date, to?: Date) {
  const { from: start, to: end, bucket } = resolveRange(range, from, to);
  return formatRows(await timeseriesQuery("EvaluationEvent", bucket, start, end));
}

export async function getOrgGrowthTimeseries(range: string, from?: Date, to?: Date) {
  const { from: start, to: end, bucket } = resolveRange(range, from, to);
  return formatRows(await timeseriesQuery("Organization", bucket, start, end));
}

export async function getRevenueByPlan() {
  const subscriptions = (await prisma.subscription.findMany({
    where: { status: "ACTIVE" },
    include: { plan: true },
  })) as SubscriptionWithPlan[];

  const byTier = new Map<string, { tier: string; count: number; mrrCents: number }>();
  for (const sub of subscriptions) {
    const existing = byTier.get(sub.plan.tier) ?? { tier: sub.plan.tier, count: 0, mrrCents: 0 };
    existing.count += 1;
    existing.mrrCents += sub.plan.priceMonthlyCents;
    byTier.set(sub.plan.tier, existing);
  }

  return Array.from(byTier.values());
}
