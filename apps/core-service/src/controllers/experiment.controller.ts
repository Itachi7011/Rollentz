import { asyncHandler } from "../lib/asyncHandler";
import * as experimentService from "../services/experiment.service";
import * as webhookService from "../services/webhook.service";

export const listExperiments = asyncHandler(async (req, res) => {
  const experiments = await experimentService.listExperiments(req.params.projectId);
  res.json({ success: true, data: experiments });
});

export const createExperiment = asyncHandler(async (req, res) => {
  const experiment = await experimentService.createExperiment(
    req.params.projectId,
    req.project!.organizationId,
    req.body,
  );
  res.status(201).json({ success: true, data: experiment });
});

export const getExperiment = asyncHandler(async (req, res) => {
  const experiment = await experimentService.getExperiment(req.params.experimentId);
  res.json({ success: true, data: experiment });
});

export const addGoal = asyncHandler(async (req, res) => {
  const goal = await experimentService.addGoal(req.params.experimentId, req.body);
  res.status(201).json({ success: true, data: goal });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const experiment = await experimentService.updateExperimentStatus(req.params.experimentId, req.body.status);
  webhookService.dispatchEvent(req.params.projectId, "experiment.status_changed", {
    experimentId: req.params.experimentId,
    status: req.body.status,
  });
  res.json({ success: true, data: experiment });
});

export const getResults = asyncHandler(async (req, res) => {
  const results = await experimentService.getResults(req.params.experimentId);
  res.json({ success: true, data: results });
});
