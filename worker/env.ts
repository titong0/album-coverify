export interface Env {
  ASSETS: Fetcher;
  AI: Ai;
  DB: D1Database;
  IP_LIMIT: RateLimit;
  PROMO_LIMIT: RateLimit;
  AI_PROVIDER?: string;
  NEURONS_PER_GENERATION?: string;
  PUBLIC_DAILY_NEURONS?: string;
  TOTAL_DAILY_NEURONS?: string;
  ACCOUNT_DAILY_NEURONS_GUARD?: string;
  CF_ACCOUNT_ID?: string;
  /** Secret. Needs "Account Analytics: Read". Optional. */
  CF_ANALYTICS_TOKEN?: string;
  /** Secret. Pepper for the promo-code HMAC. */
  PROMO_PEPPER?: string;
  TURNSTILE_SECRET?: string;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly extra: Record<string, unknown> = {}) {
    super(message);
  }
}

export function intVar(value: string | undefined, fallback: number) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("Invalid numeric setting");
  return n;
}
