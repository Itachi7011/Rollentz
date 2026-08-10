import sgMail from "@sendgrid/mail";
import { env, isEmailConfigured } from "../config/env";

if (isEmailConfigured) {
  sgMail.setApiKey(env.SENDGRID_API_KEY as string);
}

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  // Shown only in the console fallback — lets you actually use the code in dev.
  devSummary?: string;
}

/**
 * Sends an email via SendGrid. If SendGrid isn't configured (no API key —
 * e.g. subscription lapsed) or the send call throws for any reason, this
 * NEVER throws back to the caller and NEVER blocks the auth flow. Instead it
 * logs the full content to the console so local development keeps working.
 *
 * This is intentional: a user should never see "signup failed" just because
 * a third-party email provider is unavailable.
 */
export async function sendEmail(payload: EmailPayload): Promise<{ delivered: boolean }> {
  if (!isEmailConfigured) {
    logToConsole(payload, "SendGrid not configured (missing API key / verified sender)");
    return { delivered: false };
  }

  try {
    await sgMail.send({
      to: payload.to,
      from: env.SENDGRID_FROM_EMAIL as string,
      subject: payload.subject,
      html: payload.html,
    });
    return { delivered: true };
  } catch (err: any) {
    console.error("[email] SendGrid send failed, falling back to console:", err?.message ?? err);
    logToConsole(payload, "SendGrid send() threw — see error above");
    return { delivered: false };
  }
}

function logToConsole(payload: EmailPayload, reason: string) {
  const banner = "=".repeat(60);
  console.log(`\n${banner}`);
  console.log(`📧  EMAIL FALLBACK (${reason})`);
  console.log(`To:      ${payload.to}`);
  console.log(`Subject: ${payload.subject}`);
  if (payload.devSummary) {
    console.log(`\n>>> ${payload.devSummary} <<<\n`);
  }
  // console.log(banner + "\n");
}

// ---- Templates -------------------------------------------------------

export function otpEmail(name: string, otp: string, purpose: string) {
  const purposeLabel =
    purpose === "PASSWORD_RESET" ? "reset your password" : "verify your email address";

  return {
    subject: `${env.APP_NAME} verification code: ${otp}`,
    devSummary: `OTP for ${purposeLabel}: ${otp} (valid 10 minutes)`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a2e; max-width: 480px; margin: 0 auto;">
        <h2>Verify it's you</h2>
        <p>Hi ${name || "there"},</p>
        <p>Use the code below to ${purposeLabel} on ${env.APP_NAME}:</p>
        <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; margin: 24px 0; color: #6d28d9;">${otp}</div>
        <p style="color: #dc2626;">This code expires in 10 minutes. Never share it with anyone.</p>
        <p>— The ${env.APP_NAME} Team</p>
      </div>
    `,
  };
}

export function welcomeEmail(name: string) {
  return {
    subject: `Welcome to ${env.APP_NAME} 🎉`,
    devSummary: `Welcome email for ${name}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a2e; max-width: 480px; margin: 0 auto;">
        <h2>Welcome aboard, ${name}!</h2>
        <p>Your ${env.APP_NAME} account is verified and ready. Start shipping features safely with gradual rollouts, targeting, and experiments.</p>
        <p><a href="${env.FRONTEND_URL}/login" style="color: #6d28d9;">Log in to your dashboard →</a></p>
        <p>— The ${env.APP_NAME} Team</p>
      </div>
    `,
  };
}
