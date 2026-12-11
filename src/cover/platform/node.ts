/**
 * Node platform backed by @napi-rs/canvas (Skia, same engine family as Chrome).
 * Used by tests and the CLI; never imported by the site.
 */
import { Canvas, createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { CanvasLike, LoadedImage, Platform } from "../types";

export type NodePlatformOptions = {
  /** Directory that site paths ("/assets/...", "/fonts/...") resolve against. */
  publicDir?: string;
};

const DEFAULT_PUBLIC_DIR =
  typeof __dirname !== "undefined" ? path.resolve(__dirname, "../../../public") : path.resolve("public");

// Chrome on Linux renders "Helvetica" with Liberation Sans (metric-compatible).
// Register those files under the name so Node output matches the browser.
const LIBERATION_DIR = "/usr/share/fonts/truetype/liberation";
const HELVETICA_FILES = ["Regular", "Bold"].map(
  (style) => path.join(LIBERATION_DIR, `LiberationSans-${style}.ttf`)
);
let helveticaRegistered = false;

export function createNodePlatform({ publicDir = DEFAULT_PUBLIC_DIR }: NodePlatformOptions = {}): Platform {
  const images = new Map<string, Promise<LoadedImage>>();
  const registered = new Set<string>();

  if (!helveticaRegistered && !GlobalFonts.has("Helvetica")) {
    for (const file of HELVETICA_FILES) {
      if (fs.existsSync(file)) GlobalFonts.registerFromPath(file, "Helvetica");
    }
    helveticaRegistered = true;
  }

  const resolveSrc = (src: string): string | Buffer => {
    if (src.startsWith("data:")) return Buffer.from(src.slice(src.indexOf(",") + 1), "base64");
    if (src.startsWith("/")) {
      const inPublic = path.join(publicDir, src);
      if (fs.existsSync(inPublic)) return inPublic;
    }
    if (fs.existsSync(src)) return src;
    throw new Error(`Image not found: ${src}`);
  };

  return {
    loadImage(src) {
      let pending = images.get(src);
      if (!pending) {
        pending = loadImage(resolveSrc(src)) as unknown as Promise<LoadedImage>;
        images.set(src, pending);
      }
      return pending;
    },
    async loadFont(family, file) {
      const key = `${family}:${file}`;
      if (registered.has(key)) return;
      const ok = GlobalFonts.registerFromPath(path.join(publicDir, "fonts", file), family);
      if (!ok) throw new Error(`Could not register font ${file}`);
      registered.add(key);
    },
    createCanvas(width, height) {
      return createCanvas(width, height) as unknown as CanvasLike;
    },
    // Skia in Node resolves the generic "monospace" to a serif face; use a real one.
    mapFont: (font) => font.replace(/\bmonospace\b/, '"Liberation Mono", monospace'),
  };
}

/** Encode a canvas created by the Node platform as PNG. */
export function toPng(canvas: CanvasLike): Buffer {
  return (canvas as unknown as Canvas).toBuffer("image/png");
}
