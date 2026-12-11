interface GenerateOptions {
  pose?: boolean;
  laugh?: boolean;
  turnstileToken?: string;
  /** Optional promo code, exactly as the user typed it; the server normalizes and validates it. */
  promoCode?: string;
  /** Called with the remaining uses when a promo code was accepted. */
  onPromoUsesLeft?: (usesLeft: number) => void;
}

export type AiErrorKind = "budget_exhausted" | "promo_invalid" | "rate_limited" | "failed";

/** Typed failure. `resetsAt` (ISO string) is set for `budget_exhausted`. */
export class AiGenerateError extends Error {
  constructor(readonly kind: AiErrorKind, message: string, readonly status: number, readonly resetsAt?: string) {
    super(message);
    this.name = "AiGenerateError";
  }
}

export interface AiStatus {
  available: boolean;
  publicRemainingNeurons: number;
  generationsLeftApprox: number;
  resetsAt: string;
}

const kindByCode: Record<string, AiErrorKind> = {
  daily_budget_exhausted: "budget_exhausted",
  promo_invalid: "promo_invalid",
  rate_limited: "rate_limited",
};

async function toError(response: Response) {
  const detail = await response.json().catch(() => null);
  const kind = kindByCode[detail?.code] ?? (response.status === 429 ? "rate_limited" : "failed");
  return new AiGenerateError(kind, detail?.error || `Generation failed (${response.status}).`, response.status, detail?.resetsAt);
}

export async function getStatus(): Promise<AiStatus> {
  const response = await fetch("/api/status", { cache: "no-store" });
  if (!response.ok) throw await toError(response);
  return response.json();
}

/** Does not consume a use. */
export async function checkPromoCode(promoCode: string): Promise<{ valid: boolean; usesLeft: number }> {
  const response = await fetch("/api/promo/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ promoCode }),
  });
  if (!response.ok) throw await toError(response);
  return response.json();
}

/** The caller owns the returned URL and should revoke it when done drawing. */
export async function aiGenerate(source: File | HTMLImageElement, options: GenerateOptions = {}): Promise<string> {
  const image = source instanceof File ? new Image() : source;
  const sourceURL = source instanceof File ? URL.createObjectURL(source) : null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 510;
  try {
    if (sourceURL) image.src = sourceURL;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const side = Math.min(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx || !side) throw new Error("Could not draw the input image.");
    ctx.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, 510, 510);
  } finally {
    if (sourceURL) URL.revokeObjectURL(sourceURL);
  }
  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not encode JPEG.")), "image/jpeg", 0.9);
  });
  const form = new FormData();
  form.set("image", jpeg, "photo.jpg");
  form.set("pose", String(options.pose ?? false));
  form.set("laugh", String(options.laugh ?? false));
  if (options.turnstileToken) form.set("turnstileToken", options.turnstileToken);
  const promoCode = options.promoCode?.trim();
  if (promoCode) form.set("promoCode", promoCode);
  const response = await fetch("/api/generate", { method: "POST", body: form });
  if (!response.ok) throw await toError(response);
  const usesLeft = response.headers.get("X-Promo-Uses-Left");
  if (usesLeft !== null) options.onPromoUsesLeft?.(Number(usesLeft));
  return URL.createObjectURL(await response.blob());
}
