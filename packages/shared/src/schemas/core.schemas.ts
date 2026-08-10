import { z } from "zod";

const slugField = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9][a-z0-9-_]*$/, "Use lowercase letters, numbers, hyphens, or underscores only");

// ---- Projects & Environments ------------------------------------------

export const createProjectSchema = z.object({
   organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const createEnvironmentSchema = z.object({
  name: z.string().trim().min(2).max(60),
  key: slugField,
  type: z.enum(["DEVELOPMENT", "STAGING", "PRODUCTION", "CUSTOM"]).default("CUSTOM"),
});
export type CreateEnvironmentInput = z.infer<typeof createEnvironmentSchema>;

export const createApiKeySchema = z.object({
  name: z.string().trim().min(2).max(60),
  type: z.enum(["SERVER", "CLIENT"]),
});
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;

// ---- Feature Flags -------------------------------------------------------

const variationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  value: z.union([z.boolean(), z.string(), z.number(), z.record(z.any())]),
});

export const createFlagSchema = z
  .object({
    key: slugField,
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).optional(),
    type: z.enum(["BOOLEAN", "STRING", "NUMBER", "JSON"]).default("BOOLEAN"),
    variations: z.array(variationSchema).min(2).max(20),
  })
  .refine(
    (data) => (data.type === "BOOLEAN" ? data.variations.length === 2 : true),
    { message: "Boolean flags must have exactly 2 variations (on/off)", path: ["variations"] },
  );
export type CreateFlagInput = z.infer<typeof createFlagSchema>;

export const updateFlagSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});
export type UpdateFlagInput = z.infer<typeof updateFlagSchema>;

export const updateFlagEnvironmentConfigSchema = z.object({
  enabled: z.boolean().optional(),
  defaultVariationId: z.string().min(1).optional(),
  offVariationId: z.string().min(1).optional(),
  rolloutPercentage: z.number().int().min(0).max(100).optional(),
});
export type UpdateFlagEnvironmentConfigInput = z.infer<typeof updateFlagEnvironmentConfigSchema>;

export const ruleOperatorEnum = z.enum([
  "EQUALS",
  "NOT_EQUALS",
  "IN",
  "NOT_IN",
  "CONTAINS",
  "GREATER_THAN",
  "LESS_THAN",
  "PERCENTAGE_ROLLOUT",
]);

export const createTargetingRuleSchema = z.object({
  segmentId: z.string().optional(),
  priority: z.number().int().min(0).max(1000),
  attribute: z.string().trim().max(60).optional(),
  operator: ruleOperatorEnum,
  value: z.any().optional(),
  servedVariationId: z.string().min(1),
  rolloutPercentage: z.number().int().min(0).max(100).optional(),
});
export type CreateTargetingRuleInput = z.infer<typeof createTargetingRuleSchema>;

// ---- Segments --------------------------------------------------------

const segmentRuleSchema = z.object({
  attribute: z.string().trim().min(1).max(60),
  operator: ruleOperatorEnum,
  value: z.any(),
});

export const createSegmentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  rules: z.array(segmentRuleSchema).min(1).max(20),
});
export type CreateSegmentInput = z.infer<typeof createSegmentSchema>;

// ---- Experiments -------------------------------------------------------

export const createExperimentSchema = z.object({
  flagId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  hypothesis: z.string().trim().max(500).optional(),
  trafficAllocation: z.number().int().min(1).max(100).default(100),
});
export type CreateExperimentInput = z.infer<typeof createExperimentSchema>;

export const createGoalSchema = z.object({
  name: z.string().trim().min(2).max(80),
  eventKey: slugField,
  isPrimary: z.boolean().default(false),
});
export type CreateGoalInput = z.infer<typeof createGoalSchema>;

export const experimentStatusSchema = z.object({
  status: z.enum(["DRAFT", "RUNNING", "PAUSED", "COMPLETED", "ARCHIVED"]),
});

// ---- SDK Evaluation ----------------------------------------------------

export const evaluateFlagsSchema = z.object({
  externalUserId: z.string().trim().min(1).max(200),
  attributes: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  flagKeys: z.array(slugField).optional(), // omit to evaluate every active flag in the environment
});
export type EvaluateFlagsInput = z.infer<typeof evaluateFlagsSchema>;

export const trackConversionSchema = z.object({
  experimentId: z.string().min(1),
  eventKey: slugField,
  externalUserId: z.string().trim().min(1).max(200),
  value: z.number().optional(),
});
export type TrackConversionInput = z.infer<typeof trackConversionSchema>;
