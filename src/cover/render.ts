import { CoverDefinition, RenderEnv } from "./definition";
import { Drawer } from "./Drawer";
import { CanvasLike, Platform } from "./types";

export type RenderOptions = {
  platform: Platform;
  /** Draw into this canvas; otherwise a new one is created. */
  canvas?: CanvasLike;
  env?: RenderEnv;
  willReadFrequently?: boolean;
};

/** Merge user params over the cover defaults (shallow, per key). */
export function resolveParams<P extends Record<string, unknown>>(
  cover: CoverDefinition<P>,
  overrides: Partial<P> = {}
): P {
  const params = { ...cover.defaults } as P;
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    const base = cover.defaults[key];
    // An uploaded photo must never inherit the example's face or matte.
    if (base && typeof base === "object" && "portrait" in base &&
        (typeof value === "string" || (value && typeof value === "object" && "src" in value))) {
      (params as any)[key] = typeof value === "string" ? {src:value} : value;
      continue;
    }
    // Image params may be given as a bare src string.
    if (typeof value === "string" && base && typeof base === "object" && "src" in base) {
      (params as any)[key] = { ...base, src: value };
    } else if (value && typeof value === "object" && !Array.isArray(value) && base && typeof base === "object") {
      (params as any)[key] = { ...base, ...value };
    } else {
      (params as any)[key] = value;
    }
  }
  return params;
}

/** Render a cover from scratch. Resolves with the canvas it drew on. */
export async function renderCover<P extends Record<string, unknown>>(
  cover: CoverDefinition<P>,
  params: Partial<P>,
  { platform, canvas, env = {}, willReadFrequently }: RenderOptions
): Promise<CanvasLike> {
  const target = canvas ?? platform.createCanvas(cover.size, cover.size);
  if (target.width !== cover.size) target.width = cover.size;
  if (target.height !== cover.size) target.height = cover.size;
  const ctx = target.getContext("2d", {
    willReadFrequently: willReadFrequently ?? cover.ui.willReadFrequently ?? false,
  });
  if (!ctx) throw new Error("2D context unavailable");

  await Promise.all(
    Object.entries(cover.fonts ?? {}).map(([family, file]) => platform.loadFont(family, file))
  );

  ctx.save();
  ctx.clearRect(0, 0, target.width, target.height);
  try {
    await cover.draw(new Drawer(ctx, platform), resolveParams(cover, params), env);
  } finally {
    ctx.restore();
  }
  return target;
}
