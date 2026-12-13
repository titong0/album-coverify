import { cropSource } from "../cover/crop";
import { placement } from "../../public/frame";
import { Drawer, ImageParam, LoadedImage, Studio } from "../cover";
import { subjects } from "./subjects";

export function photo(name: keyof typeof subjects): ImageParam {
  return {
    src: "/defaults/" + name + (name === "CMIYGL_DEFAULT" ? ".png" : ".jpg"),
    portrait: subjects[name],
  };
}

export const asset = (name: string) => "/assets/studio/" + name + ".webp";
export { placement };
export type Frame = typeof placement & { image: ImageParam };

export function layout(
  slug: string,
  title: string,
  author: string,
  studio: Studio,
) {
  return {
    slug,
    title,
    author,
    example: slug + ".png",
    size: 1000,
    ui: {
      studio,
      fileName: () => slug,
      downloadBg: "bg-zinc-800",
      buttonStyle: "bg-black text-white",
      willReadFrequently: true,
    },
  };
}

export const upload = { type: "image", key: "image" } as const;
export const clamp = (n: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, n));
export const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function layer(d: Drawer) {
  const canvas = d.platform.createCanvas(1000, 1000);
  return new Drawer(
    canvas.getContext("2d", { willReadFrequently: true })!,
    d.platform,
  );
}

export async function fill(
  d: Drawer,
  image: ImageParam,
  scale = 1,
  x = 500,
  y = 500,
) {
  const img = cropSource(
    d.platform,
    await d.platform.loadImage(image.src),
    image.crop,
  );
  const k = (scale * 1000) / Math.min(img.width, img.height);
  d.ctx.drawImage(
    img,
    x - (img.width * k) / 2,
    y - (img.height * k) / 2,
    k * img.width,
    k * img.height,
  );
}

// Paint the subject and its garment map through exactly the same transform.
// Target sizes are inter-eye distances, or longest silhouette side for a diver.
export async function portrait(
  d: Drawer,
  p: Frame,
  opt: {
    x: number;
    y: number;
    span: number;
    body?: boolean;
    original?: boolean;
    level?: boolean;
    bottom?: number;
    featherTop?: boolean;
  },
) {
  const original = await d.platform.loadImage(p.image.src);
  const crop = p.image.crop;
  const src = cropSource(d.platform, original, crop);
  const data = p.image.portrait;
  let face = data?.face;
  if (crop && face) {
    const x = face.x - original.width * crop.x;
    const y = face.y - original.height * crop.y;
    face =
      x >= 0 && y >= 0 && x < src.width && y < src.height
        ? { ...face, x, y }
        : undefined;
  }
  const box = (!crop && data?.box) || {
    x: 0,
    y: 0,
    w: src.width,
    h: src.height,
  };
  const body = opt.body;
  const center =
    body || !face
      ? { x: box.x + box.w * 0.5, y: box.y + box.h * (body ? 0.5 : 0.38) }
      : face;
  const distance = body
    ? Math.max(box.w, box.h)
    : (face?.span ?? Math.min(box.w, box.h) * 0.21);
  const x = opt.x + p.dx,
    y = opt.y + p.dy;
  let k = opt.span / Math.max(1, distance);
  // If the original is cropped just below the chin, avoid floating shoulders.
  if (!body && !opt.original && face) {
    k = Math.max(
      k,
      Math.min(
        k * 1.36,
        ((opt.bottom ?? 1000) - opt.y + 6) /
          Math.max(1, box.y + box.h - center.y),
      ),
    );
  }
  if (crop && face && !body) k /= Math.sqrt(crop.width * crop.height);
  k *= p.zoom / 100;
  const angle = rad(p.angle) - (opt.level ? (face?.roll ?? 0) : 0);
  const w = src.width * k,
    h = src.height * k;
  const cut = layer(d);
  const draw = (dest: Drawer, img: LoadedImage) => {
    const c = dest.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.imageSmoothingQuality = "high";
    c.translate(-center.x * k, -center.y * k);
    c.drawImage(img, 0, 0, w, h);
    if (opt.original) {
      // The fisheye samples past the frame. Reflect the edge into the lens.
      for (const u of [-1, 0, 1])
        for (const v of [-1, 0, 1]) {
          if (!u && !v) continue;
          c.save();
          c.translate(u > 0 ? 2 * w : 0, v > 0 ? 2 * h : 0);
          c.scale(u ? -1 : 1, v ? -1 : 1);
          c.drawImage(img, 0, 0, w, h);
          c.restore();
        }
    } else if (!crop && !body && face && data?.mask && !opt.bottom) {
      // Continue cropped shoulder seams downwards instead of ending the shirt
      // at a hard vertical line. Reflect a narrow margin in both color and alpha.
      for (const side of [-1, 1]) {
        c.save();
        // Extend the shoulder with a broad fabric sample. The slope must
        // compensate for the reflected edge's original upward direction.
        const margin = Math.max(1, img.width * 0.072);
        c.translate(side === 1 ? w : 0, 0);
        const width = Math.max(150, Math.min(550, w * 0.48));
        c.transform(-1, -0.62 * side, 0, 1, 0, 0);
        const from = side === 1 ? img.width - margin : 0;
        const dest = side === 1 ? -width : -1;
        c.drawImage(img, from, 0, margin, img.height, dest, 0, width + 1, h);
        c.restore();
      }
    }
    // In a double exposure a cropped hairline leaves a horizontal seam in
    // the sky. Feather in photo coordinates so the fade rotates with it.
    if (opt.featherTop && box.y <= 1 && dest === cut) {
      const depth = Math.min(distance * 0.38, center.y * 0.5) * k;
      const fade = c.createLinearGradient(0, 0, 0, depth);
      fade.addColorStop(0, "#000");
      fade.addColorStop(1, "#0000");
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = fade;
      c.fillRect(0, 0, w, depth);
    }
    c.restore();
  };
  draw(cut, src);
  let map: Drawer | undefined;
  if (data?.mask && !opt.original) {
    const matte = await d.platform.loadImage(data.mask);
    map = layer(d);
    draw(map, cropSource(d.platform, matte, crop));
    cut.ctx.globalCompositeOperation = "destination-in";
    cut.ctx.drawImage(map.ctx.canvas, 0, 0);
    cut.ctx.globalCompositeOperation = "source-over";
  }
  return {
    cut,
    map,
    x,
    y,
    span: distance * k,
    roll: (face?.roll ?? 0) + angle,
    yaw: face?.yaw ?? 0,
  };
}

