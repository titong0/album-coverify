import { defineCover } from "../cover";
import {
  layout,
  photo,
  upload,
  develop,
  asset,
  placement,
  portrait,
  rad,
  rgb,
  advisory,
  layer,
} from "./photo";

export default defineCover({
  ...layout("madvillainy", "Madvillainy", "Madvillain", {
    hint: "Look straight at the camera. Switch to Mask to drag the eye holes into position.",
    accent: "#ff9260",
    layer: { label: "Mask", x: "maskX", y: "maskY" },
    looks: [
      {
        label: "Steel",
        values: { exposure: 46, metal: "#dce2ed", ink: "#f17c46", mask: true },
      },
      {
        label: "Gilded",
        values: { exposure: 31, metal: "#ffcb68", ink: "#ebc75e", mask: true },
      },
      {
        label: "Black ice",
        values: { exposure: 26, mask: true, ink: "#6fa8cd", metal: "#72c6fc" },
      },
    ],
  }),
  fonts: { Anton: "Anton/font.woff" },
  defaults: {
    ...placement,
    image: photo("man"),
    title: "MADVILLAIN",
    mask: true,
    maskX: 0,
    maskY: 0,
    size: 100,
    turn: 0,
    exposure: 46,
    metal: "#dce2ed",
    ink: "#f17c46",
    explicit: true,
  },
  controls: [
    upload,
    { type: "text", key: "title", label: "Artist", maxLength: 26 },
    { type: "range", key: "size", label: "Mask fit", min: 40, max: 170 },
    { type: "range", key: "exposure", label: "Reveal face", min: 0, max: 100 },
    { type: "checkbox", key: "explicit", label: "Advisory label" },
  ],
  async draw(d, p) {
    const { cut, x, y, span, roll, yaw } = await portrait(d, p, {
      x: 500,
      y: 429,
      span: 212,
    });
    const c = d.ctx;
    d.colorBg("#f8f7ee");
    develop(cut, 8, (a, i, v, n, u, t) => {
      const r = ((u - x) / span) ** 2 + ((t - y) / span) ** 2;
      const below = (t - y) / span;
      const shape = Math.max(0.14, 1 - r * 0.5);
      const jaw =
        Math.max(0, 1 - Math.abs(below - 1.05) * 1.48) *
        Math.max(0, 1 - Math.abs((u - x) / span));
      const l = p.mask
        ? 12 +
          ((Math.max(0, v - 15) * p.exposure) / 100) * (shape + jaw * 1.24) +
          n
        : v * Math.max(0.95, p.exposure / 75) + n;
      a[i] = l;
      a[i + 1] = l;
      a[i + 2] = l + 5;
    });
    c.drawImage(cut.ctx.canvas, 0, 0);
    if (p.mask) {
      const steel = await d.platform.loadImage(asset("mask")),
        plate = layer(d),
        m = plate.ctx;
      const width = (span * 3.22 * p.size) / 100,
        tint = rgb(p.metal);
      m.translate(x + p.maskX, y + p.maskY);
      m.rotate(roll + rad(p.turn));
      // Warp narrow sections about the bridge. The far cheek foreshortens as the head turns.
      for (let i = 0; i < steel.width; i += 3) {
        const t = i / steel.width - 0.5;
        const shift = yaw * (0.04 - 0.63 * t * t);
        m.drawImage(
          steel,
          i,
          0,
          3,
          steel.height,
          (t + shift) * width,
          -width * 0.453,
          ((3 * width) / steel.width) * (1 - 1.26 * yaw * t) + 1,
          width,
        );
      }
      m.resetTransform();
      develop(plate, 6, (a, i, v, n) => {
        if (!a[i + 3]) return;
        const l = (v - 68) * 1.33 + 28 + n;
        for (let k = 0; k < 3; k++) a[i + k] = l * (0.18 + tint[k] / 286);
      });
      c.save();
      c.shadowBlur = 17;
      c.shadowColor = "#000e";
      c.shadowOffsetY = 12;
      c.drawImage(m.canvas, 0, 0);
      c.restore();
    }
    develop(d, 21, (a, i, v, n, u, t) => {
      const shade =
        n +
        Math.sin(t * 1.47) * 4 -
        ((u - 500) ** 2 + (t - 500) ** 2) * 0.000085;
      a[i] += shade + 4;
      a[i + 1] += shade + 4;
      a[i + 2] += shade + 6;
    });
    const corner = c.createLinearGradient(0, 0, 290, 0);
    corner.addColorStop(0, "#f8f7efcc");
    corner.addColorStop(1, "#f8f7ef00");
    d.drawRect({ x: 0, y: 0 }, { width: 290, height: 86 }, corner);
    c.shadowColor = "#fff";
    c.shadowBlur = 6;
    d.drawText(
      Array.from(p.title.toUpperCase()).join(" "),
      { x: 34, y: 62 },
      { font: "bold 27px monospace", maxWidth: 735, fillStyle: "#18191a" },
    );
    c.shadowBlur = 0;
    d.drawRect({ x: 900, y: 0 }, { width: 100, height: 96 }, p.ink);
    if (p.explicit) advisory(d, 765, 3, 129);
  },
});
