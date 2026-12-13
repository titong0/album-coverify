import { framePhotoUrls } from "./photoUrls";
import { CanvasLike, LoadedImage, Platform } from "../types";

const MAX_CACHED_IMAGES = 40;

/**
 * Browser platform: images through <img>, fonts through FontFace, canvases
 * through document.createElement. Caches decoded images and loaded fonts.
 */
export function createBrowserPlatform(): Platform & {
  prune(params: Record<string, unknown>): void;
} {
  const images = new Map<string, Promise<LoadedImage>>();
  const fonts = new Map<string, Promise<void>>();

  return {
    prune(params) {
      const live = framePhotoUrls(params);
      images.forEach((_, src) => {
        if (src.startsWith("blob:") && !live.has(src)) images.delete(src);
      });
    },
    loadImage(src) {
      let pending = images.get(src);
      if (!pending) {
        pending = (async () => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return naturalSized(img);
        })();
        pending.catch(() => images.delete(src));
        images.set(src, pending);
        if (images.size > MAX_CACHED_IMAGES) {
          images.delete(images.keys().next().value!);
        }
      }
      return pending;
    },
    loadFont(family, file) {
      const key = `${family}:${file}`;
      let pending = fonts.get(key);
      if (!pending) {
        pending = (async () => {
          const font = new FontFace(family, `url("/fonts/${file}")`);
          await font.load();
          document.fonts.add(font);
        })();
        pending.catch(() => fonts.delete(key));
        fonts.set(key, pending);
      }
      return pending;
    },
    createCanvas(width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      return canvas as CanvasLike;
    },
  };
}

/** An <img> not in the DOM reports width/height = natural size, but be explicit. */
function naturalSized(img: HTMLImageElement): LoadedImage {
  if (img.width === img.naturalWidth && img.height === img.naturalHeight)
    return img;
  return Object.defineProperties(img, {
    width: { value: img.naturalWidth },
    height: { value: img.naturalHeight },
  }) as LoadedImage;
}