export function pixels(d: Drawer) {
  return d.ctx.getImageData(0, 0, 1000, 1000).data;
}

export function develop(
  d: Drawer,
  grain: number,
  grade: (
    a: Uint8ClampedArray,
    i: number,
    luma: number,
    noise: number,
    x: number,
    y: number,
  ) => void,
) {
  const frame = d.ctx.getImageData(0, 0, 1000, 1000),
    p = frame.data;
  let seed = 731;
  // During a pointer gesture shade one pixel per 2×2 block. Coordinates
  // stay in cover space and the pointer-up frame always runs at full quality.
  const step = d.platform.draft ? 2 : 1;
  const packed = new Uint32Array(p.buffer, p.byteOffset, p.length / 4);
  for (let y = 0; y < 1000; y += step)
    for (let x = 0; x < 1000; x += step) {
      const pixel = y * 1000 + x,
        i = pixel * 4;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      grade(
        p,
        i,
        0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2],
        grain * (seed / 4294967296 - 0.5),
        x,
        y,
      );
      if (step === 2)
        packed[pixel + 1] =
          packed[pixel + 1000] =
          packed[pixel + 1001] =
            packed[pixel];
    }
  d.ctx.putImageData(frame, 0, 0);
}

// Stretch each line to the print area using the same condensed face on every platform.
export function advisory(d: Drawer, x: number, y: number, w: number) {
  const c = d.ctx;
  c.save();
  c.translate(x, y);
  c.scale(w / 150, w / 150);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 150, 100);
  c.fillStyle = "#000";
  c.fillRect(1, 1, 148, 98);
  c.fillStyle = "#fff";
  c.fillRect(4, 29, 142, 42);
  c.font = "32px Anton";
  c.textAlign = "left";
  const line = (text: string, y: number, height: number) => {
    const m = c.measureText(text);
    c.save();
    c.translate(7, y);
    c.scale(136 / m.width, height / m.actualBoundingBoxAscent);
    c.fillText(text, 0, 0);
    c.restore();
  };
  line("PARENTAL", 25, 20);
  line("EXPLICIT CONTENT", 95, 20);
  c.fillStyle = "#000";
  line("ADVISORY", 67, 34);
  c.restore();
}
