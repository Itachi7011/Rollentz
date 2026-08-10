import { env } from "../config/env";

interface ServiceHealth {
  name: string;
  url: string;
  status: "up" | "down";
  responseTimeMs: number | null;
}

async function checkService(name: string, baseUrl: string): Promise<ServiceHealth> {
  const start = Date.now();
  try {
    const res = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(3000) });
    return { name, url: baseUrl, status: res.ok ? "up" : "down", responseTimeMs: Date.now() - start };
  } catch {
    return { name, url: baseUrl, status: "down", responseTimeMs: null };
  }
}

export async function getSystemHealth() {
  const [auth, core] = await Promise.all([
    checkService("auth-service", env.AUTH_SERVICE_URL),
    checkService("core-service", env.CORE_SERVICE_URL),
  ]);

  return { services: [auth, core], checkedAt: new Date().toISOString() };
}
