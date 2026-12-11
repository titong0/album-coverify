import { defineCover, ImageParam, Rect } from "../cover";

const RECT = { width: 110, height: 25 };

export default defineCover({
  slug: "gkmc",
  title: "Good kid, m.A.A.d city",
  author: "Kendrick Lamar",
  example: "GKMC.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/GKMC_DEFAULT.png" } as ImageParam,
    greenTint: 0.5,
    /** Black bars over the eyes. */
    rects: [] as Rect[],
  },
  async draw(d, p, env) {
    await d.imgBg("/assets/GKMC_BG.png");
    const at = { x: 40, y: 42 };
    const box = { width: 920, height: 790 };
    await d.withFilters({ contrast: "120%", saturate: "50%" }, () =>
      d.drawFixedImage(p.image.src, at, box)
    );
    d.drawRect(at, box, `rgba(90, 150, 90, ${p.greenTint})`);
    for (const rect of p.rects) {
      d.drawRect(rect, RECT, rect.id === env.selected ? "#aaffaa" : "black");
    }
  },
  controls: [
    { type: "image", key: "image", aspect: 920 / 720 },
    { type: "range", key: "greenTint", label: "green tint intensity", min: 0, max: 0.9, step: 0.05 },
    {
      type: "rects",
      key: "rects",
      label: "Eye rectangles",
      ...RECT,
      anchor: { x: 65, y: 12 },
      initial: { x: 200, y: 200 },
    },
  ],
  ui: {
    fileName: () => "GKMC",
    downloadBg: "bg-green-900",
    buttonStyle: "text-black rounded-sm bg-green-500",
  },
});
