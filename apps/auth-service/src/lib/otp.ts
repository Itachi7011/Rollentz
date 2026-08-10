import crypto from "crypto";
import { OTP_LENGTH, OTP_TTL_MINUTES } from "@rollentz/shared";

export function generateOtp(): string {
  // crypto.randomInt is CSPRNG-backed — avoid Math.random() for anything
  // security-sensitive, even a "just" a 6-digit code.
  const max = 10 ** OTP_LENGTH;
  const min = 10 ** (OTP_LENGTH - 1);
  return crypto.randomInt(min, max).toString();
}

export function otpExpiryDate(): Date {
  return new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
}
