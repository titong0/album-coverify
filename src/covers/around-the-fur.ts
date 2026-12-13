import { defineCover } from "../cover";
import {
  layout,
  photo,
  upload,
  develop,
  placement,
  portrait,
  clamp,
  pixels,
  asset,
  layer,
} from "./photo";

// Print response at 32-level exposure intervals. Keep the values above
// white so the flash can roll off into cream without clipping skin texture.
const printColors = [
  [8, 17, 17],
  [35, 46, 39],
  [78, 69, 52],
  [129, 97, 76],
  [164, 132, 86],
  [187, 169, 102],
  [205, 197, 122],
  [217, 212, 151],
  [235, 227, 185],
  [250, 242, 219],
  [255, 252, 244],
];

// Interpolate once, outside the pixel loop.
const maxExposure = (printColors.length - 1) * 32;
const filmCurve = Array.from({ length: maxExposure + 1 }, (_, level) => {
  const stop = level / 32;
  const index = Math.min(Math.floor(stop), printColors.length - 2);
  return printColors[index].map(
    (v, k) => v + (stop - index) * (printColors[index + 1][k] - v),
  );
});

export default defineCover({
  ...layout("around-the-fur", "Around the Fur", "Deftones", {
    accent: "#9bbbe0",
    hint: "Try a selfie taken from above. Drag the lens over a feature to exaggerate it.",
    layer: { label: "Lens", x: "lensX", y: "lensY" },
    looks: [
      {
        label: "Pool flash",
        values: {
          lens: 59,
          flash: 68,
          film: 82,
          shade: "#45678e",
          dip: 47,
          sleeve: false,
          pool: true,
          angle: -9,
        },
      },
      {
        label: "Peephole",
        values: {
          lens: 97,
          flash: 86,
          film: 32,
          shade: "#d3d6ba",
          dip: 72,
          sleeve: false,
          pool: false,
          angle: 0,
        },
      },
      {
        label: "Sleeve",
        values: {
          lens: 49,
          flash: 71,
          film: 55,
          shade: "#6083a2",
          dip: 39,
          sleeve: true,
          pool: true,
          angle: -7,
        },
      },
    ],
  }),
  fonts: { Script: "Script/font.ttf" },
  defaults: {
    ...placement,
    image: photo("portrait"),
    artist: "deftones",
    title: "around the fur",
    lens: 59,
    flash: 68,
    film: 82,
    shade: "#45678e",
    dip: 47,
    sleeve: false,
    pool: true,
    angle: -9,
    lensX: 0,
    lensY: 0,
  },
  controls: [
    upload,
    { type: "text", key: "artist", label: "Band", maxLength: 20 },
    { type: "text", key: "title", label: "Album", maxLength: 30 },
    { type: "range", key: "lens", label: "Fisheye", min: 0, max: 100 },
    { type: "range", key: "film", label: "Film warmth", min: 0, max: 100 },
  ],
  async draw(d, p) {
    const { cut } = await portrait(d, p, {
      x: 404,
      y: 415,
      span: p.pool ? 175 : 213,
      original: !p.pool,
    });
    const photo = layer(d);
    if (p.pool) await photo.imgBg(asset("pool"));
    photo.ctx.drawImage(cut.ctx.canvas, 0, 0);
    const src = pixels(photo),
      lens = p.lens / 100,
      flash = p.flash / 100,
      film = clamp(p.film / 100);
    const exposure = [0, 0, 0];
    const grain = 0.67 + film * 0.33;
    const ox = clamp(465 + p.lensX, 20, 980),
      oy = clamp(404 + p.lensY, 20, 980);
    // Radial inverse projection + vertical keystone. The flash follows the optical center.
    develop(d, 22, (a, i, v, n, x, y) => {
      const u = x - ox,
        t = y - oy,
        r = (u * u + t * t) / 490000;
      const scale =
        1 -
        (lens * 0.59) / (1 + r * 3) +
        p.dip * 0.0038 * (y / 500 - 1) * Math.min(1, (999 - y) / 250);
      const sx = ox + u * Math.min(scale, 1),
        sy = oy + t * Math.min(scale, 1);
      const j =
        4 *
        (clamp(Math.round(sx), 0, 999) + 1000 * clamp(Math.round(sy), 0, 999));
      const fade =
        clamp(1.11 - r * 0.91) * clamp((250 - y) * -0.006 + 0.99, 0.065, 1);
      const bloom = flash * Math.max(0, 1 - r * 1.48);
      const alpha = src[j + 3] / 255;
      for (let k = 0; k < 3; k++) {
        const value = src[j + k];
        const sheen = clamp((value - 148) / 110);
        // Colored edge fringing is strongest away from the flash axis.
        const shift = (k - 1) * Math.round(u * 0.004 * lens);
        const edge = src[clamp(j + 4 * shift, 0, src.length - 4) + k];
        const hot =
          (edge - 12) * (1.02 + bloom * 0.35) + sheen * sheen * bloom * 42;
        exposure[k] = (hot + (k === 0 ? 22 : -3) * bloom) * fade * alpha + 8 + k * 2;
      }
      const luma =
        0.299 * exposure[0] + 0.587 * exposure[1] + 0.114 * exposure[2];
      const tone = filmCurve[clamp(Math.round(luma), 0, maxExposure)];
      // Spare cool fabrics and pinks (lips, blush) from the amber cast.
      const pink = clamp((exposure[2] - exposure[1] + 6) / 56);
      const warmth =
        film *
        clamp(0.85 + (exposure[0] - exposure[2]) / 90, 0.25, 1) *
        (1 - 0.85 * pink);
      for (let k = 0; k < 3; k++) {
        const value = exposure[k];
        const tinted = tone[k] + (value - luma) * 0.42;
        a[i + k] = value + (tinted - value) * warmth + n * grain;
      }
      a[i + 3] = 255;
    });
    const c = d.ctx;
    if (p.sleeve) {
      // Maintain the photograph's proportions on the letterboxed sleeve.
      c.drawImage(c.canvas, 0, 85, 1000, 780, 0, 110, 1000, 780);
      d.drawRect({ x: 0, y: 0 }, { width: 1000, height: 110 }, "#fffcf7");
      d.drawRect({ x: 0, y: 890 }, { width: 1000, height: 110 }, "#fffcf7");
      c.translate(0, 110);
    }
    const g = c.createLinearGradient(0, 0, 0, 260);
    g.addColorStop(0, "#030406");
    g.addColorStop(1, "#03040600");
    d.colorBg(g);
    c.save();
    c.translate(20, 157);
    c.transform(1.8, 0, -0.32, 0.77, 0, 0);
    c.lineWidth = 5;
    c.strokeStyle = p.shade;
    c.fillStyle = p.shade;
    c.font = "240px Script";
    c.strokeText(p.artist, 0, 0, 437);
    c.fillText(p.artist, 0, 0, 437);
    c.restore();
    d.drawText(
      p.title,
      { x: 969, y: 196 },
      {
        font: "60px Script",
        fillStyle: "#fffbee",
        textAlign: "right",
        maxWidth: 360,
      },
    );
  },
});
