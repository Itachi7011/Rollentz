import { prisma } from "@rollentz/db";
import { DEFAULT_PLAN_LIMITS } from "@rollentz/shared";
import { AppError } from "../middleware/errorHandler";

type LimitKey =
  | "maxProjects"
  | "maxEnvironmentsPerProject"
  | "maxFlagsPerProject"
  | "maxSeats"
  | "maxMonthlyEvaluations"
  | "maxExperiments";

async function getEffectiveLimits(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true },
  });

  // No subscription row (e.g. plans weren't seeded yet) — degrade to FREE
  // limits rather than either blocking everything or allowing everything.
  if (!subscription || subscription.status !== "ACTIVE") {
    return DEFAULT_PLAN_LIMITS.FREE;
  }

  return {
    maxProjects: subscription.plan.maxProjects,
    maxEnvironmentsPerProject: subscription.plan.maxEnvironmentsPerProject,
    maxFlagsPerProject: subscription.plan.maxFlagsPerProject,
    maxSeats: subscription.plan.maxSeats,
    maxMonthlyEvaluations: subscription.plan.maxMonthlyEvaluations,
    maxExperiments: subscription.plan.maxExperiments,
  };
}

export async function assertUnderLimit(
  organizationId: string,
  limitKey: LimitKey,
  currentCount: number,
  friendlyName: string,
) {
  const limits = await getEffectiveLimits(organizationId);
  const max = limits[limitKey];

  if (currentCount >= max) {
    throw new AppError(
      `You've reached your plan's limit of ${max} ${friendlyName}. Upgrade your plan to add more.`,
      403,
      "PLAN_LIMIT_REACHED",
    );
  }
}
