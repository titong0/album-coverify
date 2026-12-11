import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "blonde",
  title: "Blonde",
  author: "Frank Ocean",
  example: "BLONDE.png",
  size: 1000,
  fonts: { Blonde: "blonded_futura_lite.ttf" },
  defaults: {
    title: "blond",
    image: { src: "/defaults/BLONDE_DEFAULT.png", x: 500, y: 863, size: 0.7 } as ImageParam,
  },
  async draw(d, p) {
    await d.imgBg("/assets/BLONDE_BG.png");
    await d.drawScalableImage(
      p.image,
      { width: 475, height: 660 },
      { justify: "center", align: "bottom" }
    );
    d.drawText(p.title, { x: 500, y: 120 }, { textAlign: "center", font: "80px Blonde" });
  },
  controls: [
    { type: "text", key: "title", label: "Cover title", className: "bg-amber-700" },
    { type: "image", key: "image", aspect: 475 / 660, size: { min: 0, max: 1, step: 0.1 } },
  ],
  ui: {
    needsTransparentBg: true,
    fileName: (p) => (p.title ? `BLONDE-${p.title}` : "BLONDE"),
    downloadBg: "bg-green-900",
    buttonStyle: "text-black rounded-sm bg-green-500",
  },
});
