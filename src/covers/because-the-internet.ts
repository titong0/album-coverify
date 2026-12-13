import { defineCover } from "../cover";
import {
  layout,
  photo,
  upload,
  develop,
  asset,
  placement,
  portrait,
  pixels,
  clamp,
  layer,
} from "./photo";

export default defineCover({
  ...layout(
    "because-the-internet",
    "Because the Internet",
    "Childish Gambino",
    {
      accent: "#ff9b89",
      hint: "Use a portrait with your shirt in frame. Drag the light across your face.",
      layer: { label: "Light", x: "lightX", y: "lightY" },
      looks: [
        {
          label: "Poolside",
          values: { wash: 83, print: 90, echo: 0, night: false },
        },
        {
          label: "Lenticular",
          values: { wash: 74, print: 77, echo: 58, night: false },
        },
        {
          label: "After dark",
          values: { wash: 95, print: 35, echo: 15, night: true },
        },
      ],
    },
  ),
  defaults: {
    ...placement,
    image: photo("studio"),
    wash: 83,
    print: 90,
    echo: 0,
    night: false,
    lightX: 0,
    lightY: 0,
  },
  controls: [
    upload,
    { type: "range", key: "print", label: "Hawaiian print", min: 0, max: 100 },
    { type: "range", key: "echo", label: "Double image", min: 0, max: 100 },
  ],
  async draw(d, p) {
    const {
      cut,
      map,
      x: cx,
      y: cy,
      span,
    } = await portrait(d, p, { x: 500, y: 433, span: 182, level: true });
    const soft = layer(d);
    if (map) {
      soft.ctx.filter = "blur(7px)";
      soft.ctx.drawImage(map.ctx.canvas, 0, 0);
    }
    const subject = pixels(cut),
      mask = pixels(soft),
      fabric = layer(d);
    await fabric.imgBg(asset("aloha"));
    const print = pixels(fabric),
      lit = p.wash / 100;
    const c = d.ctx;
    const g = c.createLinearGradient(90, 0, 870, 990);
    const colors = p.night
      ? ["#100e32", "#361958", "#d95384", "#ffd3b7"]
      : ["#64321e", "#9f3e2c", "#dc828c", "#ffbda3"];
    colors.forEach((col, i) => g.addColorStop(i / 3, col));
    d.colorBg(g);
    develop(d, 11, (a, i, v, n, x, y) => {
      const dx = (x - cx) / span,
        dy = (y - cy) / span;
      const u = (x - cx - p.lightX + 0.18 * (y - cy - p.lightY)) / span;
      const side =
        lit *
        (1 - clamp((u + 0.54) / 1.05)) *
        (0.72 + 0.28 * clamp(1 - Math.abs((y - cy - p.lightY) / span) * 0.52));
      const alpha = subject[i + 3] / 255;
      const cotton =
        (((mask[i] / 255) * p.print) / 100) * clamp((dy - 0.38) * 3);
      // Warp the textile with the shoulder slopes and the brightness of real folds.
      const lum =
        subject[i] * 0.28 + subject[i + 1] * 0.58 + subject[i + 2] * 0.14;
      const tx =
        ((Math.round(
          dx * 328 + lum * 0.2 + dy * 43 + Math.sin(dx * 14 + dy * 2) * 10,
        ) %
          1000) +
          1000) %
        1000;
      const ty =
        ((Math.round(
          dy * 289 - Math.abs(dx) * 94 + lum * 0.18 + Math.cos(dx * 11) * 8,
        ) %
          1000) +
          1000) %
        1000;
      const weight = clamp(0.78 + dy * 0.21 + u * 0.22, 0.45, 1.2);
      const dark = clamp((172 - lum) / 158);
      for (let k = 0; k < 3; k++) {
        const cloth =
          print[(ty * 1000 + tx) * 4 + k] * (0.53 + Math.sqrt(lum) / 20);
        const base =
          (subject[i + k] * 0.63 + lum * 0.45) * (1 - cotton) + cotton * cloth;
        const gel = k === 0 ? 128 : k === 1 ? 4 : p.night ? 132 : 34;
        const opposite = (lit - side) * (k === 2 ? 24 : k === 0 ? 18 : 2);
        const relit =
          base * (weight + lit * (k === 0 ? 0.14 : k === 1 ? -0.01 : -0.18)) +
          gel * side * (0.48 + dark * 0.28) +
          opposite;
        a[i + k] = a[i + k] * (1 - alpha) + alpha * relit + n;
      }
    });
    if (p.echo) {
      const frame = pixels(d);
      const amount = p.echo / 100;
      develop(d, 0, (a, i, v, n, x, y) => {
        const stripe = x % 6 < 3 ? 1 : -1;
        const offset = Math.round(
          stripe * amount * (42 + Math.sin(y * 0.018) * 6),
        );
        const j = clamp(i + offset * 4, i - 4 * x, i + 4 * (999 - x));
        for (let k = 0; k < 3; k++)
          a[i + k] =
            frame[i + k] * (1 - amount * 0.55) + frame[j + k] * amount * 0.55;
        a[i + 2] *= 0.9 + 0.1 * stripe;
      });
    }
  },
});
