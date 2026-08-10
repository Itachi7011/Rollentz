import { asyncHandler } from "../lib/asyncHandler";
import * as environmentService from "../services/environment.service";

export const listEnvironments = asyncHandler(async (req, res) => {
  const environments = await environmentService.listEnvironments(req.params.projectId);
  res.json({ success: true, data: environments });
});

export const createEnvironment = asyncHandler(async (req, res) => {
  const environment = await environmentService.createEnvironment(
    req.params.projectId,
    req.project!.organizationId,
    req.body,
  );
  res.status(201).json({ success: true, data: environment });
});

export const deleteEnvironment = asyncHandler(async (req, res) => {
  await environmentService.deleteEnvironment(req.params.environmentId);
  res.json({ success: true, message: "Environment deleted." });
});
