import { type Env, ApiError } from "./env";

// Codes are either personal (the part of an email before the @, e.g. "augusto.e" or "juan2")
// or random batch codes ("xxxx-xxxx-xxxx"). Both are compared case-insensitively.
const codePattern = /^[a-z0-9._-]{1,64}$/;

export function promoInvalid() {
  return new ApiError(403, "This promo code is invalid, expired or already used up.", { code: "promo_invalid" });
}

/** Lowercase and drop whitespace. Must match scripts/mint-promo-codes.mjs. */
export function normalizeCode(input: string) {
  return input.toLowerCase().replace(/\s/g, "");
}

async function hashCode(env: Env, normalized: string) {
  if (!env.PROMO_PEPPER) throw new Error("PROMO_PEPPER is not configured");
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.PROMO_PEPPER), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(normalized)));
  return Array.from(mac, b => b.toString(16).padStart(2, "0")).join("");
}

/** Returns the hash to look up, or throws the generic promo_invalid for malformed input. */
async function lookupHash(env: Env, input: unknown) {
  if (typeof input !== "string" || input.length > 64) throw promoInvalid();
  const normalized = normalizeCode(input);
  if (!codePattern.test(normalized)) throw promoInvalid();
  return hashCode(env, normalized);
}

export async function limitPromoAttempts(env: Env, ip: string) {
  if (!(await env.PROMO_LIMIT.limit({ key: ip })).success) {
    throw new ApiError(429, "Too many promo code attempts. Please wait a minute.", { code: "rate_limited" });
  }
}

/** Validate and consume one use atomically. Same error for unknown, expired and used-up codes. */
export async function consumePromo(env: Env, input: unknown) {
  const hash = await lookupHash(env, input);
  const row = await env.DB.prepare(
    `UPDATE promo_codes SET uses_left = uses_left - 1, last_used_at = ?1
     WHERE hash = ?2 AND uses_left > 0 AND expires_at > ?1
     RETURNING uses_left`,
  ).bind(new Date().toISOString(), hash).first<{ uses_left: number }>();
  if (!row) throw promoInvalid();
  return { hash, usesLeft: row.uses_left };
}

export async function refundPromo(env: Env, hash: string) {
  await env.DB.prepare("UPDATE promo_codes SET uses_left = uses_left + 1 WHERE hash = ?1").bind(hash).run();
}

/** Read-only check: does not consume a use. */
export async function checkPromo(env: Env, input: unknown) {
  let hash: string;
  try {
    hash = await lookupHash(env, input);
  } catch (error) {
    if (error instanceof ApiError) return { valid: false, usesLeft: 0 };
    throw error;
  }
  const row = await env.DB.prepare("SELECT uses_left FROM promo_codes WHERE hash = ?1 AND uses_left > 0 AND expires_at > ?2")
    .bind(hash, new Date().toISOString()).first<{ uses_left: number }>();
  return { valid: !!row, usesLeft: row?.uses_left ?? 0 };
}
