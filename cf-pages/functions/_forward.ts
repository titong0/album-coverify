interface Env { API: Fetcher }
// Forward the request unchanged to the Worker (which owns AI, D1 and rate limits).
export const forward: PagesFunction<Env> = ({ request, env }) => env.API.fetch(request);
