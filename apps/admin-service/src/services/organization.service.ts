import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";
import type { PaginationInput } from "@rollentz/shared";

export async function listOrganizations(input: PaginationInput) {
  const where: any = input.search
    ? { OR: [{ name: { contains: input.search, mode: "insensitive" } }, { slug: { contains: input.search, mode: "insensitive" } }] }
    : {};

  const [organizations, total] = await Promise.all([
    prisma.organization.findMany({
      where,
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { memberships: true, projects: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.organization.count({ where }),
  ]);

  return { organizations, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
}

export async function getOrganization(organizationId: string) {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      subscription: { include: { plan: true } },
      memberships: { include: { user: { select: { id: true, name: true, email: true } } } },
      projects: { select: { id: true, name: true, slug: true, createdAt: true } },
    },
  });
  if (!organization) throw new AppError("Organization not found", 404, "ORG_NOT_FOUND");
  return organization;
}

export async function updateOrganizationPlan(organizationId: string, planTier: string, adminId: string) {
  const plan = await prisma.plan.findUnique({ where: { tier: planTier as any } });
  if (!plan) throw new AppError("Plan tier not found — has the database been seeded?", 404, "PLAN_NOT_FOUND");

  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { organizationId },
      create: { organizationId, planId: plan.id, status: "ACTIVE" },
      update: { planId: plan.id, status: "ACTIVE" },
    }),
    prisma.auditLog.create({
      data: {
        userId: adminId,
        organizationId,
        action: "UPDATE",
        entityType: "Subscription",
        metadata: { newPlanTier: planTier },
      },
    }),
  ]);
}
