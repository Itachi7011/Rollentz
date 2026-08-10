import app from "./app";
import { env } from "./config/env";
import { prisma } from "@rollentz/db";

const server = app.listen(env.PORT, () => {
  console.log(`🛡️  admin-service listening on http://localhost:${env.PORT}`);
  console.log(`   Frontend origin: ${env.FRONTEND_URL}`);
});

async function shutdown(signal: string) {
  console.log(`\n${signal} received — shutting down admin-service gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
