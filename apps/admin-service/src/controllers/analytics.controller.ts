import { asyncHandler } from "../lib/asyncHandler";
import * as analyticsService from "../services/analytics.service";

export const getOverview = asyncHandler(async (req, res) => {
  const overview = await analyticsService.getOverview();
  res.json({ success: true, data: overview });
});

export const getSignupTimeseries = asyncHandler(async (req, res) => {
  const { range, from, to } = req.query as any;
  const data = await analyticsService.getSignupTimeseries(range, from, to);
  res.json({ success: true, data });
});

export const getEvaluationTimeseries = asyncHandler(async (req, res) => {
  const { range, from, to } = req.query as any;
  const data = await analyticsService.getEvaluationTimeseries(range, from, to);
  res.json({ success: true, data });
});

export const getOrgGrowthTimeseries = asyncHandler(async (req, res) => {
  const { range, from, to } = req.query as any;
  const data = await analyticsService.getOrgGrowthTimeseries(range, from, to);
  res.json({ success: true, data });
});

export const getRevenueByPlan = asyncHandler(async (req, res) => {
  const data = await analyticsService.getRevenueByPlan();
  res.json({ success: true, data });
});
