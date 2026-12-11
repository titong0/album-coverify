import type { Env } from "./env";

// Optional account-wide guard. Workers AI's free tier (10k neurons/day) is shared by every project
// on the account, so ask Cloudflare's GraphQL Analytics API how much was used today (UTC).
// Cached ~60 s in isolate memory; any failure means "unknown" and never blocks users.
const ttlMs = 60_000;
let cache: { at: number; neurons: number | null } | null = null;
let inflight: Promise<number | null> | null = null;

const query = `query ($account: String!, $from: Time!, $to: Time!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      aiInferenceAdaptiveGroups(limit: 1, filter: { datetime_geq: $from, datetime_lt: $to }) {
        sum { totalNeurons }
      }
    }
  }
}`;

async function fetchNeurons(account: string, token: string): Promise<number | null> {
  try {
    const now = new Date();
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const to = new Date(from.getTime() + 86_400_000);
    const response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        variables: { account, from: from.toISOString(), to: to.toISOString() },
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json<{
      data?: { viewer?: { accounts?: { aiInferenceAdaptiveGroups?: { sum?: { totalNeurons?: number } }[] }[] } };
      errors?: { message?: string }[] | null;
    }>();
    if (body.errors?.length) throw new Error(body.errors[0].message || "GraphQL error");
    const groups = body.data?.viewer?.accounts?.[0]?.aiInferenceAdaptiveGroups;
    if (!groups) throw new Error("Unexpected analytics response");
    const total = Number(groups[0]?.sum?.totalNeurons ?? 0);
    if (!Number.isFinite(total) || total < 0) throw new Error("Unexpected neuron total");
    return total;
  } catch (error) {
    console.warn("Account neuron guard skipped: analytics query failed:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

/** Today's account-wide Workers AI neurons, or null when the guard is not configured or unavailable. */
export async function accountNeuronsToday(env: Env): Promise<number | null> {
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) return null;
  if (cache && Date.now() - cache.at < ttlMs) return cache.neurons;
  inflight ??= fetchNeurons(env.CF_ACCOUNT_ID, env.CF_ANALYTICS_TOKEN).then(neurons => {
    cache = { at: Date.now(), neurons };
    return neurons;
  }).finally(() => { inflight = null; });
  return inflight;
}
