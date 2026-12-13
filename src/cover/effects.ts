import { Drawer } from "./Drawer";
import { Dimensions, ImageParam, Point } from "./types";

/** Binarize a region: pixels with luminance >= limit become white, the rest black. */
export function threshold(
  drawer: Drawer,
  at: Point,
  box: Dimensions,
  limit: number,
) {
  const { ctx } = drawer;
  const imageData = ctx.getImageData(at.x, at.y, box.width, box.height);
  const pixels = imageData.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const luminance =
      0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    pixels[i] = pixels[i + 1] = pixels[i + 2] = luminance >= limit ? 255 : 0;
  }
  ctx.putImageData(imageData, at.x, at.y);
}

/** Draw `src` into `box` as a grid of `blocks` × `blocks` flat squares. */
export async function pixelate(
  drawer: Drawer,
  image: ImageParam,
  blocks: number,
  at: Point,
  box: Dimensions,
) {
  if (blocks <= 0) return;
  const small = drawer.platform.createCanvas(blocks, blocks);
  const sample = small.getContext("2d")!;
  sample.scale(blocks / box.width, blocks / box.height);
  await new Drawer(sample, drawer.platform).drawFixedImage(
    image,
    { x: 0, y: 0 },
    box,
  );
  const { ctx } = drawer;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    small as unknown as CanvasImageSource,
    at.x,
    at.y,
    box.width,
    box.height,
  );
  ctx.restore();
}
