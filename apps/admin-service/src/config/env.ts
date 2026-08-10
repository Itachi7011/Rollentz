import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4002),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Must match auth-service's JWT_ACCESS_SECRET exactly.
  JWT_ACCESS_SECRET: z.string().min(32),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  AUTH_SERVICE_URL: z.string().url().default("http://localhost:4001"),
  CORE_SERVICE_URL: z.string().url().default("http://localhost:4003"),

  APP_NAME: z.string().default("Rollentz"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment configuration for admin-service:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
