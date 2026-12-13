import { framePhotoUrls } from "./photoUrls";
import { getCover } from "../../covers";
import { renderCover } from "../render";
import type { CanvasLike, Platform } from "../types";

// A worker belongs to one open editor. Reuse the decoded layers, typefaces
// and output surface across frames; the transferred bitmap is owned by the UI.
const images = new Map<string, Promise<ImageBitmap>>();
const fonts = new Map<string, Promise<void>>();
const platform: Platform = {
  createCanvas: (w, h) => new OffscreenCanvas(w, h) as unknown as CanvasLike,
  loadImage(src) {
    let pending = images.get(src);
    if (!pending) {
      pending = fetch(src).then(async (response) => {
        if (!response.ok) throw new Error("Image unavailable");
        return createImageBitmap(await response.blob());
      });
      images.set(src, pending);
      pending.catch(() => images.delete(src));
      if (images.size > 24) images.delete(images.keys().next().value!);
    }
    return pending;
  },
  loadFont(family, file) {
    let pending = fonts.get(family);
    if (!pending) {
      pending = new FontFace(family, `url("/fonts/${file}")`)
        .load()
        .then((font) => {
          (self as unknown as { fonts: FontFaceSet }).fonts.add(font);
        });
      fonts.set(family, pending);
      pending.catch(() => fonts.delete(family));
    }
    return pending;
  },
};

const output = new OffscreenCanvas(1, 1);
const port = self as unknown as {
  postMessage(value: unknown, transfer?: Transferable[]): void;
};
self.onmessage = async ({ data }) => {
  try {
    // Jobs are serialized. The previous bitmap has already been handed off,
    // so old photos and mattes no longer need to occupy decoded image memory.
    const live = framePhotoUrls(data.params);
    for (const [src, image] of Array.from(images)) {
      if (src.startsWith("blob:") && !live.has(src)) {
        images.delete(src);
        image.then(
          (bitmap) => bitmap.close(),
          () => {},
        );
      }
    }
    const cover = getCover(data.slug)!;
    await renderCover(cover, data.params, {
      platform: { ...platform, draft: data.draft },
      canvas: output as unknown as CanvasLike,
      env: { selected: data.selected },
    });
    const bitmap = output.transferToImageBitmap();
    port.postMessage({ bitmap }, [bitmap]);
  } catch (error) {
    // Retry on the main thread if the browser lacks worker canvas or font APIs.
    port.postMessage({
      error: error instanceof Error ? error.name : "RenderError",
    });
  }
};
