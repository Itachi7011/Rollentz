import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireProjectRole } from "../middleware/requireProjectRole";
import { validate } from "../middleware/validate";
import { mutationLimiter } from "../middleware/rateLimiter";
import * as projectController from "../controllers/project.controller";
import * as environmentController from "../controllers/environment.controller";
import * as apiKeyController from "../controllers/apiKey.controller";
import * as flagController from "../controllers/flag.controller";
import * as segmentController from "../controllers/segment.controller";
import * as experimentController from "../controllers/experiment.controller";
import * as webhookController from "../controllers/webhook.controller";
import * as aiInsightsController from "../controllers/aiInsights.controller";
import {
  createProjectSchema,
  createEnvironmentSchema,
  createApiKeySchema,
  createFlagSchema,
  updateFlagSchema,
  updateFlagEnvironmentConfigSchema,
  createTargetingRuleSchema,
  createSegmentSchema,
  createExperimentSchema,
  createGoalSchema,
  experimentStatusSchema,
} from "@rollentz/shared";
import { z } from "zod";

const router = Router();

router.use(authenticate);

// ---- Projects ----------------------------------------------------------
router.get("/projects", projectController.listMyProjects);
router.post("/projects", mutationLimiter, validate(createProjectSchema), projectController.createProject);
router.get("/projects/:projectId", requireProjectRole("VIEWER"), projectController.getProject);
router.delete("/projects/:projectId", requireProjectRole("OWNER"), projectController.deleteProject);

// ---- Environments --------------------------------------------------------
router.get("/projects/:projectId/environments", requireProjectRole("VIEWER"), environmentController.listEnvironments);
router.post(
  "/projects/:projectId/environments",
  requireProjectRole("ADMIN"),
  mutationLimiter,
  validate(createEnvironmentSchema),
  environmentController.createEnvironment,
);
router.delete(
  "/projects/:projectId/environments/:environmentId",
  requireProjectRole("ADMIN"),
  environmentController.deleteEnvironment,
);

// ---- API Keys ------------------------------------------------------------
router.get(
  "/projects/:projectId/environments/:environmentId/api-keys",
  requireProjectRole("MEMBER"),
  apiKeyController.listApiKeys,
);
router.post(
  "/projects/:projectId/environments/:environmentId/api-keys",
  requireProjectRole("ADMIN"),
  mutationLimiter,
  validate(createApiKeySchema),
  apiKeyController.createApiKey,
);
router.delete(
  "/projects/:projectId/environments/:environmentId/api-keys/:apiKeyId",
  requireProjectRole("ADMIN"),
  apiKeyController.revokeApiKey,
);

// ---- Flags -----------------------------------------------------------
router.get("/projects/:projectId/flags", requireProjectRole("VIEWER"), flagController.listFlags);
router.post(
  "/projects/:projectId/flags",
  requireProjectRole("MEMBER"),
  mutationLimiter,
  validate(createFlagSchema),
  flagController.createFlag,
);
router.get("/projects/:projectId/flags/:flagId", requireProjectRole("VIEWER"), flagController.getFlag);
router.patch(
  "/projects/:projectId/flags/:flagId",
  requireProjectRole("MEMBER"),
  validate(updateFlagSchema),
  flagController.updateFlag,
);
router.delete("/projects/:projectId/flags/:flagId", requireProjectRole("ADMIN"), flagController.deleteFlag);

router.patch(
  "/projects/:projectId/flags/:flagId/environments/:environmentId",
  requireProjectRole("MEMBER"),
  validate(updateFlagEnvironmentConfigSchema),
  flagController.updateFlagEnvironmentConfig,
);
router.post(
  "/projects/:projectId/flags/:flagId/environments/:environmentId/rules",
  requireProjectRole("MEMBER"),
  validate(createTargetingRuleSchema),
  flagController.addTargetingRule,
);
router.delete(
  "/projects/:projectId/flags/:flagId/environments/:environmentId/rules/:ruleId",
  requireProjectRole("MEMBER"),
  flagController.deleteTargetingRule,
);

router.get(
  "/projects/:projectId/flags/:flagId/environments/:environmentId/rollout-suggestion",
  requireProjectRole("VIEWER"),
  aiInsightsController.rolloutSuggestion,
);
router.get(
  "/projects/:projectId/flags/:flagId/environments/:environmentId/anomaly-check",
  requireProjectRole("VIEWER"),
  aiInsightsController.anomalyCheck,
);
router.get(
  "/projects/:projectId/flags/:flagId/environments/:environmentId/stats",
  requireProjectRole("VIEWER"),
  aiInsightsController.flagStats,
);

// ---- Segments --------------------------------------------------------
router.get("/projects/:projectId/segments", requireProjectRole("VIEWER"), segmentController.listSegments);
router.post(
  "/projects/:projectId/segments",
  requireProjectRole("MEMBER"),
  validate(createSegmentSchema),
  segmentController.createSegment,
);
router.patch(
  "/projects/:projectId/segments/:segmentId",
  requireProjectRole("MEMBER"),
  segmentController.updateSegment,
);
router.delete(
  "/projects/:projectId/segments/:segmentId",
  requireProjectRole("ADMIN"),
  segmentController.deleteSegment,
);

// ---- Experiments -----------------------------------------------------
router.get("/projects/:projectId/experiments", requireProjectRole("VIEWER"), experimentController.listExperiments);
router.post(
  "/projects/:projectId/experiments",
  requireProjectRole("MEMBER"),
  validate(createExperimentSchema),
  experimentController.createExperiment,
);
router.get(
  "/projects/:projectId/experiments/:experimentId",
  requireProjectRole("VIEWER"),
  experimentController.getExperiment,
);
router.post(
  "/projects/:projectId/experiments/:experimentId/goals",
  requireProjectRole("MEMBER"),
  validate(createGoalSchema),
  experimentController.addGoal,
);
router.patch(
  "/projects/:projectId/experiments/:experimentId/status",
  requireProjectRole("MEMBER"),
  validate(experimentStatusSchema),
  experimentController.updateStatus,
);
router.get(
  "/projects/:projectId/experiments/:experimentId/results",
  requireProjectRole("VIEWER"),
  experimentController.getResults,
);

// ---- Webhooks --------------------------------------------------------
const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
});

router.get("/projects/:projectId/webhooks", requireProjectRole("ADMIN"), webhookController.listWebhooks);
router.post(
  "/projects/:projectId/webhooks",
  requireProjectRole("ADMIN"),
  validate(createWebhookSchema),
  webhookController.createWebhook,
);
router.delete(
  "/projects/:projectId/webhooks/:webhookId",
  requireProjectRole("ADMIN"),
  webhookController.deleteWebhook,
);

export default router;
