import { prisma } from "@rollentz/db";
import { hashSecret, verifySecret } from "../lib/hash";
import { generateOtp, otpExpiryDate } from "../lib/otp";
import { sendEmail, otpEmail, welcomeEmail } from "../lib/email";
import { signAccessToken, generateRefreshToken, hashRefreshToken } from "../lib/jwt";
import { AppError } from "../middleware/errorHandler";
import { OTP_MAX_ATTEMPTS } from "@rollentz/shared";
import type { SignupInput, LoginInput, VerifyEmailInput, ResetPasswordInput } from "@rollentz/shared";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

async function issueOtp(
  email: string,
  purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET" | "LOGIN_2FA",
  userId?: string,
) {
  const otp = generateOtp();
  const codeHash = await hashSecret(otp);

  await prisma.otpCode.create({
    data: {
      email,
      userId,
      purpose,
      codeHash,
      expiresAt: otpExpiryDate(),
    },
  });

  return otp;
}

async function consumeOtp(
  email: string,
  purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET" | "LOGIN_2FA",
  code: string,
) {
  const otpRecord = await prisma.otpCode.findFirst({
    where: { email, purpose, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    throw new AppError("No active code found. Please request a new one.", 400, "OTP_NOT_FOUND");
  }

  if (otpRecord.expiresAt < new Date()) {
    throw new AppError("This code has expired. Please request a new one.", 400, "OTP_EXPIRED");
  }

  if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError("Too many incorrect attempts. Please request a new code.", 429, "OTP_LOCKED");
  }

  const isValid = await verifySecret(otpRecord.codeHash, code);

  if (!isValid) {
    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError("Incorrect code. Please try again.", 400, "OTP_INVALID");
  }

  await prisma.otpCode.update({
    where: { id: otpRecord.id },
    data: { consumedAt: new Date() },
  });

  return otpRecord;
}

export async function signup(input: SignupInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });

  if (existing) {
    // Don't reveal whether the account is verified/blocked — just a generic conflict.
    throw new AppError(
      "An account with this email already exists. Try logging in instead.",
      409,
      "EMAIL_TAKEN",
    );
  }

  const passwordHash = await hashSecret(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      status: "UNVERIFIED",
    },
  });

  const otp = await issueOtp(user.email, "EMAIL_VERIFICATION", user.id);
  const template = otpEmail(user.name, otp, "EMAIL_VERIFICATION");
  await sendEmail({ to: user.email, ...template });

  return { userId: user.id, email: user.email };
}

async function provisionDefaultOrganization(userId: string, userName: string) {
  const baseSlug = slugify(`${userName}-workspace`) || "workspace";
  let slug = baseSlug;
  let suffix = 0;

  // Guarantee slug uniqueness without a retry-loop-of-doom.
  while (await prisma.organization.findUnique({ where: { slug } })) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const organization = await prisma.organization.create({
    data: {
      name: `${userName}'s Workspace`,
      slug,
      memberships: {
        create: { userId, role: "OWNER" },
      },
    },
  });

  const freePlan = await prisma.plan.findUnique({ where: { tier: "FREE" } });

  if (freePlan) {
    await prisma.subscription.create({
      data: {
        organizationId: organization.id,
        planId: freePlan.id,
        status: "ACTIVE",
      },
    });
  } else {
    // Plans table not seeded yet (fresh install before Phase 8 seeding ran).
    // Don't block signup over it — core-service treats "no subscription" as
    // FREE-tier limits by default; this just logs so it's visible in dev.
    console.warn("[auth-service] FREE plan not found — run db:seed. Org created without a subscription row.");
  }

  return organization;
}

async function issueSession(userId: string, userAgent?: string, ipAddress?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    platformRole: user.platformRole,
    tokenVersion: 1,
  });

  const { token: refreshToken, hash, expiresAt } = generateRefreshToken();

  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hash, expiresAt, userAgent, ipAddress },
  });

  return { accessToken, refreshToken, user };
}

export async function verifyEmail(input: VerifyEmailInput, ctx: { userAgent?: string; ip?: string }) {
  await consumeOtp(input.email, "EMAIL_VERIFICATION", input.otp);

  const user = await prisma.user.update({
    where: { email: input.email },
    data: { status: "ACTIVE", emailVerifiedAt: new Date() },
  });

  await provisionDefaultOrganization(user.id, user.name);

  const welcome = welcomeEmail(user.name);
  await sendEmail({ to: user.email, ...welcome });

  const session = await issueSession(user.id, ctx.userAgent, ctx.ip);
  return session;
}

