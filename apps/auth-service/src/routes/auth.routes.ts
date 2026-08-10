import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/authenticate";
import { authLimiter, otpLimiter } from "../middleware/rateLimiter";
import {
  signupSchema,
  loginSchema,
  verifyEmailSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  acceptInviteSchema,
} from "@rollentz/shared";

const router = Router();

router.post("/signup", authLimiter, validate(signupSchema), authController.signup);
router.post("/verify-email", authLimiter, validate(verifyEmailSchema), authController.verifyEmail);
router.post("/resend-otp", otpLimiter, validate(resendOtpSchema), authController.resendOtp);

router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);

router.post("/forgot-password", otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), authController.resetPassword);

router.post("/invites/accept", authenticate, validate(acceptInviteSchema), authController.acceptInvite);
router.get("/me", authenticate, authController.me);

export default router;
