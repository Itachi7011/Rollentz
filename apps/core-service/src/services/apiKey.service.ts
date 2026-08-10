import { prisma } from "@rollentz/db";
import { generateApiKey } from "../lib/apiKey";
import type { CreateApiKeyInput } from "@rollentz/shared";

export async function listApiKeys(environmentId: string) {
  return prisma.apiKey.findMany({
    where: { environmentId },
    select: { id: true, name: true, type: true, keyPrefix: true, lastUsedAt: true, revokedAt: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createApiKey(environmentId: string, input: CreateApiKeyInput) {
  const { raw, hash, prefix } = generateApiKey(input.type);

  const apiKey = await prisma.apiKey.create({
    data: { environmentId, name: input.name, type: input.type, keyHash: hash, keyPrefix: prefix },
  });

  // The raw key is only ever available in this response — it's not
  // recoverable from the DB afterward (we only store the hash).
  return { id: apiKey.id, name: apiKey.name, type: apiKey.type, rawKey: raw, keyPrefix: prefix };
}

export async function revokeApiKey(apiKeyId: string) {
  await prisma.apiKey.update({ where: { id: apiKeyId }, data: { revokedAt: new Date() } });
}
