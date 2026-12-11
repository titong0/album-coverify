import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "flower-boy",
  title: "Flower Boy",
  author: "Tyler, the Creator",
  example: "FLOWER-BOY.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/FB_DEFAULT.png", x: 500, y: 1000, size: 0.8 } as ImageParam,
  },
  async draw(d, p) {
    await d.imgBg("/assets/FB_BG.png");
    await d.drawScalableImage(
      p.image,
      { width: 800 / 1.2, height: 1100 / 1.2 },
      { justify: "center", align: "bottom" }
    );
  },
  controls: [{ type: "image", key: "image", aspect: 800 / 1100, size: { min: 0, max: 1, step: 0.1 } }],
  ui: {
    needsTransparentBg: true,
    fileName: () => "flower-boy",
    downloadBg: "bg-green-700",
    buttonStyle: "text-black rounded-sm bg-gradient-to-b from-amber-500 to-orange-600",
  },
});
