import app from "./app";
import { env, isEmailConfigured } from "./config/env";
import { prisma } from "@rollentz/db";

const server = app.listen(env.PORT, () => {
  console.log(`🔐 auth-service listening on http://localhost:${env.PORT}`);
  console.log(`   Frontend origin: ${env.FRONTEND_URL}`);
  console.log(
    isEmailConfigured
      ? "   Email: SendGrid configured ✅"
      : "   Email: SendGrid NOT configured — OTPs/emails will print to this console ⚠️",
  );
});

async function shutdown(signal: string) {
  console.log(`\n${signal} received — shutting down auth-service gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  // Force-exit if something hangs
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
