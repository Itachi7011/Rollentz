import { prisma } from "@rollentz/db";
import { assertUnderLimit } from "../lib/planLimits";
import { AppError } from "../middleware/errorHandler";
import type { CreateProjectInput } from "@rollentz/shared";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);
}

export async function listProjects(organizationId: string) {
  return prisma.project.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { environments: true, flags: true } } },
  });
}

export async function createProject(organizationId: string, input: CreateProjectInput) {
  const currentCount = await prisma.project.count({ where: { organizationId } });
  await assertUnderLimit(organizationId, "maxProjects", currentCount, "projects");

  const baseSlug = slugify(input.name) || "project";
  let slug = baseSlug;
  let suffix = 0;
  while (await prisma.project.findUnique({ where: { organizationId_slug: { organizationId, slug } } })) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const project = await prisma.project.create({
    data: { organizationId, name: input.name, description: input.description, slug },
  });

  // Every project gets a "development" environment out of the box so
  // there's something to test against immediately.
  await prisma.environment.create({
    data: { projectId: project.id, name: "Development", key: "development", type: "DEVELOPMENT" },
  });

  return project;
}

export async function getProject(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { environments: true, _count: { select: { flags: true, segments: true, experiments: true } } },
  });

  if (!project) throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
  return project;
}

export async function deleteProject(projectId: string) {
  await prisma.project.delete({ where: { id: projectId } });
}
