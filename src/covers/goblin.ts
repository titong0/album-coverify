import { defineCover } from "../cover";
import {
  layout,
  photo,
  upload,
  develop,
  placement,
  portrait,
  clamp,
  rgb,
  pixels,
} from "./photo";

export default defineCover({
  ...layout("goblin", "Goblin", "Tyler, the Creator", {
    accent: "#7ae8cf",
    hint: "Use a headshot. Drag the type to censor the eyes, nose or mouth.",
    layer: { label: "Type", x: "labelX", y: "labelY" },
    looks: [
      {
        label: "Oxidized",
        values: {
          color: "#199797",
          threshold: 105,
          dots: 65,
          negative: false,
          letter: "#fffcf6",
          rose: false,
        },
      },
      {
        label: "Bootleg",
        values: {
          color: "#db879a",
          threshold: 82,
          dots: 95,
          negative: false,
          letter: "#ffef99",
          rose: false,
        },
      },
      {
        label: "Wolf",
        values: {
          color: "#f4e2c3",
          threshold: 112,
          dots: 46,
          negative: false,
          letter: "#fbb6cc",
          rose: true,
        },
      },
    ],
  }),
  fonts: { Ultra: "Ultra/Ultra-Regular.ttf" },
  defaults: {
    ...placement,
    image: photo("suit"),
    title: "GOBLIN",
    color: "#199797",
    letter: "#fffcf6",
    threshold: 105,
    dots: 65,
    negative: false,
    rose: false,
    labelX: 0,
    labelY: 0,
  },
  controls: [
    upload,
    { type: "text", key: "title", label: "Type", maxLength: 22 },
    { type: "color", key: "color", label: "Paper" },
    {
      type: "range",
      key: "threshold",
      label: "Ink density",
      min: 10,
      max: 220,
    },
  ],
  async draw(d, p) {
    const { cut } = await portrait(d, p, {
      x: 498,
      y: 427,
      span: 226,
      level: true,
    });
    const a = pixels(cut),
      paper = rgb(p.color);
    // Normalize each photo using just the ink-bearing region, not the background.
    let sum = 0,
      count = 0;
    for (let i = 0; i < a.length; i += 64)
      if (a[i + 3] > 180) {
        sum += a[i + 1];
        count++;
      }
    const mid = (sum / Math.max(1, count)) * 0.54 + p.threshold - 49;
    const wave = Array.from({ length: 2100 }, (_, i) => Math.cos(i * 1.16));
    develop(d, 86, (out, i, v, n, x, y) => {
      const shade =
        (a[i] * 0.26 + a[i + 1] * 0.62 + a[i + 2] * 0.12 - mid) * 3.3;
      const screen = (wave[x + y] + wave[x - y + 1000]) * p.dots * 0.4;
      const value = clamp(126 + shade + screen + n, 0, 255);
      const ink = p.negative ? 255 - value : value;
      const speckle = n * (0.29 + ink / 290);
      const light = clamp(
        (y - x * 0.65) / 1100 + screen * 0.002 + n * 0.003,
        -0.26,
        0.82,
      );
      const alpha = clamp((a[i + 3] - 65 + n) / 128);
      const edge = a[i + 27] > 150 && alpha === 0 ? 0.45 : 0;
      for (let k = 0; k < 3; k++) {
        const fiber = paper[k] + (255 - paper[k]) * light + n * 0.62;
        const press =
          (p.rose
            ? [81, 10, 44][k] + ink * [0.65, 0.73, 0.65][k]
            : ink * (k === 2 ? 0.84 : 0.97)) +
          speckle +
          8;
        out[i + k] =
          (fiber * (1 - alpha) + press * alpha) * (1 - edge) +
          edge * (k === 0 ? 216 : 135);
      }
      out[i + 3] = 255;
    });
    const c = d.ctx;
    c.textAlign = "center";
    c.font = "151px Ultra";
    c.lineWidth = 57;
    c.lineJoin = "round";
    c.translate(500 + p.labelX, 584 + p.labelY);
    const t = p.title.toUpperCase();
    c.strokeStyle = "#090810";
    c.strokeText(t, 0, 0, 841);
    c.fillStyle = p.letter;
    c.fillText(t, 0, 0, 841);
  },
});
