import { Request, Response } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { env } from "../config/env";
import * as authService from "../services/auth.service";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from "@rollentz/shared";

const isProd = env.NODE_ENV === "production";

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    domain: env.COOKIE_DOMAIN,
    maxAge: maxAgeSeconds * 1000,
    path: "/",
  };
}

function setSessionCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, cookieOptions(ACCESS_TOKEN_TTL_SECONDS));
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, cookieOptions(REFRESH_TOKEN_TTL_SECONDS));
}

function clearSessionCookies(res: Response) {
  res.clearCookie(ACCESS_TOKEN_COOKIE, { path: "/" });
  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: "/" });
}

function requestCtx(req: Request) {
  return { userAgent: req.headers["user-agent"], ip: req.ip };
}

function publicUser(user: { id: string; email: string; name: string; avatarUrl: string | null; platformRole: string }) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    platformRole: user.platformRole,
  };
}

export const signup = asyncHandler(async (req, res) => {
  const result = await authService.signup(req.body);
  res.status(201).json({
    success: true,
    message: "Account created. Check your email for a verification code.",
    data: result,
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await authService.verifyEmail(req.body, requestCtx(req));
  setSessionCookies(res, accessToken, refreshToken);
  res.status(200).json({
    success: true,
    message: "Email verified. Welcome to Rollentz!",
    data: { user: publicUser(user) },
  });
});

export const resendOtp = asyncHandler(async (req, res) => {
  await authService.resendOtp(req.body.email, req.body.purpose);
  // Always the same response — never confirms whether the email exists.
  res.status(200).json({
    success: true,
    message: "If an account exists for this email, a new code has been sent.",
  });
});

export const login = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await authService.login(req.body, requestCtx(req));
  setSessionCookies(res, accessToken, refreshToken);
  res.status(200).json({
    success: true,
    message: "Logged in successfully.",
    data: { user: publicUser(user) },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

  if (!rawRefreshToken) {
    return res.status(401).json({ success: false, message: "No session found.", errorCode: "NO_REFRESH_TOKEN" });
  }

  const { accessToken, refreshToken, user } = await authService.refreshSession(rawRefreshToken, requestCtx(req));
  setSessionCookies(res, accessToken, refreshToken);
  res.status(200).json({ success: true, data: { user: publicUser(user) } });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  await authService.logout(rawRefreshToken);
  clearSessionCookies(res);
  res.status(200).json({ success: true, message: "Logged out." });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  res.status(200).json({
    success: true,
    message: "If an account exists for this email, a reset code has been sent.",
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  res.status(200).json({ success: true, message: "Password updated. Please log in again." });
});

export const acceptInvite = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated", errorCode: "NO_TOKEN" });
  }
  const result = await authService.acceptInvite(req.body.token, req.user.sub);
  res.status(200).json({ success: true, message: "Invite accepted.", data: result });
});

export const me = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated", errorCode: "NO_TOKEN" });
  }
  const user = await authService.getCurrentUser(req.user.sub);
  res.status(200).json({ success: true, data: { user } });
});
