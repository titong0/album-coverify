/**
 * Golden-image tests: every cover is rendered headlessly (defaults + variants)
 * and compared with tests/__snapshots__/<name>.png.
 *
 *   npm test              compare
 *   npm run test:update   (re)write the snapshots after an intended change
 *
 * Full-size renders and red diff masks land in tests/__output__/ (gitignored)
 * so a failure can be inspected visually.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CoverDefinition, renderCover } from "../src/cover";
import { createNodePlatform, toPng } from "../src/cover/platform/node";
import { COVERS, getCover } from "../src/covers";
import { diffImages } from "./imageDiff";

const SNAPSHOT_DIR = path.join(__dirname, "__snapshots__");
const OUTPUT_DIR = path.join(__dirname, "__output__");
/** Snapshots are stored downscaled to keep the repo small; layout bugs still show. */
const SNAPSHOT_SIZE = 250;
/** Share of snapshot pixels allowed to differ (font rasterization noise). */
const MAX_CHANGED = 0.005;
const UPDATE = !!process.env.UPDATE_SNAPSHOTS;

const platform = createNodePlatform();
const FIXTURE = "/defaults/GKMC_DEFAULT.png"; // a landscape photo for upload-like cases

type Case = { name: string; cover: CoverDefinition; params?: Record<string, unknown>; selected?: string };

const cases: Case[] = [
  { name: "around-the-fur-no-film", cover: getCover("around-the-fur")!, params: { film: 0 } },
  { name: "cmiygl-custom", cover: getCover("cmiygl")!, params: { name: "Alex", signature: "Sam" } },
  ...COVERS.map((cover) => ({ name: cover.slug, cover })),
  { name: "tlop-long-title", cover: getCover("tlop")!, params: { title: "THE LIFE OF A VERY LONG NAME", bgColor: "#22aa88", belowText: "A / B" } },
  { name: "tlop-moved-images", cover: getCover("tlop")!, params: { firstImage: { x: 0, y: 0, size: 1.5 }, secondImage: { src: FIXTURE, size: 0.5 } } },
  { name: "wlr-custom-text", cover: getCover("wlr")!, params: { titleText: "Slatt", threshold: 90 } },
  { name: "mbdtf-no-border-no-pixels", cover: getCover("mbdtf")!, params: { border: false, pixelation: 0, image: FIXTURE } },
  { name: "mbdtf-max-pixels", cover: getCover("mbdtf")!, params: { pixelation: 32 } },
  {
    name: "gkmc-rects",
    cover: getCover("gkmc")!,
    params: { greenTint: 0.2, rects: [{ id: "a", x: 335, y: 288 }, { id: "b", x: 200, y: 200 }] },
    selected: "b",
  },
  { name: "soc-long-group", cover: getCover("soc")!, params: { groupName: "THE CODERS COLLECTIVE", albumName: "NOTHING" } },
  { name: "blonde-small", cover: getCover("blonde")!, params: { title: "blonded", image: { size: 0.4 } } },
  { name: "alt-igor-custom", cover: getCover("alt-igor")!, params: { title: "CODE", credits: "WRITTEN BY SOMEONE" } },
  { name: "wolf-landscape", cover: getCover("wolf")!, params: { firstImage: FIXTURE, secondImage: { src: FIXTURE, opacity: 1 } } },
];

async function downscale(png: Buffer) {
  const img = await loadImage(png);
  const canvas = createCanvas(SNAPSHOT_SIZE, SNAPSHOT_SIZE);
  canvas.getContext("2d").drawImage(img, 0, 0, SNAPSHOT_SIZE, SNAPSHOT_SIZE);
  return canvas.toBuffer("image/png");
}

describe("cover renders", () => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });

  it.each(cases.map((c) => [c.name, c] as const))("%s", async (name, { cover, params, selected }) => {
    const canvas = await renderCover(cover, (params ?? {}) as any, { platform, env: { selected } });
    expect(canvas.width).toBe(cover.size);
    const full = toPng(canvas);
    fs.writeFileSync(path.join(OUTPUT_DIR, `${name}.png`), full);

    const small = await downscale(full);
    const snapshot = path.join(SNAPSHOT_DIR, `${name}.png`);
    if (UPDATE || !fs.existsSync(snapshot)) {
      fs.writeFileSync(snapshot, small);
      return;
    }
    const diff = await diffImages(fs.readFileSync(snapshot), small);
    if (diff.changedRatio > MAX_CHANGED) {
      fs.writeFileSync(path.join(OUTPUT_DIR, `${name}.diff.png`), diff.diffPng());
    }
    expect(diff.changedRatio, `${name}: see tests/__output__/${name}.diff.png`).toBeLessThanOrEqual(MAX_CHANGED);
  });
});
