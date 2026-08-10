import rateLimit from "express-rate-limit";

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, slow down.", errorCode: "RATE_LIMITED" },
});

// Login/signup/OTP endpoints are prime brute-force / enumeration targets —
// much stricter window+limit, keyed by IP + email so one attacker can't lock
// out a shared IP (office/NAT) but also can't hammer a single account.
export const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || "").toLowerCase()}`,
  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
    errorCode: "RATE_LIMITED",
  },
});

export const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `otp:${req.ip}:${(req.body?.email || "").toLowerCase()}`,
  message: {
    success: false,
    message: "Too many code requests. Please wait before retrying.",
    errorCode: "RATE_LIMITED",
  },
});
