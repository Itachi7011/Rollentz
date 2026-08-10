import { prisma } from "@rollentz/db";
import { assertUnderLimit } from "../lib/planLimits";
import { AppError } from "../middleware/errorHandler";
import type {
  CreateFlagInput,
  UpdateFlagInput,
  UpdateFlagEnvironmentConfigInput,
  CreateTargetingRuleInput,
} from "@rollentz/shared";

export async function listFlags(projectId: string) {
  return prisma.featureFlag.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: { environmentConfigs: { select: { environmentId: true, enabled: true, rolloutPercentage: true } } },
  });
}

export async function createFlag(projectId: string, organizationId: string, input: CreateFlagInput) {
  const currentCount = await prisma.featureFlag.count({ where: { projectId } });
  await assertUnderLimit(organizationId, "maxFlagsPerProject", currentCount, "flags per project");

  const existing = await prisma.featureFlag.findUnique({
    where: { projectId_key: { projectId, key: input.key } },
  });
  if (existing) throw new AppError("A flag with this key already exists in this project", 409, "FLAG_KEY_TAKEN");

  const environments = await prisma.environment.findMany({ where: { projectId }, select: { id: true } });

  const defaultVariationId = input.variations[0].id;
  const offVariationId = input.variations[input.variations.length - 1].id;

  const flag = await prisma.featureFlag.create({
    data: {
      projectId,
      key: input.key,
      name: input.name,
      description: input.description,
      type: input.type,
      variations: input.variations,
      environmentConfigs: {
        create: environments.map((env: { id: string }) => ({
          environmentId: env.id,
          enabled: false,
          defaultVariationId,
          offVariationId,
          rolloutPercentage: 0,
        })),
      },
    },
    include: { environmentConfigs: true },
  });

  return flag;
}

export async function getFlag(flagId: string) {
  const flag = await prisma.featureFlag.findUnique({
    where: { id: flagId },
    include: {
      environmentConfigs: {
        include: { rules: { orderBy: { priority: "asc" } }, environment: { select: { key: true, name: true } } },
      },
    },
  });
  if (!flag) throw new AppError("Flag not found", 404, "FLAG_NOT_FOUND");
  return flag;
}

export async function updateFlag(flagId: string, input: UpdateFlagInput) {
  return prisma.featureFlag.update({ where: { id: flagId }, data: input });
}

export async function deleteFlag(flagId: string) {
  await prisma.featureFlag.delete({ where: { id: flagId } });
}

export async function updateFlagEnvironmentConfig(
  flagId: string,
  environmentId: string,
  input: UpdateFlagEnvironmentConfigInput,
) {
  const config = await prisma.flagEnvironmentConfig.findUnique({
    where: { flagId_environmentId: { flagId, environmentId } },
  });
  if (!config) throw new AppError("Flag is not configured for this environment", 404, "CONFIG_NOT_FOUND");

  return prisma.flagEnvironmentConfig.update({
    where: { id: config.id },
    data: input,
  });
}

export async function addTargetingRule(
  flagId: string,
  environmentId: string,
  input: CreateTargetingRuleInput,
) {
  const config = await prisma.flagEnvironmentConfig.findUnique({
    where: { flagId_environmentId: { flagId, environmentId } },
  });
  if (!config) throw new AppError("Flag is not configured for this environment", 404, "CONFIG_NOT_FOUND");

  return prisma.targetingRule.create({
    data: { flagEnvironmentConfigId: config.id, ...input },
  });
}

export async function deleteTargetingRule(ruleId: string) {
  await prisma.targetingRule.delete({ where: { id: ruleId } });
}
