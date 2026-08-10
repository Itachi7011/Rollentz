import { asyncHandler } from "../lib/asyncHandler";
import * as flagService from "../services/flag.service";
import * as webhookService from "../services/webhook.service";

export const listFlags = asyncHandler(async (req, res) => {
  const flags = await flagService.listFlags(req.params.projectId);
  res.json({ success: true, data: flags });
});

export const createFlag = asyncHandler(async (req, res) => {
  const flag = await flagService.createFlag(req.params.projectId, req.project!.organizationId, req.body);
  webhookService.dispatchEvent(req.params.projectId, "flag.created", { flagKey: flag.key, flagName: flag.name });
  res.status(201).json({ success: true, data: flag });
});

export const getFlag = asyncHandler(async (req, res) => {
  const flag = await flagService.getFlag(req.params.flagId);
  res.json({ success: true, data: flag });
});

export const updateFlag = asyncHandler(async (req, res) => {
  const flag = await flagService.updateFlag(req.params.flagId, req.body);
  res.json({ success: true, data: flag });
});

export const deleteFlag = asyncHandler(async (req, res) => {
  await flagService.deleteFlag(req.params.flagId);
  res.json({ success: true, message: "Flag deleted." });
});

export const updateFlagEnvironmentConfig = asyncHandler(async (req, res) => {
  const config = await flagService.updateFlagEnvironmentConfig(
    req.params.flagId,
    req.params.environmentId,
    req.body,
  );

  const eventType = "enabled" in req.body ? "flag.toggled" : "flag.rollout_changed";
  webhookService.dispatchEvent(req.params.projectId, eventType, {
    flagId: req.params.flagId,
    environmentId: req.params.environmentId,
    ...req.body,
  });

  res.json({ success: true, data: config });
});

export const addTargetingRule = asyncHandler(async (req, res) => {
  const rule = await flagService.addTargetingRule(req.params.flagId, req.params.environmentId, req.body);
  res.status(201).json({ success: true, data: rule });
});

export const deleteTargetingRule = asyncHandler(async (req, res) => {
  await flagService.deleteTargetingRule(req.params.ruleId);
  res.json({ success: true, message: "Rule removed." });
});
