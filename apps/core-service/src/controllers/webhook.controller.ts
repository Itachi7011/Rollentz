import { asyncHandler } from "../lib/asyncHandler";
import * as webhookService from "../services/webhook.service";

export const listWebhooks = asyncHandler(async (req, res) => {
  const webhooks = await webhookService.listWebhooks(req.params.projectId);
  res.json({ success: true, data: webhooks });
});

export const createWebhook = asyncHandler(async (req, res) => {
  const webhook = await webhookService.createWebhook(req.params.projectId, req.body.url, req.body.events);
  res.status(201).json({
    success: true,
    message: "Save this signing secret now — it won't be shown again.",
    data: webhook,
  });
});

export const deleteWebhook = asyncHandler(async (req, res) => {
  await webhookService.deleteWebhook(req.params.webhookId);
  res.json({ success: true, message: "Webhook removed." });
});
