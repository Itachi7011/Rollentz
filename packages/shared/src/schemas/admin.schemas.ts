import { z } from "zod";

export const blockUserSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});
export type BlockUserInput = z.infer<typeof blockUserSchema>;

export const updateUserRoleSchema = z.object({
  platformRole: z.enum(["USER", "SUPPORT_ADMIN", "PLATFORM_ADMIN"]),
});
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;

export const updateSubscriptionSchema = z.object({
  planTier: z.enum(["FREE", "STARTER", "PRO", "ENTERPRISE"]),
});
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;

export const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  priceMonthlyCents: z.number().int().min(0).optional(),
  priceYearlyCents: z.number().int().min(0).optional(),
  maxProjects: z.number().int().min(1).optional(),
  maxEnvironmentsPerProject: z.number().int().min(1).optional(),
  maxFlagsPerProject: z.number().int().min(1).optional(),
  maxSeats: z.number().int().min(1).optional(),
  maxMonthlyEvaluations: z.number().int().min(1).optional(),
  maxExperiments: z.number().int().min(1).optional(),
});
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;

export const analyticsRangeSchema = z.object({
  range: z.enum(["today", "week", "month", "year", "custom"]).default("week"),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type AnalyticsRangeInput = z.infer<typeof analyticsRangeSchema>;

export const createSeedArticleSchema = z.object({
  title: z.string().trim().min(3).max(150),
  category: z.string().trim().min(2).max(60),
  problem: z.string().trim().min(5).max(2000),
  solution: z.string().trim().min(5).max(5000),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  isPublished: z.boolean().default(true),
});
export type CreateSeedArticleInput = z.infer<typeof createSeedArticleSchema>;

export const updateSeedArticleSchema = createSeedArticleSchema.partial();
export type UpdateSeedArticleInput = z.infer<typeof updateSeedArticleSchema>;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
});
export type PaginationInput = z.infer<typeof paginationSchema>;

export const listUsersQuerySchema = paginationSchema.extend({
  status: z.enum(["ACTIVE", "UNVERIFIED", "BLOCKED", "DELETED"]).optional(),
  role: z.enum(["USER", "SUPPORT_ADMIN", "PLATFORM_ADMIN"]).optional(),
});
export type ListUsersQueryInput = z.infer<typeof listUsersQuerySchema>;

export const listArticlesQuerySchema = paginationSchema.extend({
  category: z.string().trim().max(60).optional(),
});
export type ListArticlesQueryInput = z.infer<typeof listArticlesQuerySchema>;

export const listAuditLogsQuerySchema = paginationSchema.extend({
  organizationId: z.string().optional(),
  userId: z.string().optional(),
});
export type ListAuditLogsQueryInput = z.infer<typeof listAuditLogsQuerySchema>;
