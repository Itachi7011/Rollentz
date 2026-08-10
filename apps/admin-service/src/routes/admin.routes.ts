import { Router } from "express";
import { requireAdmin, requirePlatformAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import { sensitiveActionLimiter } from "../middleware/rateLimiter";
import * as userController from "../controllers/user.controller";
import * as organizationController from "../controllers/organization.controller";
import * as planController from "../controllers/plan.controller";
import * as analyticsController from "../controllers/analytics.controller";
import * as auditLogController from "../controllers/auditLog.controller";
import * as seedArticleController from "../controllers/seedArticle.controller";
import * as systemHealthController from "../controllers/systemHealth.controller";
import {
  blockUserSchema,
  updateUserRoleSchema,
  updateSubscriptionSchema,
  updatePlanSchema,
  listUsersQuerySchema,
  listArticlesQuerySchema,
  listAuditLogsQuerySchema,
  analyticsRangeSchema,
  createSeedArticleSchema,
  updateSeedArticleSchema,
  paginationSchema,
} from "@rollentz/shared";
import { z } from "zod";

const router = Router();

router.use(requireAdmin);

router.get("/me", (req, res) => {
  res.json({ success: true, data: { admin: req.admin } });
});

// ---- Users -------------------------------------------------------------
router.get("/users", validate(listUsersQuerySchema, "query"), userController.listUsers);
router.get("/users/:userId", userController.getUser);
router.post(
  "/users/:userId/block",
  sensitiveActionLimiter,
  validate(blockUserSchema),
  userController.blockUser,
);
router.post("/users/:userId/unblock", sensitiveActionLimiter, userController.unblockUser);
router.patch(
  "/users/:userId/role",
  requirePlatformAdmin,
  sensitiveActionLimiter,
  validate(updateUserRoleSchema),
  userController.updateUserRole,
);

// ---- Organizations -------------------------------------------------------
router.get("/organizations", validate(paginationSchema, "query"), organizationController.listOrganizations);
router.get("/organizations/:organizationId", organizationController.getOrganization);
router.patch(
  "/organizations/:organizationId/subscription",
  requirePlatformAdmin,
  sensitiveActionLimiter,
  validate(updateSubscriptionSchema),
  organizationController.updateOrganizationPlan,
);

// ---- Plans -------------------------------------------------------------
router.get("/plans", planController.listPlans);
router.patch(
  "/plans/:tier",
  requirePlatformAdmin,
  sensitiveActionLimiter,
  validate(updatePlanSchema),
  planController.updatePlan,
);

// ---- Analytics -----------------------------------------------------------
router.get("/analytics/overview", analyticsController.getOverview);
router.get("/analytics/signups", validate(analyticsRangeSchema, "query"), analyticsController.getSignupTimeseries);
router.get(
  "/analytics/evaluations",
  validate(analyticsRangeSchema, "query"),
  analyticsController.getEvaluationTimeseries,
);
router.get(
  "/analytics/organizations",
  validate(analyticsRangeSchema, "query"),
  analyticsController.getOrgGrowthTimeseries,
);
router.get("/analytics/revenue-by-plan", analyticsController.getRevenueByPlan);

// ---- Audit Logs ------------------------------------------------------
router.get("/audit-logs", validate(listAuditLogsQuerySchema, "query"), auditLogController.listAuditLogs);

// ---- Seed Knowledge Articles ------------------------------------------
router.get("/seed-articles", validate(listArticlesQuerySchema, "query"), seedArticleController.listArticles);
router.post("/seed-articles", validate(createSeedArticleSchema), seedArticleController.createArticle);
router.patch("/seed-articles/:articleId", validate(updateSeedArticleSchema), seedArticleController.updateArticle);
router.delete("/seed-articles/:articleId", seedArticleController.deleteArticle);
router.post(
  "/seed-articles/bulk-upsert",
  validate(z.object({ articles: z.array(createSeedArticleSchema) })),
  seedArticleController.bulkUpsert,
);

// ---- System Health -----------------------------------------------------
router.get("/system-health", systemHealthController.getSystemHealth);

export default router;
