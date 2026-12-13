import { defineCover, ImageParam, Drawer } from "../cover";
import {
  layout,
  upload,
  fill,
  develop,
  asset,
  placement,
  photo,
  portrait,
  advisory,
  layer,
  rad,
  Frame,
  clamp,
  pixels,
} from "./photo";

const pit = asset("pit"),
  diver = asset("diver");
// Eye positions on the hooded diver in the 640px reference. Level and
// normalize a portrait, then feather only the outer jaw and brow into the hood.
async function stageDive(d: Drawer, p: Frame & { fit: number }) {
  const face = await portrait(
    d,
    { ...placement, image: p.image },
    { x: 500, y: 429, span: 188, level: true, bottom: 780 },
  );
  const sprite = layer(d);
  await sprite.imgBg(asset("stunt"));
  const c = sprite.ctx;
  const src = pixels(face.cut);
  let total = 0,
    sum = 0;
  for (let y = 325; y < 690; y += 3)
    for (let x = 322; x < 678; x += 3) {
      const i = 4 * (x + 1000 * y);
      if (src[i + 3] > 120) {
        sum += src[i] * 0.3 + src[i + 1] * 0.6 + src[i + 2] * 0.1;
        total++;
      }
    }
  const gain = clamp(116 / (sum / Math.max(1, total) || 116), 0.72, 2.35);
  const k = p.fit / 100;
  develop(face.cut, 5, (a, i, v, n, x, y) => {
    const r =
      (((x - 500) * k) / 227) ** 2 + (((y - 429 - 70 / k) * k) / 323) ** 2;
    const light =
      (v * gain - 110) * 1.04 + 107 + n + (15 * (x - 500)) / 230 - 28 * r;
    a[i] = a[i + 1] = a[i + 2] = light;
    a[i + 3] *= clamp((1.03 - r) * 3.1);
  });
  c.save();
  c.translate(455 / 0.64, 531 / 0.64);
  c.rotate(rad(173));
  const scale = (50 / 0.64 / 188) * k;
  c.scale(scale, scale);
  c.drawImage(face.cut.ctx.canvas, -500, -429);
  c.restore();
  const dive = layer(d),
    s = dive.ctx;
  s.translate(547 + p.dx, 354 + p.dy);
  s.rotate(rad(p.angle));
  const size = 6.15 * p.zoom;
  s.drawImage(c.canvas, -size / 2, -size / 2, size, size);
  return dive;
}

export default defineCover({
  ...layout("die-lit", "Die Lit", "Playboi Carti", {
    accent: "#d9e5fa",
    hint: "A selfie puts your face in the hood. Use a full-body shot for your own pose.",
    looks: [
      {
        label: "Backflip",
        values: { front: false, angle: 0, flash: 72, trail: 0, zoom: 100 },
      },
      {
        label: "Slow shutter",
        values: { front: false, angle: -18, flash: 63, trail: 72, zoom: 94 },
      },
      {
        label: "Front row",
        values: { front: true, angle: 0, flash: 45, trail: 15, zoom: 100 },
      },
    ],
  }),
  fonts: { Anton: "Anton/font.woff" },
  defaults: {
    ...placement,
    image: photo("suit"),
    hood: true,
    fit: 100,
    crowd: { src: pit } as ImageParam,
    front: false,
    trail: 0,
    flash: 72,
    festival: false,
    explicit: true,
    arms: true,
  },
  controls: [
    upload,
    { type: "checkbox", key: "hood", label: "Fit face into hood" },
    { ...upload, key: "crowd", label: "Change crowd" },
    { type: "range", key: "trail", label: "Motion blur", min: 0, max: 100 },
    { type: "checkbox", key: "explicit", label: "Advisory label" },
  ],
  async draw(d, p) {
    d.colorBg("#121212");
    await fill(d, p.festival ? { src: "/defaults/crowd.jpg" } : p.crowd);
    if (p.festival) {
      const g = d.ctx.createLinearGradient(0, 0, 0, 670);
      g.addColorStop(0, "#08080afc");
      g.addColorStop(0.61, "#0e0e11c4");
      g.addColorStop(1, "#17171a00");
      d.colorBg(g);
    }
    const c = d.ctx;
    const original = layer(d);
    original.ctx.drawImage(c.canvas, 0, 0);

    if (p.front)
      await d.drawFixedImage(
        diver,
        { x: 322, y: 62 },
        { width: 493, height: 493 },
      );
    const cut =
      p.hood && !p.front
        ? await stageDive(d, p)
        : (
            await portrait(
              d,
              { ...p, angle: p.angle + (p.front ? 0 : 133) },
              {
                x: p.front ? 462 : 556,
                y: p.front ? 725 : 339,
                span: p.front ? 103 : 540,
                body: !p.front,
              },
            )
          ).cut;
    develop(cut, 10, (a, i, v, n) => {
      const gain =
        p.hood && !p.front ? 0.84 + p.flash * 0.004 : 0.81 + p.flash * 0.006;
      const l = (v - 32) * gain + 30 + n + Math.max(0, 145 - v) * 0.07;
      a[i] = a[i + 1] = a[i + 2] = l;
    });
    if (p.trail) {
      // While dragging, approximate each group of three exposures with one.
      const step = d.platform.draft ? 3 : 1;
      for (let j = 12 - (step - 1) / 2; j > 0; j -= step) {
        c.save();
        c.globalAlpha = 0.114 * step * (1 - j / 14);
        c.translate(580, 307);
        c.rotate(rad(-p.trail * j * 0.032));
        c.translate(-580, -307);
        c.drawImage(cut.ctx.canvas, -p.trail * j * 0.18, 0);
        c.restore();
      }
    }
    c.drawImage(cut.ctx.canvas, 0, 0);
    if (!p.festival && !p.front && p.arms && p.crowd.src === pit) {
      // Trace the two closest wrists on the supplied plate to occlude a low dive.
      c.save();
      c.scale(2, 2);
      c.beginPath();
      const points = [
        [0, 219],
        [85, 174],
        [110, 167],
        [151, 162],
        [168, 167],
        [166, 172],
        [144, 170],
        [171, 185],
        [170, 189],
        [134, 179],
        [102, 197],
        [90, 214],
        [0, 295],
        [0, 500],
        [251, 500],
        [215, 371],
        [183, 308],
        [193, 247],
        [217, 228],
        [211, 226],
        [201, 232],
        [187, 222],
        [197, 200],
        [193, 199],
        [182, 218],
        [187, 191],
        [182, 191],
        [175, 206],
        [177, 244],
        [152, 301],
        [167, 349],
        [0, 349],
      ];
      for (const [x, y] of points) c.lineTo(x, y);
      c.closePath();
      c.clip();
      c.drawImage(original.ctx.canvas, 0, 0, 500, 500);
      c.restore();
    }
    develop(d, 38, (a, i, v, n, x, y) => {
      const falloff = 1.13 - ((x - 512) ** 2 + (y - 415) ** 2) * 0.00000065;
      const l = (v - 22) * falloff * (1 + p.flash * 0.002) + 13 + n;
      a[i] = l + 2;
      a[i + 1] = l + 2;
      a[i + 2] = l;
    });
    if (p.explicit) advisory(d, 20, 22, 127);
  },
});
