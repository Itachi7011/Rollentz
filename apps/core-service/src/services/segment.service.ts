import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";
import type { CreateSegmentInput } from "@rollentz/shared";

export async function listSegments(projectId: string) {
  return prisma.segment.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } });
}

export async function createSegment(projectId: string, input: CreateSegmentInput) {
  return prisma.segment.create({
    data: { projectId, name: input.name, description: input.description, rules: input.rules },
  });
}

export async function updateSegment(segmentId: string, input: Partial<CreateSegmentInput>) {
  return prisma.segment.update({ where: { id: segmentId }, data: input as any });
}

export async function deleteSegment(segmentId: string) {
  const inUse = await prisma.targetingRule.findFirst({ where: { segmentId } });
  if (inUse) {
    throw new AppError(
      "This segment is used by one or more targeting rules. Remove those rules first.",
      409,
      "SEGMENT_IN_USE",
    );
  }
  await prisma.segment.delete({ where: { id: segmentId } });
}
