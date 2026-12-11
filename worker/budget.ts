import { type Env, ApiError, intVar } from "./env";
import { accountNeuronsToday } from "./analytics";

export interface Reservation {
  day: string;
  neurons: number;
  kind: "public" | "promo";
}

export function settings(env: Env) {
  return {
    perGeneration: intVar(env.NEURONS_PER_GENERATION, 110),
    publicCap: intVar(env.PUBLIC_DAILY_NEURONS, 6000),
    totalCap: intVar(env.TOTAL_DAILY_NEURONS, 8000),
    accountGuard: intVar(env.ACCOUNT_DAILY_NEURONS_GUARD, 9500),
  };
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

export function resetsAt(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}

export function budgetExhausted() {
  return new ApiError(
    429,
    "Sorry! We've hit today's free AI limit. It resets at 00:00 UTC — try again tomorrow.",
    { code: "daily_budget_exhausted", resetsAt: resetsAt() },
  );
}

/** True when the optional account-wide guard says the shared free tier is (nearly) spent. */
export async function accountGuardTripped(env: Env) {
  const used = await accountNeuronsToday(env);
  return used !== null && used >= settings(env).accountGuard;
}

/**
 * Atomically reserve neurons BEFORE calling the model. One UPSERT statement whose WHERE guard
 * (evaluated inside the same write) enforces the caps, so concurrent requests cannot exceed them.
 * Public: public_neurons <= PUBLIC and public+promo <= TOTAL. Promo: public+promo <= TOTAL.
 */
export async function reserve(env: Env, kind: Reservation["kind"]): Promise<Reservation> {
  const { perGeneration: n, publicCap, totalCap } = settings(env);
  const day = utcDay();
  const isPublic = kind === "public" ? 1 : 0;
  const row = await env.DB.prepare(
    `INSERT INTO daily_usage (day, public_neurons, promo_neurons)
     SELECT ?1, ?2 * ?4, ?2 * (1 - ?4)
     WHERE ?2 <= ?3 AND (?4 = 0 OR ?2 <= ?5)
     ON CONFLICT (day) DO UPDATE SET
       public_neurons = public_neurons + ?2 * ?4,
       promo_neurons = promo_neurons + ?2 * (1 - ?4)
     WHERE public_neurons + promo_neurons + ?2 <= ?3
       AND (?4 = 0 OR public_neurons + ?2 <= ?5)
     RETURNING public_neurons, promo_neurons`,
  ).bind(day, n, totalCap, isPublic, publicCap).first();
  if (!row) throw budgetExhausted();
  return { day, neurons: n, kind };
}

export async function refund(env: Env, r: Reservation) {
  const column = r.kind === "public" ? "public_neurons" : "promo_neurons";
  await env.DB.prepare(`UPDATE daily_usage SET ${column} = MAX(0, ${column} - ?1) WHERE day = ?2`)
    .bind(r.neurons, r.day).run();
}

export async function publicRemaining(env: Env) {
  const { publicCap, totalCap } = settings(env);
  const row = await env.DB.prepare("SELECT public_neurons AS p, promo_neurons AS c FROM daily_usage WHERE day = ?1")
    .bind(utcDay()).first<{ p: number; c: number }>();
  const p = row?.p ?? 0;
  const c = row?.c ?? 0;
  return Math.max(0, Math.min(publicCap - p, totalCap - p - c));
}
