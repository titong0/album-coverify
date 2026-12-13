import { describe, expect, it } from "vitest";
import { anchorToTopLeft, resolveParams, scaleToFit, wrapText } from "../src/cover";
import { readdirSync } from "node:fs";
import { catalog, COVERS } from "../src/covers";
import tlop from "../src/covers/tlop";

describe("wrapText", () => {
  it("breaks on spaces without exceeding the limit", () => {
    expect(wrapText("ALL SONGS WRITTEN, PRODUCED AND ARRANGED BY TYLER OKONMA", 41)).toEqual([
      "ALL SONGS WRITTEN, PRODUCED AND ARRANGED",
      "BY TYLER OKONMA",
    ]);
  });
  it("keeps words longer than the limit on their own line", () => {
    expect(wrapText("a supercalifragilistic b", 5)).toEqual(["a", "supercalifragilistic", "b"]);
  });
  it("returns the text untouched without a limit", () => {
    expect(wrapText("hello world", 0)).toEqual(["hello world"]);
  });
});

describe("anchorToTopLeft", () => {
  const box = { width: 100, height: 50 };
  it("centers even at x = 0 / y = 0", () => {
    expect(anchorToTopLeft({ x: 0, y: 0 }, box, { justify: "center", align: "center" })).toEqual({ x: -50, y: -25 });
  });
  it("anchors right / bottom", () => {
    expect(anchorToTopLeft({ x: 500, y: 1000 }, box, { justify: "right", align: "bottom" })).toEqual({ x: 400, y: 950 });
  });
  it("does not mutate its input", () => {
    const point = { x: 10, y: 10 };
    anchorToTopLeft(point, box, { justify: "center" });
    expect(point).toEqual({ x: 10, y: 10 });
  });
});

describe("scaleToFit", () => {
  it("matches the width for landscape images and the height otherwise", () => {
    expect(scaleToFit({ width: 200, height: 100 }, { width: 50, height: 999 })).toEqual({ width: 50, height: 25 });
    expect(scaleToFit({ width: 100, height: 200 }, { width: 999, height: 50 })).toEqual({ width: 25, height: 50 });
  });
});

describe("resolveParams", () => {
  it("merges image overrides and accepts a bare src", () => {
    const params = resolveParams(tlop, { firstImage: "/x.png" as any, secondImage: { size: 2 } as any });
    expect(params.firstImage).toEqual({ ...tlop.defaults.firstImage, src: "/x.png" });
    expect(params.secondImage).toEqual({ ...tlop.defaults.secondImage, size: 2 });
    expect(params.title).toBe(tlop.defaults.title);
  });
});

describe("cover definitions", () => {
  it("matches the exact filename of every catalog thumbnail", () => {
    const filenames = readdirSync("public/examples");
    for (const { example } of catalog) expect(filenames).toContain(example);
  });
  it("have unique slugs", () => {
    const slugs = COVERS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it.each(COVERS.map((c) => [c.slug, c] as const))("%s: every control is bound to a param", (_, cover) => {
    for (const control of cover.controls) expect(cover.defaults).toHaveProperty(control.key as string);
  });
});
