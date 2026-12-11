import { Drawer } from "./Drawer";
import { Dimensions, Point } from "./types";

/** Binarize a region: pixels with luminance >= limit become white, the rest black. */
export function threshold(drawer: Drawer, at: Point, box: Dimensions, limit: number) {
  const { ctx } = drawer;
  const imageData = ctx.getImageData(at.x, at.y, box.width, box.height);
  const pixels = imageData.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    pixels[i] = pixels[i + 1] = pixels[i + 2] = luminance >= limit ? 255 : 0;
  }
  ctx.putImageData(imageData, at.x, at.y);
}

/** Draw `src` into `box` as a grid of `blocks` × `blocks` flat squares. */
export async function pixelate(drawer: Drawer, src: string, blocks: number, at: Point, box: Dimensions) {
  if (blocks <= 0) return;
  const img = await drawer.platform.loadImage(src);
  const small = drawer.platform.createCanvas(blocks, blocks);
  small.getContext("2d")!.drawImage(img, 0, 0, blocks, blocks);
  const { ctx } = drawer;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small as unknown as CanvasImageSource, at.x, at.y, box.width, box.height);
  ctx.restore();
}
