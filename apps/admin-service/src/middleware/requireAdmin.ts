import { Request, Response, NextFunction } from "express";
import { prisma } from "@rollentz/db";
import { verifyAccessToken } from "../lib/jwt";
import { AppError } from "./errorHandler";
import { ACCESS_TOKEN_COOKIE } from "@rollentz/shared";

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; email: string; name: string; platformRole: string };
    }
  }
}

/**
 * Unlike core-service (which trusts the JWT signature alone for speed),
 * every admin-service request re-checks the user's live status and role
 * against the DB. Admin actions are high-impact (blocking users, changing
 * subscriptions) — a 15-minute-old token for someone who was JUST demoted
 * or blocked should not still work for those 15 minutes.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[ACCESS_TOKEN_COOKIE];
    if (!token) throw new AppError("Not authenticated", 401, "NO_TOKEN");

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError("Session expired or invalid — please log in again", 401, "INVALID_TOKEN");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, platformRole: true, status: true },
    });

    if (!user) throw new AppError("Account not found", 401, "USER_NOT_FOUND");
    if (user.status === "BLOCKED") throw new AppError("This account has been suspended", 403, "ACCOUNT_BLOCKED");
    if (user.platformRole !== "SUPPORT_ADMIN" && user.platformRole !== "PLATFORM_ADMIN") {
      throw new AppError("Admin access required", 403, "NOT_ADMIN");
    }

    req.admin = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Actions that change platform structure (plan pricing, promoting other
// admins) require the higher tier — SUPPORT_ADMIN is read-heavy + user
// support actions (block/unblock, view), not platform configuration.
export function requirePlatformAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.admin?.platformRole !== "PLATFORM_ADMIN") {
    return next(new AppError("This action requires Platform Admin access", 403, "PLATFORM_ADMIN_REQUIRED"));
  }
  next();
}
