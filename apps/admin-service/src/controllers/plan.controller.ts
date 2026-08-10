import { asyncHandler } from "../lib/asyncHandler";
import * as planService from "../services/plan.service";

export const listPlans = asyncHandler(async (req, res) => {
  const plans = await planService.listPlans();
  res.json({ success: true, data: plans });
});

export const updatePlan = asyncHandler(async (req, res) => {
  const plan = await planService.updatePlan(req.params.tier, req.body);
  res.json({ success: true, data: plan });
});
