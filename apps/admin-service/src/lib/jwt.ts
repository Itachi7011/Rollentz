import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { AccessTokenPayload } from "@rollentz/shared";

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: "rollentz-auth-service",
  }) as AccessTokenPayload;
}
