import { asyncHandler } from "../lib/asyncHandler";
import * as systemHealthService from "../services/systemHealth.service";

export const getSystemHealth = asyncHandler(async (req, res) => {
  const health = await systemHealthService.getSystemHealth();
  res.json({ success: true, data: health });
});
