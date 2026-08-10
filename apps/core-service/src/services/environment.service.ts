import { prisma } from "@rollentz/db";
import { assertUnderLimit } from "../lib/planLimits";
import { AppError } from "../middleware/errorHandler";
import type { CreateEnvironmentInput } from "@rollentz/shared";

export async function listEnvironments(projectId: string) {
  return prisma.environment.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } });
}

export async function createEnvironment(projectId: string, organizationId: string, input: CreateEnvironmentInput) {
  const currentCount = await prisma.environment.count({ where: { projectId } });
  await assertUnderLimit(organizationId, "maxEnvironmentsPerProject", currentCount, "environments per project");

  const existing = await prisma.environment.findUnique({
    where: { projectId_key: { projectId, key: input.key } },
  });
  if (existing) throw new AppError("An environment with this key already exists", 409, "ENV_KEY_TAKEN");

  return prisma.environment.create({
    data: { projectId, name: input.name, key: input.key, type: input.type },
  });
}

export async function deleteEnvironment(environmentId: string) {
  await prisma.environment.delete({ where: { id: environmentId } });
}
