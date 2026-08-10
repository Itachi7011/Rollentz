import { asyncHandler } from "../lib/asyncHandler";
import * as aiInsightsService from "../services/aiInsights.service";
import * as flagStatsService from "../services/flagStats.service";
import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";

export const rolloutSuggestion = asyncHandler(async (req, res) => {
  const suggestion = await aiInsightsService.getRolloutSuggestion(req.params.flagId, req.params.environmentId);
  res.json({ success: true, data: suggestion });
});

export const anomalyCheck = asyncHandler(async (req, res) => {
  const result = await aiInsightsService.getAnomalyCheck(req.params.flagId, req.params.environmentId);
  res.json({ success: true, data: result });
});

export const flagStats = asyncHandler(async (req, res) => {
  const flag = await prisma.featureFlag.findUnique({ where: { id: req.params.flagId }, select: { key: true } });
  if (!flag) throw new AppError("Flag not found", 404, "FLAG_NOT_FOUND");

  const stats = await flagStatsService.getFlagStats(req.params.environmentId, flag.key);
  res.json({ success: true, data: stats });
});
