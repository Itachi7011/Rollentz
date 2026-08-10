import { prisma } from "@rollentz/db";
import { bucketOf } from "../lib/targeting";
import { assertUnderLimit } from "../lib/planLimits";
import { AppError } from "../middleware/errorHandler";
import type { CreateExperimentInput, CreateGoalInput } from "@rollentz/shared";

export async function listExperiments(projectId: string) {
  return prisma.experiment.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: { flag: { select: { key: true, name: true, variations: true } }, goals: true },
  });
}

export async function createExperiment(projectId: string, organizationId: string, input: CreateExperimentInput) {
  const currentCount = await prisma.experiment.count({ where: { projectId } });
  await assertUnderLimit(organizationId, "maxExperiments", currentCount, "experiments");

  return prisma.experiment.create({
    data: {
      projectId,
      flagId: input.flagId,
      name: input.name,
      hypothesis: input.hypothesis,
      trafficAllocation: input.trafficAllocation,
    },
  });
}

export async function getExperiment(experimentId: string) {
  const experiment = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: {
      flag: { select: { key: true, name: true, variations: true } },
      goals: true,
    },
  });
  if (!experiment) throw new AppError("Experiment not found", 404, "EXPERIMENT_NOT_FOUND");
  return experiment;
}

export async function addGoal(experimentId: string, input: CreateGoalInput) {
  if (input.isPrimary) {
    await prisma.experimentGoal.updateMany({ where: { experimentId }, data: { isPrimary: false } });
  }
  return prisma.experimentGoal.create({ data: { experimentId, ...input } });
}

export async function updateExperimentStatus(experimentId: string, status: string) {
  const data: Record<string, unknown> = { status };
  if (status === "RUNNING") data.startedAt = new Date();
  if (status === "COMPLETED" || status === "ARCHIVED") data.endedAt = new Date();

  return prisma.experiment.update({ where: { id: experimentId }, data });
}

/**
 * Deterministically assigns an end-user to a variation of the experiment's
 * flag, honoring trafficAllocation (users outside the allocation aren't
 * part of the experiment at all — they fall through to the flag's normal
 * targeting rules instead). Assignment is sticky: the same externalUserId
 * always gets the same variation for a given experiment.
 */
export async function assignVariation(experimentId: string, externalUserId: string) {
  const experiment = await prisma.experiment.findUnique({
    where: { id: experimentId },
    include: { flag: { select: { variations: true } } },
  });
  if (!experiment) throw new AppError("Experiment not found", 404, "EXPERIMENT_NOT_FOUND");
  if (experiment.status !== "RUNNING") {
    throw new AppError("Experiment is not currently running", 400, "EXPERIMENT_NOT_RUNNING");
  }

  const existing = await prisma.experimentAssignment.findUnique({
    where: { experimentId_externalUserId: { experimentId, externalUserId } },
  });
  if (existing) return existing;

  const allocationBucket = bucketOf(externalUserId, `experiment:${experimentId}:allocation`);
  if (allocationBucket >= experiment.trafficAllocation) {
    return null; // not part of the experiment
  }

  const variations = experiment.flag.variations as Array<{ id: string }>;
  const variationBucket = bucketOf(externalUserId, `experiment:${experimentId}:variation`);
  const variationIndex = variationBucket % variations.length;
  const variationId = variations[variationIndex].id;

  return prisma.experimentAssignment.create({
    data: { experimentId, externalUserId, variationId },
  });
}

export async function trackConversion(experimentId: string, eventKey: string, externalUserId: string, value?: number) {
  const goal = await prisma.experimentGoal.findFirst({ where: { experimentId, eventKey } });
  if (!goal) return; // silently ignore unknown goal keys — never break the customer's app over a typo

  const assignment = await prisma.experimentAssignment.findUnique({
    where: { experimentId_externalUserId: { experimentId, externalUserId } },
  });
  if (!assignment) return; // user isn't part of this experiment

  await prisma.conversionEvent.create({
    data: { goalId: goal.id, assignmentId: assignment.id, value },
  });
}

export async function getResults(experimentId: string) {
  const experiment = await getExperiment(experimentId);
  const variations = experiment.flag.variations as Array<{ id: string; name: string }>;

  const assignments: Array<{ variationId: string; _count: { _all: number } }> = await prisma.experimentAssignment.groupBy({
    by: ["variationId"],
    where: { experimentId },
    _count: { _all: true },
  });

  const results = await Promise.all(
    variations.map(async (variation) => {
      const assignmentCount = assignments.find((a) => a.variationId === variation.id)?._count._all ?? 0;

      const goalResults = await Promise.all(
        experiment.goals.map(async (goal: { id: string; name: string; isPrimary: boolean }) => {
          const conversionCount = await prisma.conversionEvent.count({
            where: { goalId: goal.id, assignment: { variationId: variation.id } },
          });

          return {
            goalId: goal.id,
            goalName: goal.name,
            isPrimary: goal.isPrimary,
            conversionCount,
            conversionRate: assignmentCount > 0 ? conversionCount / assignmentCount : 0,
          };
        }),
      );

      return { variationId: variation.id, variationName: variation.name, assignmentCount, goals: goalResults };
    }),
  );

  return { experimentId, status: experiment.status, variations: results };
}
