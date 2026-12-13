import type { Crop, LoadedImage, Platform } from "./types";

// Cache only the latest crop of a decoded source. A new edit starts from
// the original pixels, including when a mask has a different resolution.
const cropped = new WeakMap<LoadedImage, { rect: Crop; image: LoadedImage }>();

export function cropSource(
  platform: Platform,
  source: LoadedImage,
  rect?: Crop,
) {
  if (!rect) return source;
  const last = cropped.get(source);
  if (
    last &&
    last.rect.x === rect.x &&
    last.rect.y === rect.y &&
    last.rect.width === rect.width &&
    last.rect.height === rect.height
  )
    return last.image;
  const { width, height } = source;
  const out = platform.createCanvas(
    Math.max(1, Math.round(width * rect.width)),
    Math.max(1, Math.round(height * rect.height)),
  );
  out
    .getContext("2d")!
    .drawImage(
      source,
      rect.x * width,
      rect.y * height,
      rect.width * width,
      rect.height * height,
      0,
      0,
      out.width,
      out.height,
    );
  const image = out as LoadedImage;
  cropped.set(source, { rect, image });
  return image;
}