export async function resendOtp(email: string, purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET" | "LOGIN_2FA") {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success shape regardless of whether the user exists —
  // prevents account enumeration via the "forgot password" / "resend" flows.
  if (!user) return;

  if (purpose === "EMAIL_VERIFICATION" && user.status === "ACTIVE") return;

  const otp = await issueOtp(email, purpose, user.id);
  const template = otpEmail(user.name, otp, purpose);
  await sendEmail({ to: email, ...template });
}

export async function login(input: LoginInput, ctx: { userAgent?: string; ip?: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Constant-shape response whether or not the user exists, to resist
  // enumeration — but we still need *a* hash to compare against timing-wise.
  const dummyHash = "$argon2id$v=19$m=19456,t=2,p=1$00000000000000000000000$0000000000000000000000000000000000000000000000000";
  const passwordMatches = await verifySecret(user?.passwordHash ?? dummyHash, input.password);

  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  if (user.status === "BLOCKED") {
    throw new AppError(
      "This account has been suspended. Contact support if you believe this is a mistake.",
      403,
      "ACCOUNT_BLOCKED",
    );
  }

  if (user.status === "UNVERIFIED") {
    throw new AppError(
      "Please verify your email before logging in.",
      403,
      "EMAIL_NOT_VERIFIED",
    );
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await prisma.auditLog.create({
    data: { userId: user.id, action: "LOGIN", entityType: "User", entityId: user.id, ipAddress: ctx.ip },
  });

  return issueSession(user.id, ctx.userAgent, ctx.ip);
}

export async function refreshSession(rawRefreshToken: string, ctx: { userAgent?: string; ip?: string }) {
  const tokenHash = hashRefreshToken(rawRefreshToken);

  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    throw new AppError("Session expired. Please log in again.", 401, "REFRESH_INVALID");
  }

  // Rotation: revoke the used token, mint a new one, link them for audit trail.
  const { accessToken, refreshToken, user } = await issueSession(existing.userId, ctx.userAgent, ctx.ip);

  const newTokenHash = hashRefreshToken(refreshToken);
  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date(), replacedById: newTokenHash },
  });

  return { accessToken, refreshToken, user };
}

export async function logout(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) return;
  const tokenHash = hashRefreshToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function forgotPassword(email: string) {
  return resendOtp(email, "PASSWORD_RESET");
}

export async function resetPassword(input: ResetPasswordInput) {
  await consumeOtp(input.email, "PASSWORD_RESET", input.otp);

  const passwordHash = await hashSecret(input.newPassword);

  const user = await prisma.user.update({
    where: { email: input.email },
    data: { passwordHash },
  });

  // Reset = assume compromise risk; kill every existing session.
  await prisma.refreshToken.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function acceptInvite(token: string, currentUserId: string) {
  const tokenHash = hashRefreshToken(token); // reuse the same sha256 helper for opaque tokens

  const invite = await prisma.orgInvite.findUnique({ where: { tokenHash } });

  if (!invite || invite.status !== "PENDING" || invite.expiresAt < new Date()) {
    throw new AppError("This invite is invalid or has expired.", 400, "INVITE_INVALID");
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: currentUserId } });

  if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
    throw new AppError("This invite was sent to a different email address.", 403, "INVITE_EMAIL_MISMATCH");
  }

  await prisma.$transaction([
    prisma.membership.upsert({
      where: { userId_organizationId: { userId: user.id, organizationId: invite.organizationId } },
      create: { userId: user.id, organizationId: invite.organizationId, role: invite.role },
      update: { role: invite.role },
    }),
    prisma.orgInvite.update({ where: { id: invite.id }, data: { status: "ACCEPTED" } }),
  ]);

  return { organizationId: invite.organizationId };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      platformRole: true,
      status: true,
      emailVerifiedAt: true,
      createdAt: true,
      memberships: {
        select: {
          role: true,
          organization: { select: { id: true, name: true, slug: true, logoUrl: true } },
        },
      },
    },
  });

  return user;
}
