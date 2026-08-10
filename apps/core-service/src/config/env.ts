import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4003),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Must match auth-service's JWT_ACCESS_SECRET exactly — core-service verifies
  // the same access tokens locally rather than calling auth-service per request.
  JWT_ACCESS_SECRET: z.string().min(32),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  // Optional — real AI calls. Every AI-touching feature has a deterministic
  // fallback and works correctly with this unset.
  OPENAI_API_KEY: z.string().optional(),

  APP_NAME: z.string().default("Rollentz"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment configuration for core-service:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isAIConfigured = Boolean(env.OPENAI_API_KEY);
