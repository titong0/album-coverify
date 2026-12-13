import { describe, it, expect } from "vitest";
import { Drawer, resolveParams, renderCover } from "../src/cover";
import { createNodePlatform } from "../src/cover/platform/node";
import { COVERS } from "../src/covers";
import { placement, portrait } from "../src/covers/photo";
import goblin from "../src/covers/goblin";
import { splitTitle } from "../src/covers/illmatic";
import madvillainy from "../src/covers/madvillainy";

const platform = createNodePlatform();
const editors = COVERS.filter((c) => c.ui.studio);

describe("portrait editors", () => {
  it("switches Illmatic title colors only at the first hyphen", () => {
    expect(splitTitle("ill-matic")).toEqual(["ill", "matic"]);
    expect(splitTitle("buenos-aires-sur")).toEqual(["buenos", "aires-sur"]);
    expect(splitTitle("illusion")).toEqual(["illusion", ""]);
    expect(splitTitle("-nas")).toEqual(["", "nas"]);
  });

  it("doesn't reuse a previous person's mask or eyes after a photo change", () => {
    const src = "/defaults/portrait.jpg";
    expect(resolveParams(goblin, { image: { src } }).image).toEqual({ src });
    expect(resolveParams(goblin, { image: src } as any).image).toEqual({ src });
    expect(
      resolveParams(goblin, { title: "TEST" }).image.portrait,
    ).toBeDefined();
  });

  it("softens a cropped edge in a double exposure even after rotation", async () => {
    const canvas = platform.createCanvas(1000, 1000);
    const drawer = new Drawer(canvas.getContext("2d")!, platform);
    const face = { x: 500, y: 300, span: 200, roll: 0, yaw: 0 };
    const { cut } = await portrait(
      drawer,
      {
        ...placement,
        angle: 90,
        image: { src: "/defaults/suit.jpg", portrait: { face } },
      },
      { x: 500, y: 500, span: 200, featherTop: true },
    );
    // The top of the source is now on the right, at x = 800.
    const alpha = (x: number) => cut.ctx.getImageData(x, 500, 1, 1).data[3];
    expect(alpha(799)).toBeLessThan(10);
    expect(alpha(760)).toBeGreaterThan(100);
    expect(alpha(760)).toBeLessThan(180);
    expect(alpha(500)).toEqual(255);
  });

  it.each(editors.map((c) => [c.slug, c] as const))(
    "%s binds framing, layers and looks",
    (_, cover) => {
      const spec = cover.ui.studio!;
      const keys = cover.controls.map((c) => c.key);
      expect(keys).toContain("image");
      expect(keys.filter((key) => key !== "image").length).toBeLessThanOrEqual(
        4,
      );
      expect(new Set(keys).size).toBe(keys.length);
      for (const key of Object.keys(placement))
        expect(cover.defaults).toHaveProperty(key);
      if (spec.layer)
        for (const key of [spec.layer.x, spec.layer.y])
          expect(typeof cover.defaults[key]).toBe("number");
      for (const preset of spec.looks)
        for (const [key, value] of Object.entries(preset.values)) {
          expect(typeof cover.defaults[key], key).toBe(typeof value);
          const control = cover.controls.find((c) => c.key === key);
          if (control?.type === "range") {
            expect(value).toBeGreaterThanOrEqual(control.min);
            expect(value).toBeLessThanOrEqual(control.max);
          }
        }
    },
  );

  it("keeps the detected mask attached to the portrait and allows separate adjustment", async () => {
    const canvas = await renderCover(
      madvillainy,
      { maskX: 135, maskY: -45, angle: 17 },
      { platform },
    );
    const sample = canvas
      .getContext("2d")!
      .getImageData(560, 170, 80, 240).data;
    const plain = await renderCover(
      madvillainy,
      { mask: false, angle: 17 },
      { platform },
    );
    const base = plain.getContext("2d")!.getImageData(560, 170, 80, 240).data;
    expect(sample.some((v, i) => Math.abs(v - base[i]) > 80)).toBe(true);
  });
});
