export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LENGTH = 6;

export const ACCESS_TOKEN_COOKIE = "rlz_access";
export const REFRESH_TOKEN_COOKIE = "rlz_refresh";

export const DEFAULT_PLAN_LIMITS = {
  FREE: {
    maxProjects: 1,
    maxEnvironmentsPerProject: 2,
    maxFlagsPerProject: 10,
    maxSeats: 2,
    maxMonthlyEvaluations: 50_000,
    maxExperiments: 1,
  },
  STARTER: {
    maxProjects: 3,
    maxEnvironmentsPerProject: 4,
    maxFlagsPerProject: 50,
    maxSeats: 5,
    maxMonthlyEvaluations: 500_000,
    maxExperiments: 5,
  },
  PRO: {
    maxProjects: 10,
    maxEnvironmentsPerProject: 8,
    maxFlagsPerProject: 250,
    maxSeats: 20,
    maxMonthlyEvaluations: 5_000_000,
    maxExperiments: 25,
  },
  ENTERPRISE: {
    maxProjects: 999,
    maxEnvironmentsPerProject: 999,
    maxFlagsPerProject: 999,
    maxSeats: 999,
    maxMonthlyEvaluations: 999_999_999,
    maxExperiments: 999,
  },
} as const;

export const ORG_ROLES = ["OWNER", "ADMIN", "MEMBER", "VIEWER"] as const;
export type OrgRoleValue = (typeof ORG_ROLES)[number];

export const PLATFORM_ROLES = ["USER", "SUPPORT_ADMIN", "PLATFORM_ADMIN"] as const;

export const API_KEY_TYPES = ["SERVER", "CLIENT"] as const;
export type ApiKeyTypeValue = (typeof API_KEY_TYPES)[number];
