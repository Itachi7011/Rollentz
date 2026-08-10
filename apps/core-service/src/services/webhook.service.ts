import crypto from "crypto";
import { prisma } from "@rollentz/db";

const AVAILABLE_EVENTS = ["flag.created", "flag.toggled", "flag.rollout_changed", "experiment.status_changed"] as const;

export async function listWebhooks(projectId: string) {
  return prisma.webhook.findMany({
    where: { projectId },
    select: { id: true, url: true, events: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createWebhook(projectId: string, url: string, events: string[]) {
  const secret = crypto.randomBytes(32).toString("hex");

  // NOTE: unlike passwords/API keys, a webhook signing secret must be
  // retrievable to sign every outgoing payload — one-way hashing doesn't
  // work here, so it's stored as-is (protect it the same way you'd protect
  // any other server-side credential; consider field-level encryption at
  // the infra layer in production).
  const webhook = await prisma.webhook.create({
    data: { projectId, url, events, secretHash: secret },
  });

  return { id: webhook.id, url: webhook.url, events: webhook.events, signingSecret: secret };
}

export async function deleteWebhook(webhookId: string) {
  await prisma.webhook.delete({ where: { id: webhookId } });
}

export async function dispatchEvent(projectId: string, eventType: (typeof AVAILABLE_EVENTS)[number], payload: unknown) {
  const webhooks = await prisma.webhook.findMany({
    where: { projectId, isActive: true, events: { has: eventType } },
  });

  for (const webhook of webhooks) {
    const body = JSON.stringify({ event: eventType, data: payload, sentAt: new Date().toISOString() });
    const signature = crypto.createHmac("sha256", webhook.secretHash).update(body).digest("hex");

    // Fire-and-forget with a short timeout — a slow/dead customer endpoint
    // must never block or fail the action that triggered the webhook.
    fetch(webhook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Rollentz-Signature": signature },
      body,
      signal: AbortSignal.timeout(5000),
    }).catch((err) => {
      console.error(`[webhooks] Delivery failed for ${webhook.url}:`, err?.message ?? err);
    });
  }
}

export { AVAILABLE_EVENTS };
