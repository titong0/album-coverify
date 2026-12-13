import { describe, expect, it } from "vitest";
import { adjustCrop } from "../public/crop";
import { cropSource } from "../src/cover/crop";
import type { LoadedImage } from "../src/cover";
import { createNodePlatform } from "../src/cover/platform/node";

describe("non-destructive cropping", () => {
  it("limits movement to the original and prevents handles from crossing", () => {
    const full = { x: 0, y: 0, width: 1, height: 1 };
    const rect = adjustCrop(full, "nw", 0.25, 0.5);
    expect(rect).toEqual({ x: 0.25, y: 0.5, width: 0.75, height: 0.5 });
    expect(adjustCrop(rect, "move", -1, 1)).toEqual({ ...rect, x: 0 });
    expect(adjustCrop(rect, "se", -1, -1)).toEqual({
      ...rect,
      width: 0.08,
      height: 0.08,
    });
    expect(adjustCrop(rect, "sw", -1, 2)).toEqual({
      x: 0,
      y: 0.5,
      width: 1,
      height: 0.5,
    });
    expect(full.width).toBe(1);
  });
  it("selects matching pixels from photos and masks of different resolutions", () => {
    const platform = createNodePlatform();
    const selection = { x: 0.5, y: 0, width: 0.5, height: 1 };
    for (const width of [40, 80]) {
      const original = platform.createCanvas(width, 10);
      const ctx = original.getContext("2d")!;
      ctx.fillStyle = "red";
      ctx.fillRect(width / 2, 0, width / 2, 10);
      const source = original as LoadedImage;
      const selected = cropSource(platform, source, selection);
      expect(selected.width).toBe(width / 2);
      expect(cropSource(platform, source, { ...selection })).toBe(selected);
      const out = platform.createCanvas(1, 1).getContext("2d")!;
      out.drawImage(selected, 0, 0);
      expect(Array.from(out.getImageData(0, 0, 1, 1).data)).toEqual([
        255, 0, 0, 255,
      ]);
      out.clearRect(0, 0, 1, 1);
      out.drawImage(cropSource(platform, source, { ...selection, x: 0 }), 0, 0);
      expect(out.getImageData(0, 0, 1, 1).data[3]).toBe(0);
      expect(cropSource(platform, source)).toBe(source);
    }
  });
});
