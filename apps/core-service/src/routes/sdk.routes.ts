import { Router } from "express";
import { apiKeyAuth } from "../middleware/apiKeyAuth";
import { evaluationLimiter } from "../middleware/rateLimiter";
import { validate } from "../middleware/validate";
import * as evaluationController from "../controllers/evaluation.controller";
import { evaluateFlagsSchema, trackConversionSchema } from "@rollentz/shared";
import { z } from "zod";

const router = Router();

router.use(apiKeyAuth, evaluationLimiter);

router.post("/evaluate", validate(evaluateFlagsSchema), evaluationController.evaluateFlags);

router.post(
  "/experiments/:experimentId/assign",
  validate(z.object({ externalUserId: z.string().min(1) })),
  evaluationController.assignExperimentVariation,
);

router.post(
  "/track",
  validate(trackConversionSchema),
  evaluationController.trackConversion,
);

export default router;
