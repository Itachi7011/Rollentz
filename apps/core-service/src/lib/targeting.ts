import crypto from "crypto";

type Attributes = Record<string, string | number | boolean>;

interface SegmentRuleLike {
  attribute: string;
  operator: string;
  value: unknown;
}

interface TargetingRuleLike {
  id: string;
  priority: number;
  segmentId: string | null;
  attribute: string | null;
  operator: string;
  value: unknown;
  servedVariationId: string;
  rolloutPercentage: number | null;
  segment?: { rules: SegmentRuleLike[] } | null;
}

interface FlagEnvConfigLike {
  enabled: boolean;
  defaultVariationId: string;
  offVariationId: string;
  rolloutPercentage: number;
}

export interface EvaluationResult {
  variationId: string;
  reason: "OFF" | "RULE_MATCH" | "PERCENTAGE_ROLLOUT" | "DEFAULT";
  ruleId?: string;
}

/**
 * Deterministic, stable bucketing: the SAME externalUserId always lands in
 * the SAME bucket for a given flag/rule salt, so a user doesn't flicker
 * between variations across requests as rollout % is adjusted upward. This
 * is the same core idea every gradual-rollout system (LaunchDarkly, Split,
 * Statsig) relies on.
 */
export function bucketOf(externalUserId: string, salt: string): number {
  const hash = crypto.createHash("sha1").update(`${salt}:${externalUserId}`).digest();
  // Use the first 4 bytes as a uint32, map into 0-99.
  const n = hash.readUInt32BE(0);
  return n % 100;
}

function matchesCondition(operator: string, actual: unknown, expected: unknown): boolean {
  switch (operator) {
    case "EQUALS":
      return actual === expected;
    case "NOT_EQUALS":
      return actual !== expected;
    case "IN":
      return Array.isArray(expected) && expected.includes(actual);
    case "NOT_IN":
      return Array.isArray(expected) && !expected.includes(actual);
    case "CONTAINS":
      return typeof actual === "string" && typeof expected === "string" && actual.includes(expected);
    case "GREATER_THAN":
      return typeof actual === "number" && typeof expected === "number" && actual > expected;
    case "LESS_THAN":
      return typeof actual === "number" && typeof expected === "number" && actual < expected;
    case "PERCENTAGE_ROLLOUT":
      return true; // audience gate is the rollout percentage itself, not attribute comparison
    default:
      return false;
  }
}

function matchesSegment(segment: { rules: SegmentRuleLike[] }, attributes: Attributes): boolean {
  // AND-combined: every rule in the segment must match.
  return segment.rules.every((r) => matchesCondition(r.operator, attributes[r.attribute], r.value));
}

function ruleAudienceMatches(rule: TargetingRuleLike, attributes: Attributes): boolean {
  if (rule.segmentId && rule.segment) {
    return matchesSegment(rule.segment, attributes);
  }
  if (rule.attribute) {
    return matchesCondition(rule.operator, attributes[rule.attribute], rule.value);
  }
  // A PERCENTAGE_ROLLOUT rule with no attribute/segment applies to everyone,
  // gated purely by rule.rolloutPercentage below.
  return rule.operator === "PERCENTAGE_ROLLOUT";
}

/**
 * Evaluates a single flag for a single end-user against its environment
 * config and ordered targeting rules. Pure function — no DB access — so it's
 * trivially unit-testable and reusable from both the live evaluation
 * endpoint and any "test this flag" dashboard tooling.
 */
export function evaluateFlag(
  flagKey: string,
  config: FlagEnvConfigLike,
  rules: TargetingRuleLike[],
  externalUserId: string,
  attributes: Attributes = {},
): EvaluationResult {
  if (!config.enabled) {
    return { variationId: config.offVariationId, reason: "OFF" };
  }

  const orderedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of orderedRules) {
    if (!ruleAudienceMatches(rule, attributes)) continue;

    if (rule.rolloutPercentage == null) {
      return { variationId: rule.servedVariationId, reason: "RULE_MATCH", ruleId: rule.id };
    }

    const bucket = bucketOf(externalUserId, `${flagKey}:${rule.id}`);
    if (bucket < rule.rolloutPercentage) {
      return { variationId: rule.servedVariationId, reason: "RULE_MATCH", ruleId: rule.id };
    }
    // Matched the audience but missed this rule's rollout slice — fall
    // through to the next rule rather than stopping here.
  }

  if (config.rolloutPercentage >= 100) {
    return { variationId: config.defaultVariationId, reason: "DEFAULT" };
  }
  if (config.rolloutPercentage <= 0) {
    return { variationId: config.offVariationId, reason: "DEFAULT" };
  }

  const bucket = bucketOf(externalUserId, `${flagKey}:__default__`);
  return bucket < config.rolloutPercentage
    ? { variationId: config.defaultVariationId, reason: "PERCENTAGE_ROLLOUT" }
    : { variationId: config.offVariationId, reason: "PERCENTAGE_ROLLOUT" };
}
