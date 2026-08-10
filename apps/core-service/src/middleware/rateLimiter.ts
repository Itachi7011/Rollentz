import rateLimit from "express-rate-limit";

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, slow down.", errorCode: "RATE_LIMITED" },
});

// SDK evaluation calls happen on every page load / feature check in a
// customer's app — needs real headroom, keyed by API key rather than IP
// (many end-users share one server-side API key).
export const evaluationLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 1200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.headers["x-api-key"] as string) || req.ip || "unknown",
  message: {
    success: false,
    message: "Evaluation rate limit exceeded for this API key.",
    errorCode: "RATE_LIMITED",
  },
});

export const mutationLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many changes too quickly.", errorCode: "RATE_LIMITED" },
});
