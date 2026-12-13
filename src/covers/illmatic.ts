import { defineCover, ImageParam } from "../cover";
import {
  layout,
  photo,
  upload,
  fill,
  develop,
  asset,
  placement,
  portrait,
  pixels,
  clamp,
} from "./photo";

export function splitTitle(title: string) {
  const i = title.indexOf("-");
  return i < 0
    ? [title, ""]
    : [title.slice(0, i).trimEnd(), title.slice(i + 1).trimStart()];
}

export default defineCover({
  ...layout("illmatic", "Illmatic", "Nas", {
    accent: "#f1b680",
    hint: "Drag the street to line up the horizon with your eyes.",
    layer: { label: "Street", x: "streetX", y: "streetY" },
    looks: [
      { label: "Queens", values: { mix: 49, fade: 75, amber: 70, leak: true } },
      { label: "Ghost", values: { mix: 76, fade: 29, amber: 32, leak: true } },
      { label: "Silver", values: { mix: 42, fade: 90, amber: 0, leak: false } },
    ],
  }),
  fonts: { Pirata: "Pirata/font.ttf", Standard: "OldStandard/font.ttf" },
  defaults: {
    ...placement,
    image: photo("portrait"),
    city: { src: asset("projects") } as ImageParam,
    streetX: 0,
    streetY: 0,
    bridge: false,
    citySize: 122,
    mix: 49,
    fade: 75,
    amber: 70,
    leak: true,
    artist: "Nas",
    title: "ill-matic",
  },
  controls: [
    upload,
    { ...upload, key: "city", label: "Change street" },
    { type: "range", key: "mix", label: "Street exposure", min: 0, max: 100 },
    { type: "text", key: "artist", label: "Artist", maxLength: 24 },
    {
      type: "text",
      key: "title",
      label: "Title · use - to switch from white to brown",
      maxLength: 31,
    },
  ],
  async draw(d, p) {
    const face = await portrait(d, p, {
      x: 488,
      y: 546,
      span: 281,
      featherTop: true,
    });
    const k = p.citySize / 100;
    await fill(
      d,
      p.bridge ? { src: "/defaults/city.jpg" } : p.city,
      k,
      500 + clamp(p.streetX, 500 - 500 * k, 500 * k - 500),
      500 + clamp(p.streetY, 500 - 500 * k, 500 * k - 500),
    );
    const subject = pixels(face.cut),
      warm = p.amber / 100;
    develop(d, 22, (a, i, v, n, x, y) => {
      const r = (x - face.x) / face.span,
        t = (y - face.y) / face.span;
      const eyes = Math.max(0, 1 - 0.43 * r * r - 4 * t * t);
      const soft = clamp(1.42 - 0.26 * r * r - 0.26 * t * t);
      const alpha = subject[i + 3] / 255;
      const street = (p.mix / 100) * (1 - (p.fade / 135) * eyes);
      const opacity = alpha * soft * (1 - street);
      const f =
        subject[i] * 0.33 + subject[i + 1] * 0.53 + subject[i + 2] * 0.14;
      const fog = 24 + n - ((x - 500) ** 2 + (y - 520) ** 2) * 0.000058;
      const leak = p.leak
        ? Math.max(0, 1 - Math.abs(x - 878) / 80) ** 2 * 36 +
          Math.max(0, 1 - Math.abs(x - 142) / 45) * 22
        : 0;
      for (let j = 0; j < 3; j++) {
        const scene = v * 0.56 + a[i + j] * 0.44;
        const skin = f * 0.65 + subject[i + j] * 0.35;
        // Print through the shadows. Keep highlights on the forehead translucent.
        const base =
          scene * (1 - opacity) +
          skin * opacity -
          ((255 - scene) * (255 - skin) * opacity * street) / 325;
        const l = (1 - warm) * (v * (1 - opacity) + f * opacity) + warm * base;
        a[i + j] = l * (1.07 - j * 0.173 * warm) + fog + leak * (1 - 0.47 * j);
      }
    });
    const c = d.ctx;
    c.font = "320px Pirata";
    c.textAlign = "right";
    c.lineWidth = 16;
    c.lineJoin = "round";
    c.strokeStyle = "#13090b";
    c.strokeText(p.artist, 961, 261, 600);
    c.fillStyle = "#692019";
    c.fillText(p.artist, 961, 261, 600);
    c.textAlign = "left";
    const [white, brown] = splitTitle(p.title);
    const whiteFont = "103px Pirata";
    const brownFont = "bold 65px Standard";
    c.font = whiteFont;
    const offset = white ? c.measureText(white).width + 1 : 0;
    c.font = brownFont;
    const width = offset + c.measureText(brown).width;
    c.translate(37, 919);
    if (width > 920) c.scale(920 / width, 1);
    c.font = whiteFont;
    c.fillStyle = "#f7eddc";
    c.fillText(white, 0, 0);
    c.font = brownFont;
    c.shadowColor = "#edd1ad";
    c.shadowBlur = 6;
    c.fillStyle = "#200d08";
    c.fillText(brown, offset, 0);
  },
});
