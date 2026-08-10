import { asyncHandler } from "../lib/asyncHandler";
import * as apiKeyService from "../services/apiKey.service";

export const listApiKeys = asyncHandler(async (req, res) => {
  const keys = await apiKeyService.listApiKeys(req.params.environmentId);
  res.json({ success: true, data: keys });
});

export const createApiKey = asyncHandler(async (req, res) => {
  const key = await apiKeyService.createApiKey(req.params.environmentId, req.body);
  res.status(201).json({
    success: true,
    message: "Save this key now — it won't be shown again.",
    data: key,
  });
});

export const revokeApiKey = asyncHandler(async (req, res) => {
  await apiKeyService.revokeApiKey(req.params.apiKeyId);
  res.json({ success: true, message: "API key revoked." });
});
