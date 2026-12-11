import { createCanvas, loadImage } from "@napi-rs/canvas";

export type DiffResult = {
  /** Share of pixels where some channel differs by more than `tolerance`. */
  changedRatio: number;
  /** Mean absolute channel difference (0–255). */
  meanDelta: number;
  /** PNG highlighting changed pixels in red over a faded copy of `actual`. */
  diffPng: () => Buffer;
};

/** Compare two images of the same size pixel by pixel. */
export async function diffImages(
  expected: Buffer | string,
  actual: Buffer | string,
  tolerance = 32
): Promise<DiffResult> {
  const [a, b] = await Promise.all([loadImage(expected), loadImage(actual)]);
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`Size mismatch: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  }
  const read = (img: typeof a) => {
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.width, img.height);
  };
  const da = read(a).data;
  const actualData = read(b);
  const db = actualData.data;

  let changed = 0;
  let total = 0;
  const mask = new Uint8Array(da.length / 4);
  for (let i = 0; i < da.length; i += 4) {
    let max = 0;
    for (let c = 0; c < 4; c++) {
      const delta = Math.abs(da[i + c] - db[i + c]);
      total += delta;
      if (delta > max) max = delta;
    }
    if (max > tolerance) {
      changed++;
      mask[i / 4] = 1;
    }
  }
  const pixels = da.length / 4;
  return {
    changedRatio: changed / pixels,
    meanDelta: total / da.length,
    diffPng() {
      const canvas = createCanvas(b.width, b.height);
      const ctx = canvas.getContext("2d");
      const out = ctx.createImageData(b.width, b.height);
      for (let p = 0; p < pixels; p++) {
        const i = p * 4;
        if (mask[p]) {
          out.data.set([255, 0, 0, 255], i);
        } else {
          const gray = (db[i] + db[i + 1] + db[i + 2]) / 3;
          out.data.set([gray, gray, gray, 60], i);
        }
      }
      ctx.putImageData(out, 0, 0);
      return canvas.toBuffer("image/png");
    },
  };
}
