import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";
import type { PaginationInput } from "@rollentz/shared";

export async function listUsers(input: PaginationInput & { status?: string; role?: string }) {
  const where: any = {};
  if (input.search) {
    where.OR = [
      { email: { contains: input.search, mode: "insensitive" } },
      { name: { contains: input.search, mode: "insensitive" } },
    ];
  }
  if (input.status) where.status = input.status;
  if (input.role) where.platformRole = input.role;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        platformRole: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { memberships: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
}

export async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      memberships: { include: { organization: { select: { id: true, name: true, slug: true } } } },
    },
  });
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  return user;
}

export async function blockUser(userId: string, reason: string, adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  if (user.platformRole === "PLATFORM_ADMIN") {
    throw new AppError("Platform admins can't be blocked through this action", 400, "CANNOT_BLOCK_ADMIN");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { status: "BLOCKED", blockedAt: new Date(), blockedReason: reason },
    }),
    // Kill every active session immediately — blocking should take effect
    // right away, not after the user's access token happens to expire.
    prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    prisma.auditLog.create({
      data: { userId: adminId, action: "BLOCK_USER", entityType: "User", entityId: userId, metadata: { reason } },
    }),
  ]);
}

export async function unblockUser(userId: string, adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { status: "ACTIVE", blockedAt: null, blockedReason: null },
    }),
    prisma.auditLog.create({
      data: { userId: adminId, action: "UNBLOCK_USER", entityType: "User", entityId: userId },
    }),
  ]);
}

export async function updateUserRole(userId: string, platformRole: string, adminId: string) {
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { platformRole: platformRole as any } }),
    prisma.auditLog.create({
      data: {
        userId: adminId,
        action: "UPDATE",
        entityType: "User",
        entityId: userId,
        metadata: { field: "platformRole", newValue: platformRole },
      },
    }),
  ]);
}
