import app from "./app";
import { env, isAIConfigured } from "./config/env";
import { prisma } from "@rollentz/db";

const server = app.listen(env.PORT, () => {
  console.log(`🚀 core-service listening on http://localhost:${env.PORT}`);
  console.log(`   Frontend origin: ${env.FRONTEND_URL}`);
  console.log(
    isAIConfigured
      ? "   AI: OpenAI configured ✅"
      : "   AI: OPENAI_API_KEY not set — rollout suggestions & anomaly detection will use deterministic fallbacks ⚠️",
  );
});

async function shutdown(signal: string) {
  console.log(`\n${signal} received — shutting down core-service gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
