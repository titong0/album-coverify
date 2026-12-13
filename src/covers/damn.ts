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
  layer,
  advisory,
} from "./photo";

export default defineCover({
  ...layout("damn", "DAMN.", "Kendrick Lamar", {
    accent: "#ff7568",
    hint: "Use a waist-up photo with your shoulders in frame.",
    looks: [
      { label: "Red ink", values: { color: "#ee1019", depth: false } },
      { label: "Behind me", values: { color: "#f9eac3", depth: true } },
    ],
  }),
  fonts: { Anton: "Anton/font.woff", Standard: "OldStandard/font.ttf" },
  defaults: {
    ...placement,
    image: photo("wall"),
    title: "DAMN.",
    color: "#ee1019",
    offset: 0,
    depth: false,
    tee: 92,
    wall: true,
    shade: false,
    explicit: true,
  },
  controls: [
    upload,
    { type: "text", key: "title", label: "Headline", maxLength: 16 },
    { type: "color", key: "color", label: "Ink" },
    { type: "range", key: "tee", label: "White tee", min: 0, max: 100 },
    { type: "checkbox", key: "explicit", label: "Advisory label" },
  ],
  async draw(d, p) {
    const {
      cut,
      map,
      y: eyeY,
      x: eyeX,
      span,
    } = await portrait(d, p, { x: 525, y: 392, span: 138 });
    const c = d.ctx;
    if (p.wall) await d.imgBg(asset("brick"));
    else d.colorBg("#121725");
    const mask = map && pixels(map);
    develop(cut, 6, (a, i, v, n, x, y) => {
      if (!a[i + 3]) return;
      const cloth = (((mask?.[i] ?? 0) / 255) * p.tee) / 100;
      const cotton = 184 + Math.sqrt(v) * 5 + n;
      const shadow =
        (1 - (0.21 * (1 - y / 1000) * x) / 1000) *
        (p.shade
          ? 1 -
            0.68 *
              Math.max(
                0,
                1 -
                  Math.abs((y - eyeY - (x - eyeX) * 0.2 + span * 0.23) / span),
              )
          : 1);
      if (a[i + 3] < 245) a[i + 3] = Math.max(0, a[i + 3] * 1.28 - 66);
      a[i] = ((a[i] - 12) * 1.06 * (1 - cloth) + cotton * cloth) * shadow + n;
      a[i + 1] =
        ((a[i + 1] - 10) * 1.04 * (1 - cloth) + cotton * cloth) * shadow + n;
      a[i + 2] = (a[i + 2] * 1.02 * (1 - cloth) + cotton * cloth) * shadow + n;
    });
    // Offset contact shadow, then a second pass for the soft edge against brick.
    const shadow = layer(d);
    shadow.ctx.drawImage(cut.ctx.canvas, 0, 0);
    shadow.ctx.globalCompositeOperation = "source-in";
    shadow.colorBg("#150a21");
    c.save();
    c.filter = "blur(14px)";
    c.globalAlpha = 0.53;
    c.drawImage(shadow.ctx.canvas, 19, 16);
    c.restore();
    const headline = () => {
      const t = p.title.toUpperCase().trim();
      if (!t) return;
      c.save();
      c.font = "314px Standard";
      c.fillStyle = p.color;
      const m = c.measureText(t),
        h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 220;
      c.translate(500, p.offset);
      c.scale(Math.min(1.7, 1010 / m.width), Math.min(1.2, 216 / h));
      c.fillText(t, -m.width / 2, m.actualBoundingBoxAscent - 2);
      c.restore();
    };
    if (p.depth) headline();
    c.drawImage(cut.ctx.canvas, 0, 0);
    develop(d, 12, (a, i, v, n, x, y) => {
      const light = 1.09 - ((x - 435) ** 2 + (y - 360) ** 2) * 0.00000036;
      a[i] = a[i] * light + 5 + n;
      a[i + 1] = a[i + 1] * light + 3 + n;
      a[i + 2] = a[i + 2] * light + 12 + n;
    });
    if (!p.depth) headline();
    if (p.explicit) advisory(d, 833, 869, 135);
  },
});
