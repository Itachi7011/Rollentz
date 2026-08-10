import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";
import type { UpdatePlanInput } from "@rollentz/shared";

export async function listPlans() {
  return prisma.plan.findMany({ orderBy: { priceMonthlyCents: "asc" } });
}

export async function updatePlan(tier: string, input: UpdatePlanInput) {
  const plan = await prisma.plan.findUnique({ where: { tier: tier as any } });
  if (!plan) throw new AppError("Plan not found — has the database been seeded?", 404, "PLAN_NOT_FOUND");

  return prisma.plan.update({ where: { id: plan.id }, data: input });
}
