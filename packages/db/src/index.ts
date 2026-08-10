import { PrismaClient } from "@prisma/client";

// Prevents exhausting DB connections when multiple services on the same
// machine hot-reload in dev. Each service still gets its own process/pool
// in production, but shares this single well-behaved client construction.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export * from "@prisma/client";
