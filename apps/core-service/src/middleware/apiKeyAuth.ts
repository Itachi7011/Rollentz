import { Request, Response, NextFunction } from "express";
import { prisma } from "@rollentz/db";
import { hashApiKey } from "../lib/apiKey";
import { AppError } from "./errorHandler";

declare global {
  namespace Express {
    interface Request {
      environment?: { id: string; projectId: string };
      apiKeyId?: string;
    }
  }
}

export async function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const rawKey = req.headers["x-api-key"] as string | undefined;

    if (!rawKey) {
      throw new AppError("Missing X-Api-Key header", 401, "NO_API_KEY");
    }

    const keyHash = hashApiKey(rawKey);

    const apiKey = await prisma.apiKey.findUnique({
      where: { keyHash },
      select: { id: true, revokedAt: true, environmentId: true, environment: { select: { id: true, projectId: true } } },
    });

    if (!apiKey || apiKey.revokedAt) {
      throw new AppError("Invalid or revoked API key", 401, "INVALID_API_KEY");
    }

    req.environment = { id: apiKey.environment.id, projectId: apiKey.environment.projectId };
    req.apiKeyId = apiKey.id;

    // Fire-and-forget usage tracking — never block the evaluation response on it.
    prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } }).catch(() => {});

    next();
  } catch (err) {
    next(err);
  }
}
