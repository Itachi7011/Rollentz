import argon2 from "argon2";

// argon2id is the current OWASP-recommended variant — resistant to both
// GPU-cracking and side-channel attacks, unlike bcrypt/scrypt alone.
const HASH_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19456, // ~19 MB, OWASP minimum recommendation
  timeCost: 2,
  parallelism: 1,
};

export async function hashSecret(plain: string): Promise<string> {
  return argon2.hash(plain, HASH_OPTIONS);
}

export async function verifySecret(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    // Malformed hash or verification failure — treat as "not matched", never throw
    // into caller so a bad hash can't be used to fingerprint accounts.
    return false;
  }
}
