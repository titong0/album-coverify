import { describe, expect, it } from "vitest";
import { frameGesture, placement } from "../public/frame";
import { Drawer, type LoadedImage } from "../src/cover";
import { createNodePlatform } from "../src/cover/platform/node";

describe("Photo framing", () => {
  const pointer = (
    type: string,
    pointerId: number,
    clientX: number,
    clientY = 0,
  ) => ({
    type,
    pointerId,
    clientX,
    clientY,
    button: 0,
    currentTarget: {
      setPointerCapture() {},
      closest: () => ({ getBoundingClientRect: () => ({ width: 250 }) }),
    },
  });

  it("uses cover coordinates and starts a fresh drag after a pinch", () => {
    const gesture = frameGesture();
    gesture.read(pointer("pointerdown", 1, 10), placement);
    const move = gesture.read(pointer("pointermove", 1, 20, 5), placement);
    expect(move).toEqual({ dx: 40, dy: 20 });
    const moved = { ...placement, ...move };
    gesture.read(pointer("pointerdown", 2, 70, 5), moved);
    expect(gesture.read(pointer("pointermove", 2, 120, 5), moved)).toEqual({
      zoom: 200,
    });
    expect(gesture.end(2)).toBe(1);
    expect(
      gesture.read(pointer("pointermove", 1, 26, 5), moved),
    ).toBeUndefined();
    expect(gesture.read(pointer("pointermove", 1, 31, 5), moved)).toEqual({
      dx: 60,
      dy: 20,
    });
    expect(gesture.end(1)).toBe(0);
    expect(gesture.read(pointer("pointermove", 1, 100), moved)).toBeUndefined();
  });

  it("moves in screen direction even on a rotated card", () => {
    const key = {
      type: "keydown",
      key: "ArrowRight",
      shiftKey: true,
      preventDefault() {},
    };
    expect(
      frameGesture().read(key, placement, { tilt: 90, scale: 1.25 }),
    ).toEqual({ dx: 0, dy: -20 });
  });

  it("fills a square without stretching a wide photo and clips changes to its window", async () => {
    const platform = createNodePlatform();
    const source = platform.createCanvas(40, 20);
    const photo = source.getContext("2d")!;
    photo.fillStyle = "red";
    photo.fillRect(0, 0, 40, 20);
    photo.fillStyle = "blue";
    photo.fillRect(10, 0, 20, 20);
    const out = platform.createCanvas(40, 40).getContext("2d")!;
    const drawer = new Drawer(out, {
      ...platform,
      loadImage: async () => source as LoadedImage,
    });
    const render = (frame: typeof placement) =>
      drawer.drawFixedImage(
        { src: "photo", fit: "cover", frame },
        { x: 10, y: 10 },
        { width: 20, height: 20 },
      );
    const pixel = (x: number, y: number) =>
      Array.from(out.getImageData(x, y, 1, 1).data);
    await render(placement);
    expect(pixel(12, 20)).toEqual([0, 0, 255, 255]);
    await render({ ...placement, angle: 90, zoom: 150, dy: 10 });
    expect(pixel(20, 12)).toEqual([255, 0, 0, 255]);
    expect(pixel(20, 22)).toEqual([0, 0, 255, 255]);
    expect(pixel(20, 8)[3]).toBe(0);
    expect(pixel(20, 32)[3]).toBe(0);
  });
});
