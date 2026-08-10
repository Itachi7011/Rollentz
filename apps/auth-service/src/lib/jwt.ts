import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from "@rollentz/shared";
import type { AccessTokenPayload } from "@rollentz/shared";

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    issuer: "rollentz-auth-service",
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: "rollentz-auth-service",
  }) as AccessTokenPayload;
}

/**
 * Refresh tokens are NOT JWTs — they're high-entropy opaque strings, stored
 * only as a hash in the DB (RefreshToken.tokenHash). This means a leaked DB
 * dump alone can't be replayed as a valid refresh token, and revocation is a
 * simple DB write rather than a blocklist/version dance.
 */
export function generateRefreshToken(): { token: string; hash: string; expiresAt: Date } {
  const token = crypto.randomBytes(48).toString("base64url");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
  return { token, hash, expiresAt };
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
