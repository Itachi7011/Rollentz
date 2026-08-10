import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

// Mirrors packages/shared/src/constants — kept as plain numbers here since
// the seed script runs standalone, outside the app build graph.
const PLANS = [
  {
    tier: "FREE" as const,
    name: "Free",
    priceMonthlyCents: 0,
    priceYearlyCents: 0,
    maxProjects: 1,
    maxEnvironmentsPerProject: 2,
    maxFlagsPerProject: 10,
    maxSeats: 2,
    maxMonthlyEvaluations: 50_000,
    maxExperiments: 1,
  },
  {
    tier: "STARTER" as const,
    name: "Starter",
    priceMonthlyCents: 2900,
    priceYearlyCents: 29000,
    maxProjects: 3,
    maxEnvironmentsPerProject: 4,
    maxFlagsPerProject: 50,
    maxSeats: 5,
    maxMonthlyEvaluations: 500_000,
    maxExperiments: 5,
  },
  {
    tier: "PRO" as const,
    name: "Pro",
    priceMonthlyCents: 9900,
    priceYearlyCents: 99000,
    maxProjects: 10,
    maxEnvironmentsPerProject: 8,
    maxFlagsPerProject: 250,
    maxSeats: 20,
    maxMonthlyEvaluations: 5_000_000,
    maxExperiments: 25,
  },
  {
    tier: "ENTERPRISE" as const,
    name: "Enterprise",
    priceMonthlyCents: 0, // "Talk to us" — custom pricing, not self-serve
    priceYearlyCents: 0,
    maxProjects: 999,
    maxEnvironmentsPerProject: 999,
    maxFlagsPerProject: 999,
    maxSeats: 999,
    maxMonthlyEvaluations: 999_999_999,
    maxExperiments: 999,
  },
];

const KNOWLEDGE_ARTICLES = [
  {
    title: "OTP emails aren't arriving",
    category: "Email & Auth",
    problem: "Users report they never receive their signup/login verification code.",
    solution:
      "Check that SENDGRID_API_KEY and SENDGRID_FROM_EMAIL are set in auth-service's environment. If either is missing, auth-service intentionally falls back to printing the OTP to its own console instead of sending an email — this is expected behavior during development, not a bug. Check the auth-service terminal output for a line starting with '📧 EMAIL FALLBACK'.",
    tags: ["sendgrid", "otp", "email"],
  },
  {
    title: "AI rollout suggestions always show 'rule-based' instead of 'AI'",
    category: "AI Features",
    problem: "The rollout suggestion card on a flag's detail page never shows the AI-generated reasoning.",
    solution:
      "This means OPENAI_API_KEY isn't set in core-service's environment, or the OpenAI call failed and silently fell back — check core-service logs for '[ai] OpenAI call failed'. This fallback is intentional: the feature works correctly either way, just with rule-based logic instead of a model call.",
    tags: ["openai", "ai", "fallback"],
  },
  {
    title: "A flag isn't evaluating the way I expect for a specific user",
    category: "Flags & Targeting",
    problem: "A user reports seeing the wrong variation of a flag despite the rollout percentage or targeting rules.",
    solution:
      "Rollout bucketing is deterministic per externalUserId + flag key, not random — the same user always lands in the same bucket. Confirm you're passing the same externalUserId consistently from your app. Also check targeting rule priority order (lower priority number = evaluated first) and whether the flag is actually enabled in the environment you're testing against.",
    tags: ["flags", "targeting", "rollout"],
  },
  {
    title: "A webhook isn't firing",
    category: "Webhooks",
    problem: "An endpoint registered under Project Settings never receives a POST request.",
    solution:
      "Confirm the webhook is subscribed to the event that actually occurred (flag.toggled vs flag.rollout_changed vs flag.created vs experiment.status_changed) and that isActive is true. Webhook delivery has a 5-second timeout and fails silently from the triggering action's perspective — check core-service logs for '[webhooks] Delivery failed' to see the underlying error.",
    tags: ["webhooks", "events"],
  },
  {
    title: "An experiment shows no results",
    category: "Experiments",
    problem: "The results chart on an experiment's detail page is empty even after traffic has flowed.",
    solution:
      "Results only populate once the experiment status is RUNNING and the SDK is calling POST /sdk/experiments/:id/assign for real end users. Users outside the configured trafficAllocation percentage are intentionally excluded from the experiment. Also confirm at least one goal has been added — conversions are tracked per goal via POST /sdk/track.",
    tags: ["experiments", "results"],
  },
  {
    title: "API key returns 401 Invalid or revoked API key",
    category: "API & SDK",
    problem: "SDK calls to /sdk/evaluate fail with an authentication error.",
    solution:
      "Double check the X-Api-Key header value matches a key that hasn't been revoked, and that it belongs to the correct environment (a Development key won't evaluate flags configured under Production). Revoked keys are permanently invalid — generate a new one from Project Settings.",
    tags: ["api-keys", "sdk", "401"],
  },
  {
    title: "'prisma generate' fails with a 403 / checksum error",
    category: "Local Development",
    problem: "Running the Prisma generate or migrate commands fails trying to download the query engine binary.",
    solution:
      "This means your network (or a sandboxed/restricted environment) is blocking access to binaries.prisma.sh. On a normal developer machine with regular internet access this resolves itself — if you're behind a corporate proxy or firewall, allowlist that domain, or set PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 as a last resort for checksum-only failures.",
    tags: ["prisma", "setup", "network"],
  },
  {
    title: "A newly created project has no environments in the dropdown",
    category: "Projects & Environments",
    problem: "The environment selector on a project page appears empty.",
    solution:
      "Every project automatically gets a 'Development' environment on creation — if it's missing, check that the project creation request actually succeeded (look for a 201 response) and that you're viewing the correct project ID. Additional environments can be added from Project Settings.",
    tags: ["projects", "environments"],
  },
];

async function main() {
  console.log("🌱 Seeding Rollentz database...\n");

  for (const plan of PLANS) {
    await prisma.plan.upsert({
      where: { tier: plan.tier },
      create: plan,
      update: plan,
    });
    console.log(`  ✓ Plan: ${plan.tier}`);
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@rollentz.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe!12345";
  const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });

  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: "Platform Admin",
      passwordHash,
      platformRole: "PLATFORM_ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
    update: {}, // never overwrite an existing admin's password on re-seed
  });
  console.log(`  ✓ Bootstrap admin: ${adminEmail}`);

  for (const article of KNOWLEDGE_ARTICLES) {
    const existing = await prisma.seedKnowledgeArticle.findFirst({ where: { title: article.title } });
    if (existing) {
      await prisma.seedKnowledgeArticle.update({ where: { id: existing.id }, data: article });
    } else {
      await prisma.seedKnowledgeArticle.create({ data: article });
    }
  }
  console.log(`  ✓ Knowledge base articles: ${KNOWLEDGE_ARTICLES.length}`);

  console.log("\n✅ Seed complete.");
  console.log(`\n⚠️  Bootstrap admin credentials (change this password after first login):`);
  console.log(`   Email:    ${adminEmail}`);
  console.log(`   Password: ${adminPassword}`);
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.log(`   (Set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD env vars before seeding to use your own.)`);
  }
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
