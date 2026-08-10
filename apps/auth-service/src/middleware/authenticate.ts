import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt";
import { ACCESS_TOKEN_COOKIE } from "@rollentz/shared";
import type { AccessTokenPayload } from "@rollentz/shared";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated",
      errorCode: "NO_TOKEN",
    });
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid — please log in again",
      errorCode: "INVALID_TOKEN",
    });
  }
}
