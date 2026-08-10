import { asyncHandler } from "../lib/asyncHandler";
import * as evaluationService from "../services/evaluation.service";
import * as experimentService from "../services/experiment.service";

export const evaluateFlags = asyncHandler(async (req, res) => {
  const results = await evaluationService.evaluateFlagsForUser(
    req.environment!.id,
    req.environment!.projectId,
    req.body,
  );
  res.json({ success: true, data: { flags: results } });
});

export const assignExperimentVariation = asyncHandler(async (req, res) => {
  const assignment = await experimentService.assignVariation(req.params.experimentId, req.body.externalUserId);
  res.json({ success: true, data: assignment ? { variationId: assignment.variationId } : { variationId: null } });
});

export const trackConversion = asyncHandler(async (req, res) => {
  await experimentService.trackConversion(
    req.body.experimentId,
    req.body.eventKey,
    req.body.externalUserId,
    req.body.value,
  );
  // Always 200 — the customer's app shouldn't have to branch on whether an
  // event key/experiment happened to match; that's Rollentz's problem, not theirs.
  res.json({ success: true });
});
