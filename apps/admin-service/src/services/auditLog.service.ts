import { prisma } from "@rollentz/db";
import type { PaginationInput } from "@rollentz/shared";

export async function listAuditLogs(input: PaginationInput & { organizationId?: string; userId?: string }) {
  const where: any = {};
  if (input.organizationId) where.organizationId = input.organizationId;
  if (input.userId) where.userId = input.userId;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
}
