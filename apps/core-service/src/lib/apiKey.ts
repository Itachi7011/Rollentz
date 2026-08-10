import crypto from "crypto";
import type { ApiKeyTypeValue } from "@rollentz/shared";

/**
 * API keys use a deterministic SHA-256 hash (not argon2) because the
 * evaluation endpoint needs to look a key up by exact hash match on every
 * SDK call — argon2's salted output can't be indexed/queried directly.
 * The raw key is shown to the user exactly once at creation time.
 */
export function generateApiKey(type: ApiKeyTypeValue): { raw: string; hash: string; prefix: string } {
  const envTag = type === "SERVER" ? "server" : "client";
  const random = crypto.randomBytes(24).toString("base64url");
  const raw = `rlz_${envTag}_${random}`;
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  const prefix = raw.slice(0, 14); // enough to recognize in a list, not enough to reconstruct

  return { raw, hash, prefix };
}

export function hashApiKey(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}
