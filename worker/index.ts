import { imageSize } from "image-size";
import { buildPrompt } from "./prompts";
import { cloudflareProvider } from "./providers/cloudflare";
import { mockFailProvider, mockProvider } from "./providers/mock";
import { type Env, ApiError } from "./env";
import { accountGuardTripped, budgetExhausted, publicRemaining, refund, reserve, resetsAt, settings } from "./budget";
import { checkPromo, consumePromo, limitPromoAttempts, refundPromo } from "./promo";

const maxImageBytes = 1_500_000;
const maxFormBytes = maxImageBytes + 16_384;
const noStore = { "Cache-Control": "no-store" };

async function readForm(request: Request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new ApiError(400, "Expected multipart/form-data.");
  }
  if (Number(request.headers.get("Content-Length")) > maxFormBytes) throw new ApiError(413, "Upload too large.");
  // Bound chunked uploads too, before asking the multipart parser to buffer them.
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxFormBytes) {
      await reader.cancel();
      throw new ApiError(413, "Upload too large.");
    }
    chunks.push(value);
  }
  try {
    return await new Response(new Blob(chunks), { headers: { "Content-Type": contentType } }).formData();
  } catch {
    throw new ApiError(400, "Invalid multipart body.");
  }
}

function flag(form: FormData, key: string) {
  const value = form.get(key);
  if (value === null || value === "false") return false;
  if (value === "true") return true;
  throw new ApiError(400, `Invalid ${key}; expected true or false.`);
}

async function readImage(file: File | string | null) {
  if (!file || typeof file === "string") throw new ApiError(400, "Expected an image file.");
  if (file.size > maxImageBytes) throw new ApiError(413, "Image exceeds 1.5 MB.");
  const image = new Uint8Array(await file.arrayBuffer());
  const jpeg = file.type === "image/jpeg" && image[0] === 255 && image[1] === 216 && image[2] === 255;
  const png = file.type === "image/png" && [137,80,78,71,13,10,26,10].every((v, i) => image[i] === v);
  if (!jpeg && !png) throw new ApiError(400, "Expected JPEG or PNG with matching MIME type.");
  let dimensions;
  try {
    dimensions = imageSize(image);
  } catch {
    throw new ApiError(400, "Invalid image header.");
  }
  if (!dimensions.width || dimensions.width !== dimensions.height) throw new ApiError(400, "Expected a square image.");
  // FLUX.2 klein requires input images smaller than 512 px; the client sends 510x510.
  if (dimensions.width >= 512) throw new ApiError(413, "Image must be smaller than 512 pixels.");
  return { image, mime: file.type };
}

async function verifyTurnstile(secret: string, token: File | string | null, ip: string) {
  if (typeof token !== "string" || !token || token.length > 2048) throw new ApiError(400, "Missing or invalid Turnstile token.");
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  if (!response.ok) throw new Error("Turnstile unavailable");
  const result = await response.json<{ success: boolean }>();
  if (!result.success) throw new ApiError(400, "Turnstile verification failed.");
}

const providers = { mock: () => mockProvider, "mock-fail": () => mockFailProvider };

async function generate(request: Request, env: Env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await env.IP_LIMIT.limit({ key: ip })).success) throw new ApiError(429, "Too many requests.", { code: "rate_limited" });
  const form = await readForm(request);
  const pose = flag(form, "pose");
  const laugh = pose && flag(form, "laugh");
  if (form.has("prompt")) throw new ApiError(400, "Custom prompts are not supported.");
  const { image, mime } = await readImage(form.get("image"));
  const providerName = env.AI_PROVIDER ?? "cloudflare";
  if (providerName !== "cloudflare" && !(providerName in providers)) throw new Error("Unknown AI provider");
  if (env.TURNSTILE_SECRET) await verifyTurnstile(env.TURNSTILE_SECRET, form.get("turnstileToken"), ip);
  const promoField = form.get("promoCode");
  const hasPromo = promoField !== null && promoField !== "";
  if (hasPromo) await limitPromoAttempts(env, ip);
  settings(env); // fail early on invalid numeric settings
  if (await accountGuardTripped(env)) throw budgetExhausted();

  // Consume the promo use first (atomic), then reserve neurons; undo whichever step succeeded if a later one fails.
  const promo = hasPromo ? await consumePromo(env, promoField) : null;
  let reservation;
  try {
    reservation = await reserve(env, promo ? "promo" : "public");
  } catch (error) {
    if (promo) await refundPromo(env, promo.hash).catch(e => console.error("Promo refund failed", e));
    throw error;
  }
  try {
    const provider = providerName === "cloudflare" ? cloudflareProvider(env.AI) : providers[providerName as keyof typeof providers]();
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
    const result = await provider.generate({ image, mime, prompt: buildPrompt(pose, laugh), seed });
    const headers = new Headers({ ...noStore, "Content-Type": result.mime });
    if (promo) headers.set("X-Promo-Uses-Left", String(promo.usesLeft));
    return new Response(result.bytes, { headers });
  } catch (error) {
    // The provider failed: give back both the neurons and the promo use.
    await refund(env, reservation).catch(e => console.error("Budget refund failed", e));
    if (promo) await refundPromo(env, promo.hash).catch(e => console.error("Promo refund failed", e));
    throw error;
  }
}

async function status(env: Env) {
  const { perGeneration } = settings(env);
  const remaining = await publicRemaining(env);
  const guarded = await accountGuardTripped(env);
  const generationsLeftApprox = guarded || perGeneration === 0 ? 0 : Math.floor(remaining / perGeneration);
  return Response.json(
    { available: generationsLeftApprox > 0, publicRemainingNeurons: remaining, generationsLeftApprox, resetsAt: resetsAt() },
    { headers: noStore },
  );
}

async function promoCheck(request: Request, env: Env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  await limitPromoAttempts(env, ip);
  const text = await request.text();
  if (text.length > 1024) throw new ApiError(413, "Request too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, "Expected JSON body.");
  }
  const code = typeof body === "object" && body !== null ? (body as { promoCode?: unknown }).promoCode : undefined;
  return Response.json(await checkPromo(env, code), { headers: noStore });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    // Short personal promo links: /p/juan.perez -> /editors/agc?code=juan.perez
    const short = path.match(/^\/p\/([A-Za-z0-9._-]{1,64})\/?$/);
    if (short) {
      const target = new URL("/editors/agc", request.url);
      target.searchParams.set("code", short[1].toLowerCase());
      return Response.redirect(target.toString(), 302);
    }
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      const allowed = { "/api/generate": "POST", "/api/promo/check": "POST", "/api/status": "GET" }[path];
      if (!allowed) throw new ApiError(404, "Unknown API route.");
      if (request.method !== allowed) {
        throw new ApiError(405, `Use ${allowed}.`, { allow: allowed });
      }
      if (path === "/api/status") return await status(env);
      if (path === "/api/promo/check") return await promoCheck(request, env);
      return await generate(request, env);
    } catch (error) {
      if (!(error instanceof ApiError)) console.error("Unhandled API error", error);
      const { status, message, extra } = error instanceof ApiError ? error : new ApiError(503, "Generation service unavailable.");
      const { allow, ...body } = extra;
      const headers = new Headers(noStore);
      if (status === 405 && typeof allow === "string") headers.set("Allow", allow);
      return Response.json({ error: message, ...body }, { status, headers });
    }
  },
} satisfies ExportedHandler<Env>;
