import rateLimit from "express-rate-limit";

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, slow down.", errorCode: "RATE_LIMITED" },
});

// Destructive/high-impact actions (block user, change plan) get a tighter cap
// so a compromised or careless admin session can't do rapid-fire damage.
export const sensitiveActionLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many admin actions too quickly.", errorCode: "RATE_LIMITED" },
});
